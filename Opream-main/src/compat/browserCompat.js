'use strict';

/**
 * Browser-client compatibility layer (additive; the REST API itself is unchanged).
 *
 * The React front-end (Front) was written for:
 *   1. HttpOnly-cookie sessions        -> tokens are put in cookies and removed from the JSON body
 *   2. a `{ data: ... }` response body -> lists `{items,total}` become `{data:[...],total}`
 *   3. a flat `{ message }` error body -> `{ error:{message} }` becomes `{ message, code }`
 *   4. a `permissions` array on /auth/me and the role name `college_admin`
 *   5. a few helper endpoints (/auth/options, /roles, /permissions)
 *
 * It only activates when the request carries the header `X-Client-Type: browser`
 * (the front-end always sends it). Mobile / Postman / curl clients with Bearer tokens
 * keep the original behaviour.
 */

const jwt = require('jsonwebtoken');
const express = require('express');
const config = require('../config');

const AT = 'opream_at';
const RT = 'opream_rt';

// ---------- permissions (what each role may open in the front-end) ----------
const SHARED = ['shared.notifications.view', 'shared.profile.view', 'shared.certificate.verify'];
const DEFAULTS = {
  student: ['student.internships.view', 'student.applications.view', 'student.training.view', 'student.tasks.view',
    'student.exams.view', 'student.schedule.view', 'student.results.view', 'student.progress.view', ...SHARED],
  mentor: ['mentor.dashboard.view', 'mentor.tasks.view', 'mentor.reports.view', ...SHARED],
  company: ['company.dashboard.view', 'company.branches.view', 'company.mentors.view', 'company.opportunities.view',
    'company.applicants.view', 'company.questions.view', 'company.interviews.view', 'company.decisions.view', ...SHARED],
  college_admin: ['college.dashboard.view', 'college.opportunities.approve', 'college.students.view', 'college.students.import',
    'college.companies.view', 'college.mentors.view', 'college.results.view', 'college.placements.approve',
    'college.permissions.manage', 'college.seasons.view', 'college.accounts.view', ...SHARED],
};
const FRONT_ROLE = { admin: 'college_admin', company_admin: 'company', mentor: 'mentor', student: 'student' };
const ROLE_NAMES = { student: 'Student', mentor: 'Mentor', company: 'Company', college_admin: 'College Admin' };

// In-memory overrides saved from the "Role & Permissions" page (reset when the server restarts).
const overrides = {};
const permsFor = (frontRole) => overrides[frontRole] || DEFAULTS[frontRole] || [];

const PERMISSION_ROWS = [...new Set(Object.values(DEFAULTS).flat())].sort().map((key) => ({
  key,
  module: key.split('.')[0],
  name: key.split('.').slice(1).join(' ').replace(/[._]/g, ' '),
  description: key,
}));

// ---------- cookies ----------
function parseCookies(header = '') {
  const out = {};
  for (const part of String(header).split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

// Production front-end and API are usually on different domains, so cookies must be SameSite=None; Secure.
// Override with COOKIE_SAMESITE=Lax|Strict|None (e.g. Lax when both live under one parent domain).
const SAME_SITE = (() => {
  const v = String(process.env.COOKIE_SAMESITE || (config.isProd ? 'None' : 'Lax')).toLowerCase();
  return { none: 'None', lax: 'Lax', strict: 'Strict' }[v] || 'Lax';
})();

function cookie(name, value, { maxAge, path = '/' } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, 'HttpOnly', `SameSite=${SAME_SITE}`];
  if (maxAge !== undefined) parts.push(`Max-Age=${Math.max(0, Math.floor(maxAge))}`);
  if (config.isProd || SAME_SITE === 'None') parts.push('Secure');
  return parts.join('; ');
}

function setSession(res, accessToken, refreshToken) {
  const claims = jwt.decode(refreshToken) || {};
  const refreshMaxAge = claims.exp ? claims.exp - Math.floor(Date.now() / 1000) : 12 * 3600;
  res.append('Set-Cookie', cookie(AT, accessToken, { maxAge: 30 * 60 }));
  res.append('Set-Cookie', cookie(RT, refreshToken, { maxAge: refreshMaxAge, path: '/api/auth' }));
}

function clearSession(res) {
  res.append('Set-Cookie', cookie(AT, '', { maxAge: 0 }));
  res.append('Set-Cookie', cookie(RT, '', { maxAge: 0, path: '/api/auth' }));
}

// ---------- response reshaping ----------
function mapUser(u) {
  return u && typeof u === 'object' && u.role ? { ...u, role: FRONT_ROLE[u.role] || u.role } : u;
}

function reshape(req, res, body) {
  if (res.statusCode >= 400) {
    const e = body && body.error;
    if (e && typeof e === 'object') return { message: e.message, code: e.code, details: e.details, error: e.message };
    return body;
  }
  if (Array.isArray(body)) return { data: body };
  if (!body || typeof body !== 'object' || Object.prototype.hasOwnProperty.call(body, 'data')) return body;

  if (Array.isArray(body.items)) {
    const { items, ...meta } = body;
    return { ...meta, data: items };
  }
  return { ...body, data: body };
}

function browserCompat(req, res, next) {
  if (String(req.headers['x-client-type'] || '').toLowerCase() !== 'browser') return next();
  const p = req.path;
  const cookies = parseCookies(req.headers.cookie);

  // access token from cookie when no Authorization header was sent
  if (!req.headers.authorization && cookies[AT]) req.headers.authorization = `Bearer ${cookies[AT]}`;

  // refresh / logout read the refresh token from its cookie
  if ((p === '/auth/refresh' || p === '/auth/logout') && req.method === 'POST') {
    req.body = { ...(req.body || {}) };
    if (!req.body.refreshToken && cookies[RT]) req.body.refreshToken = cookies[RT];
    if (!req.body.refreshToken) req.body.refreshToken = 'none'; // lets logout succeed (204) with no cookie
  }

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    let out = body;
    if ((p === '/auth/login' || p === '/auth/refresh') && res.statusCode < 400 && out && out.accessToken) {
      setSession(res, out.accessToken, out.refreshToken);
      const { accessToken, refreshToken, ...rest } = out; // eslint-disable-line no-unused-vars
      out = { ...rest, user: mapUser(rest.user) };
    } else if (p === '/auth/me' && res.statusCode < 400 && out) {
      const role = FRONT_ROLE[out.role] || out.role;
      out = { ...out, role, permissions: permsFor(role) };
    }
    return originalJson(reshape(req, res, out));
  };

  if (p === '/auth/logout') clearSession(res);
  next();
}

// ---------- helper endpoints the front-end calls ----------
const helpers = express.Router();
helpers.get('/auth/options', (req, res) => res.json({
  data: { google: false, microsoft: false, github: false, passkeys: false, emailVerification: Boolean(config.mail.smtpUrl || process.env.RESEND_API_KEY), registration: true },
}));
helpers.get('/roles', (req, res) => res.json({ data: Object.entries(ROLE_NAMES).map(([key, name]) => ({ key, name })) }));
helpers.get('/permissions', (req, res) => res.json({ data: PERMISSION_ROWS }));
helpers.get('/roles/:role/permissions', (req, res) => res.json({ data: { permissions: permsFor(req.params.role) } }));
helpers.get('/roles/:role/default-permissions', (req, res) => res.json({ data: { permissions: DEFAULTS[req.params.role] || [] } }));
helpers.put('/roles/permissions/bulk', (req, res) => {
  const roles = (req.body && req.body.roles) || {};
  const confirmed = {};
  for (const [k, v] of Object.entries(roles)) {
    if (DEFAULTS[k] && Array.isArray(v)) { overrides[k] = v.filter((x) => typeof x === 'string'); confirmed[k] = overrides[k]; }
  }
  res.json({ data: { roles: confirmed } });
});

module.exports = { browserCompat, helpers };

'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const config = require('../config');
const User = require('../models/User');
const Company = require('../models/Company');
const Branch = require('../models/Branch');
const Mentor = require('../models/Mentor');
const Student = require('../models/Student');
const AccountRequest = require('../models/AccountRequest');
const AdminInvitation = require('../models/AdminInvitation');
const asyncHandler = require('../utils/asyncHandler');
const logger = require('../utils/logger');
const { AppError, badRequest, conflict, notFound } = require('../utils/errors');
const { randomToken, sha256, safeEqual } = require('../utils/tokens');
const { requireFields, text, objectId, oneOf } = require('../utils/validate');
const { escapeRegex } = require('../utils/db');
const { sendMail } = require('../services/mailer');
const { notify } = require('../services/notificationService');
const { audit } = require('../utils/audit');
const { BCRYPT_ROUNDS } = require('./authController');

const VERIFY_TTL_MS = 24 * 3600_000; // verification code / link lifetime
const RESEND_COOLDOWN_MS = 60_000; // minimum gap between two verification emails
const MAX_CODE_ATTEMPTS = 5; // wrong codes allowed before a new one must be requested
const ADMIN_INVITE_TTL_MS = 48 * 3600_000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+[1-9]\d{7,14}$/;
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,128}$/; // same rule the registration form shows

// ---------- helpers ----------

function parseEmail(value) {
  const email = text(value, 'email', { max: 254 }).toLowerCase();
  if (!EMAIL_RE.test(email)) throw badRequest('Enter a valid email address', 'INVALID_EMAIL');
  return email;
}

function checkPassword(password, confirm) {
  if (typeof password !== 'string' || !PASSWORD_RE.test(password)) {
    throw badRequest('Password must be 12-128 characters with upper-case, lower-case and a number', 'WEAK_PASSWORD');
  }
  if (password !== confirm) throw badRequest('Password confirmation does not match', 'PASSWORD_MISMATCH');
}

// "Mona Ali Hassan" -> { firstName: 'Mona', lastName: 'Ali Hassan' }. A single word keeps a placeholder last name.
function splitName(fullName) {
  const parts = fullName.split(/\s+/).filter(Boolean);
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') || '-' };
}

// +201012345678 -> 01012345678 (the format stored on Student records)
function toLocalMobile(phone) {
  const m = /^\+20(1\d{9})$/.exec(String(phone || ''));
  return m ? `0${m[1]}` : null;
}

function mailFailure(err) {
  const notConfigured = /No mail transport/i.test(String(err && err.message));
  logger.error('mail_failed', { message: err && err.message });
  return new AppError(
    503,
    notConfigured ? 'Email delivery is not configured on the server' : 'The email could not be sent. Try again later.',
    notConfigured ? 'EMAIL_NOT_CONFIGURED' : 'EMAIL_SERVICE_UNAVAILABLE'
  );
}

// Creates a fresh 6-digit code + link token for the request and emails both.
async function issueVerification(request) {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const token = randomToken();
  request.codeHash = sha256(`${request.email}:${code}`);
  request.tokenHash = sha256(token);
  request.verificationExpires = new Date(Date.now() + VERIFY_TTL_MS);
  request.verificationAttempts = 0;
  request.verificationSentAt = new Date();
  await request.save();

  const link = `${config.appUrl}/verify-email-code?token=${token}&email=${encodeURIComponent(request.email)}`;
  try {
    await sendMail({
      to: request.email,
      subject: 'Verify your Opream email',
      text: `Hello ${request.fullName},\n\nYour verification code is: ${code}\n\nOr open this link within 24 hours:\n${link}\n\nIf you did not create this account, ignore this email.`,
    });
  } catch (err) {
    // Mail never left the server: allow an immediate resend
    request.verificationSentAt = null;
    await request.save();
    throw mailFailure(err);
  }
}

const requestView = (r) => ({
  id: String(r._id),
  full_name: r.fullName,
  name: r.fullName,
  email: r.email,
  role: r.role,
  status: r.status.toLowerCase(),
  metadata: { ...(r.metadata || {}), phone: r.phone || undefined },
  verified_at: r.verifiedAt,
  created_at: r.createdAt,
});

// ---------- registration (public) ----------

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const body = req.body || {};
  requireFields(body, ['role', 'fullName', 'email', 'password', 'confirmPassword']);
  const role = oneOf(body.role, ['student', 'mentor', 'company'], 'role');
  const fullName = text(body.fullName, 'fullName', { min: 2, max: 120 });
  const email = parseEmail(body.email);
  checkPassword(body.password, body.confirmPassword);
  const phone = text(body.phone, 'phone', { max: 20 });
  if (!PHONE_RE.test(phone)) throw badRequest('Enter a phone number in international format, e.g. +201012345678', 'INVALID_PHONE');

  let metadata;
  if (role === 'student') {
    const nationalId = text(body.nationalId, 'nationalId', { max: 14 });
    if (!/^\d{14}$/.test(nationalId)) throw badRequest('National ID must contain exactly 14 digits', 'INVALID_NATIONAL_ID');
    metadata = {
      national_id: nationalId,
      university_id: text(body.universityId, 'universityId', { max: 40 }),
      college: text(body.college, 'college', { max: 120, optional: true }),
      department: text(body.department, 'department', { max: 120, optional: true }),
    };
  } else if (role === 'mentor') {
    metadata = {
      employer: text(body.employer, 'employer', { max: 160 }),
      qualifications: text(body.qualifications, 'qualifications', { max: 500, optional: true }),
    };
  } else {
    metadata = {
      company_name: text(body.companyName, 'companyName', { max: 160 }),
      website: text(body.website, 'website', { max: 200, optional: true }),
    };
  }
  Object.keys(metadata).forEach((k) => metadata[k] === undefined && delete metadata[k]);

  const existing = await User.findOne({ account: email }).select('_id');
  if (existing) {
    const pending = await AccountRequest.exists({ user: existing._id, status: 'Unverified' });
    if (pending) throw conflict('This email is registered but not verified yet. Use "Resend verification".', 'EMAIL_NOT_VERIFIED');
    throw conflict('An account with this email already exists', 'DUPLICATE');
  }

  const { firstName, lastName } = splitName(fullName);
  let user;
  try {
    user = await User.create({
      firstName,
      lastName,
      account: email,
      role: role === 'company' ? 'company_admin' : role,
      status: 'Pending',
      password: await bcrypt.hash(body.password, BCRYPT_ROUNDS),
    });
  } catch (err) {
    if (err && err.code === 11000) throw conflict('An account with this email already exists', 'DUPLICATE');
    throw err;
  }

  let request;
  try {
    request = await AccountRequest.create({ user: user._id, role, fullName, email, phone, metadata });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  await audit({ actor: { id: user._id, role: user.role, ip: req.ip }, action: 'ACCOUNT_REGISTERED', entity: 'AccountRequest', entityId: request._id, after: { role, email } });
  await issueVerification(request); // 503 (EMAIL_*) if mail cannot be sent; the person can then use "Resend verification"
  res.status(201).json({ message: 'Account created. Check your email for the verification code.', email });
});

// POST /api/auth/verify-email   { token }  or  { email, code }
const verifyEmail = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const invalid = () => badRequest('Verification code is invalid or has expired', 'INVALID_VERIFICATION');
  const fields = '+codeHash +tokenHash +verificationExpires +verificationAttempts';

  let request;
  const viaCode = !body.token;
  if (body.token) {
    request = await AccountRequest.findOne({ tokenHash: sha256(body.token) }).select(fields);
  } else if (body.email && body.code) {
    request = await AccountRequest.findOne({ email: String(body.email).trim().toLowerCase(), status: 'Unverified' }).select(fields);
  } else {
    throw badRequest('A verification token, or an email and code, is required', 'MISSING_FIELDS');
  }
  if (!request) throw invalid();

  // Opening the same link twice is harmless
  if (request.status !== 'Unverified') {
    return res.json({ message: 'Email already verified. Your account is waiting for College approval.', status: request.status.toLowerCase() });
  }

  if (!request.verificationExpires || request.verificationExpires < new Date()) throw invalid();

  if (viaCode) {
    if (request.verificationAttempts >= MAX_CODE_ATTEMPTS) {
      throw badRequest('Too many wrong codes. Request a new verification email.', 'TOO_MANY_ATTEMPTS');
    }
    const expected = sha256(`${request.email}:${String(body.code).trim()}`);
    if (!request.codeHash || !safeEqual(request.codeHash, expected)) {
      request.verificationAttempts += 1;
      await request.save();
      throw invalid();
    }
  }

  request.status = 'Pending';
  request.verifiedAt = new Date();
  request.codeHash = null;
  request.tokenHash = null;
  request.verificationExpires = null;
  request.verificationAttempts = 0;
  await request.save();

  await audit({ actor: { id: request.user, role: 'system', ip: req.ip }, action: 'ACCOUNT_EMAIL_VERIFIED', entity: 'AccountRequest', entityId: request._id });

  // Tell the College there is a new request waiting (never blocks the response)
  User.find({ role: 'admin', status: 'Active' }).select('_id')
    .then((admins) => notify({
      userIds: admins.map((a) => a._id),
      category: 'account_request',
      title: 'New account request',
      body: `${request.fullName} (${request.role}) verified their email and is waiting for approval.`,
      link: '/college/account-requests',
    }))
    .catch((err) => logger.error('notify_failed', { message: err.message }));

  return res.json({ message: 'Email verified. Your account is waiting for College approval.', status: 'pending' });
});

// POST /api/auth/resend-verification   { email }  (always 202 so it never reveals whether an account exists)
const resendVerification = asyncHandler(async (req, res) => {
  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  if (email && EMAIL_RE.test(email)) {
    const request = await AccountRequest.findOne({ email, status: 'Unverified' });
    const cooledDown = request && (!request.verificationSentAt || Date.now() - request.verificationSentAt.getTime() >= RESEND_COOLDOWN_MS);
    if (cooledDown) await issueVerification(request);
  }
  res.status(202).json({ message: 'If the account is unverified, a verification message has been sent.' });
});

// ---------- administrator invitations ----------

// POST /api/auth/admin-invitations   { email }   (College admin)
const createAdminInvitation = asyncHandler(async (req, res) => {
  const email = parseEmail((req.body || {}).email);
  if (await User.exists({ account: email })) throw conflict('An account with this email already exists', 'DUPLICATE');

  await AdminInvitation.deleteMany({ email, usedAt: null }); // only the newest invitation stays valid
  const token = randomToken();
  const invitation = await AdminInvitation.create({
    email,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + ADMIN_INVITE_TTL_MS),
    invitedBy: req.actor.id,
  });

  const link = `${config.appUrl}/register/admin?token=${token}`;
  try {
    await sendMail({
      to: email,
      subject: 'You are invited to administer Opream',
      text: `You have been invited to create a College administrator account on Opream.\nThe link works once and expires in 48 hours:\n${link}`,
    });
  } catch (err) {
    await AdminInvitation.deleteOne({ _id: invitation._id });
    throw mailFailure(err);
  }

  await audit({ actor: req.actor, action: 'ADMIN_INVITED', entity: 'AdminInvitation', entityId: invitation._id, after: { email } });
  res.status(201).json({ message: 'Invitation sent', email, expiresAt: invitation.expiresAt });
});

// POST /api/auth/register/admin   { token, email, fullName, password, confirmPassword }  (public, invitation required)
const registerAdmin = asyncHandler(async (req, res) => {
  const body = req.body || {};
  requireFields(body, ['token', 'email', 'fullName', 'password', 'confirmPassword']);
  const email = parseEmail(body.email);
  const fullName = text(body.fullName, 'fullName', { min: 2, max: 120 });
  checkPassword(body.password, body.confirmPassword);

  const invalid = () => badRequest('The invitation is invalid or has expired', 'INVALID_INVITATION');
  const invitation = await AdminInvitation.findOne({ tokenHash: sha256(body.token), usedAt: null, expiresAt: { $gt: new Date() } });
  if (!invitation || invitation.email !== email) throw invalid();
  if (await User.exists({ account: email })) throw conflict('An account with this email already exists', 'DUPLICATE');

  // Claim the invitation first so two parallel requests cannot both use it
  const claimed = await AdminInvitation.findOneAndUpdate({ _id: invitation._id, usedAt: null }, { $set: { usedAt: new Date() } });
  if (!claimed) throw invalid();

  let user;
  try {
    const { firstName, lastName } = splitName(fullName);
    user = await User.create({
      firstName,
      lastName,
      account: email,
      role: 'admin',
      status: 'Active',
      password: await bcrypt.hash(body.password, BCRYPT_ROUNDS),
    });
  } catch (err) {
    await AdminInvitation.updateOne({ _id: invitation._id }, { $set: { usedAt: null } });
    if (err && err.code === 11000) throw conflict('An account with this email already exists', 'DUPLICATE');
    throw err;
  }

  await AdminInvitation.updateOne({ _id: invitation._id }, { $set: { usedBy: user._id } });
  await audit({ actor: { id: user._id, role: 'admin', ip: req.ip }, action: 'ADMIN_REGISTERED', entity: 'User', entityId: user._id, after: { invitedBy: String(invitation.invitedBy) } });
  res.status(201).json({ message: 'Administrator account created. You can sign in now.' });
});

// ---------- College: account requests ----------

// GET /api/college/account-requests  -> requests whose email is verified and that wait for a decision
const listAccountRequests = asyncHandler(async (req, res) => {
  const requests = await AccountRequest.find({ status: 'Pending' }).sort({ verifiedAt: 1, createdAt: 1 }).limit(200);
  res.json({ requests: requests.map(requestView) });
});

async function loadPendingRequest(id) {
  const request = await AccountRequest.findById(objectId(id, 'id'));
  if (!request) throw notFound('Account request not found');
  if (request.status === 'Unverified') throw conflict('The applicant has not verified their email yet', 'EMAIL_NOT_VERIFIED');
  if (request.status !== 'Pending') throw conflict(`This request was already ${request.status.toLowerCase()}`, 'ALREADY_DECIDED');
  return request;
}

// Creates what the login needs to work for the requested role (see middlewares/auth.js)
async function createRoleRecords(request, user) {
  const md = request.metadata || {};

  if (request.role === 'student') {
    const mobile = toLocalMobile(request.phone);
    if (!mobile) throw badRequest('A student needs an Egyptian mobile number (+201XXXXXXXXX)', 'INVALID_PHONE');
    const known = await Student.findOne({ universityId: md.university_id, nationalId: md.national_id });
    if (known) {
      if (known.user) throw conflict('This student already has an account. Use the activation link or "Forgot password".', 'DUPLICATE_STUDENT');
      known.user = user._id; // the College had imported the record without a login: link it
      await known.save();
      return { studentId: String(known._id), linked: true };
    }
    try {
      const student = await Student.create({
        user: user._id,
        universityId: md.university_id,
        nationalId: md.national_id,
        academicEmail: request.email,
        firstName: user.firstName,
        lastName: user.lastName,
        department: md.department || md.college || '',
        mobile,
      });
      return { studentId: String(student._id), linked: false };
    } catch (err) {
      if (err && err.code === 11000) throw conflict('A student with the same university ID, national ID or email already exists', 'DUPLICATE_STUDENT');
      throw err;
    }
  }

  if (request.role === 'mentor') {
    // A mentor belongs to a company branch: match the employer typed at registration to a registered company
    const company = await Company.findOne({ name: new RegExp(`^${escapeRegex(md.employer || '')}$`, 'i') });
    const branch = company && await Branch.findOne({ company_id: company._id, isActive: true }).sort({ createdAt: 1 });
    if (!company || !branch) {
      throw conflict(`No registered company with an active branch matches "${md.employer}". Ask the company admin to invite this mentor instead.`, 'NO_MATCHING_COMPANY');
    }
    const mentor = await Mentor.create({ user: user._id, company_id: company._id, branch_id: branch._id, tracks: [] });
    user.company_id = company._id;
    return { mentorId: String(mentor._id), companyId: String(company._id) };
  }

  // company: the company record is created "Under Review"; its contract is activated from the Companies page
  const company = await Company.create({ name: md.company_name, taxId: `PENDING-${request._id}`, status: 'Under Review' });
  user.company_id = company._id;
  return { companyId: String(company._id) };
}

// POST /api/college/account-requests/:id/approve
const approveAccountRequest = asyncHandler(async (req, res) => {
  const request = await loadPendingRequest(req.params.id);
  const user = await User.findById(request.user);
  if (!user) throw conflict('The login linked to this request no longer exists', 'USER_MISSING');

  const created = await createRoleRecords(request, user);
  user.status = 'Active';
  await user.save();

  request.status = 'Approved';
  request.decidedBy = req.actor.id;
  request.decidedAt = new Date();
  request.decisionReason = null;
  await request.save();

  await audit({ actor: req.actor, action: 'ACCOUNT_REQUEST_APPROVED', entity: 'AccountRequest', entityId: request._id, after: { role: request.role, ...created } });
  notify({
    userIds: [user._id],
    category: 'account_activation',
    title: 'Your Opream account was approved',
    body: 'You can sign in now.',
    link: `${config.appUrl}/login`,
    email: true,
  }).catch((err) => logger.error('notify_failed', { message: err.message }));

  res.json({ message: 'Account approved and activated', request: requestView(request) });
});

// POST /api/college/account-requests/:id/reject   { reason? }
const rejectAccountRequest = asyncHandler(async (req, res) => {
  const request = await loadPendingRequest(req.params.id);
  const reason = text((req.body || {}).reason, 'reason', { max: 500, optional: true }) || null;

  request.status = 'Rejected';
  request.decidedBy = req.actor.id;
  request.decidedAt = new Date();
  request.decisionReason = reason;
  await request.save();
  await User.updateOne({ _id: request.user }, { $set: { status: 'Suspended', refreshTokenHash: null } });

  await audit({ actor: req.actor, action: 'ACCOUNT_REQUEST_REJECTED', entity: 'AccountRequest', entityId: request._id, after: { reason } });
  notify({
    userIds: [request.user],
    category: 'account_rejected',
    title: 'Your Opream account request was not approved',
    body: reason || 'Contact the College for details.',
    email: true,
  }).catch((err) => logger.error('notify_failed', { message: err.message }));

  res.json({ message: 'Account request rejected', request: requestView(request) });
});

module.exports = {
  register, verifyEmail, resendVerification,
  createAdminInvitation, registerAdmin,
  listAccountRequests, approveAccountRequest, rejectAccountRequest,
};

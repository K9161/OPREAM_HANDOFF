import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { db, migrate } from "./database.js";
import { normalizeRole, ROLE_DEFAULTS } from "./permissions.js";

const app = express();
const port = Number(process.env.PORT || 5000);
const host = process.env.HOST || "0.0.0.0";
const jwtSecret = process.env.JWT_SECRET;
const cookieSameSite = String(process.env.COOKIE_SAME_SITE || "lax").toLowerCase();
const isProduction = process.env.NODE_ENV === "production";

if (!jwtSecret || jwtSecret.length < 32) {
  console.error("JWT_SECRET must be configured with at least 32 characters.");
  process.exit(1);
}
if (!["lax", "strict", "none"].includes(cookieSameSite)) {
  console.error("COOKIE_SAME_SITE must be one of: lax, strict, none.");
  process.exit(1);
}
if (cookieSameSite === "none" && !isProduction) {
  console.error("COOKIE_SAME_SITE=none requires NODE_ENV=production so cookies are Secure.");
  process.exit(1);
}

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const loginAttempts = new Map();
const passwordResetAttempts = new Map();
const emailVerificationAttempts = new Map();
const registrationAttempts = new Map();
const passkeyAttempts = new Map();
const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: cookieSameSite,
  path: "/",
};

function readCookie(req, name) {
  const raw = req.headers.cookie || "";
  const pair = raw.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null;
}

function setAuthCookies(res, tokens, rememberMe = false) {
  const secure = cookieOptions.secure ? "; Secure" : "";
  const sameSite = cookieOptions.sameSite[0].toUpperCase() + cookieOptions.sameSite.slice(1);
  res.append("Set-Cookie", `opream_access=${encodeURIComponent(tokens.accessToken)}; HttpOnly; Path=/; SameSite=${sameSite}${secure}`);
  const maxAge = rememberMe ? "; Max-Age=604800" : "";
  res.append("Set-Cookie", `opream_refresh=${encodeURIComponent(tokens.refreshToken)}; HttpOnly; Path=/api/auth; SameSite=${sameSite}${secure}${maxAge}`);
}

function clearAuthCookies(res) {
  const secure = cookieOptions.secure ? "; Secure" : "";
  const sameSite = cookieOptions.sameSite[0].toUpperCase() + cookieOptions.sameSite.slice(1);
  res.append("Set-Cookie", `opream_access=; HttpOnly; Path=/; Max-Age=0; SameSite=${sameSite}${secure}`);
  res.append("Set-Cookie", `opream_refresh=; HttpOnly; Path=/api/auth; Max-Age=0; SameSite=${sameSite}${secure}`);
}

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Origin is not allowed by CORS"));
    }
  },
  credentials: true,
}));
app.use(express.json({ limit: "10mb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isProduction) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method);
  const usesSessionCookie = Boolean(readCookie(req, "opream_access") || readCookie(req, "opream_refresh"));
  const origin = req.get("Origin");
  if (isMutation && usesSessionCookie && origin && !allowedOrigins.includes(origin)) {
    return error(res, 403, "Origin is not allowed", "CSRF_ORIGIN_REJECTED");
  }
  next();
});

migrate();

function success(res, data, status = 200) {
  res.status(status).json({ success: true, data });
}

function error(res, status, message, code = "REQUEST_ERROR") {
  res.status(status).json({ success: false, code, message });
}

function audit(actorId, action, entityType, entityId, details = {}) {
  db.prepare(`
    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details_json)
    VALUES (?, ?, ?, ?, ?)
  `).run(actorId || null, action, entityType, entityId || null, JSON.stringify(details));
}

function logAuthentication(userId, email, action, succeeded, details = {}) {
  db.prepare(`
    INSERT INTO authentication_logs (user_id, email, action, success, details_json)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId || null, email || null, action, succeeded ? 1 : 0, JSON.stringify(details));
}

function takeRateLimit(bucket, key, limit, windowMs) {
  const now = Date.now();
  const prior = bucket.get(key) || [];
  const recent = prior.filter((timestamp) => now - timestamp < windowMs);
  if (recent.length >= limit) {
    bucket.set(key, recent);
    return false;
  }
  recent.push(now);
  bucket.set(key, recent);
  if (bucket.size > 10000) {
    for (const [storedKey, timestamps] of bucket) {
      if (timestamps.every((timestamp) => now - timestamp >= windowMs)) bucket.delete(storedKey);
    }
  }
  return true;
}

function emailRateKey(req, email) {
  return crypto.createHmac("sha256", jwtSecret).update(`${req.ip}:${email}`).digest("hex");
}

function storeWebAuthnChallenge(challenge, userId, purpose) {
  db.prepare("DELETE FROM webauthn_challenges WHERE expires_at<=?").run(new Date().toISOString());
  const challengeHash = crypto.createHash("sha256").update(challenge).digest("hex");
  db.prepare(`
    INSERT INTO webauthn_challenges (challenge_hash, user_id, purpose, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(challengeHash, userId || null, purpose, new Date(Date.now() + 5 * 60 * 1000).toISOString());
  return challenge;
}

function consumeWebAuthnChallenge(challenge, userId, purpose) {
  const challengeHash = crypto.createHash("sha256").update(challenge).digest("hex");
  const record = db.prepare(`
    SELECT challenge_hash FROM webauthn_challenges
    WHERE challenge_hash=? AND purpose=? AND expires_at>? AND (user_id IS ? OR user_id=?)
  `).get(challengeHash, purpose, new Date().toISOString(), userId || null, userId || null);
  if (!record) return false;
  return db.prepare("DELETE FROM webauthn_challenges WHERE challenge_hash=?").run(challengeHash).changes === 1;
}

function credentialForWebAuthn(row) {
  return {
    id: row.credential_id,
    publicKey: Buffer.from(row.public_key, "base64url"),
    counter: row.counter,
    transports: row.transports_json ? JSON.parse(row.transports_json) : [],
  };
}

function challengeFromClientData(response) {
  try {
    const raw = response?.response?.clientDataJSON;
    if (typeof raw !== "string" || raw.length > 10000) return null;
    const data = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    return typeof data.challenge === "string" ? data.challenge : null;
  } catch {
    return null;
  }
}

function getOAuthProvider(provider) {
  const settings = {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      scope: "openid email profile",
    },
    microsoft: {
      clientId: process.env.MICROSOFT_CLIENT_ID,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
      authUrl: `https://login.microsoftonline.com/${encodeURIComponent(process.env.MICROSOFT_TENANT_ID || "common")}/oauth2/v2.0/authorize`,
      tokenUrl: `https://login.microsoftonline.com/${encodeURIComponent(process.env.MICROSOFT_TENANT_ID || "common")}/oauth2/v2.0/token`,
      scope: "openid email profile User.Read",
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      authUrl: "https://github.com/login/oauth/authorize",
      tokenUrl: "https://github.com/login/oauth/access_token",
      scope: "read:user user:email",
    },
  }[provider];
  return settings?.clientId && settings?.clientSecret ? settings : null;
}

function normalizeOAuthSignup(body) {
  const role = String(body.role || "").trim().toLowerCase();
  const fullName = String(body.fullName || "").trim();
  const phone = String(body.phone || "").trim();
  const signup = {
    role,
    fullName,
    phone,
    nationalId: String(body.nationalId || "").trim(),
    universityId: String(body.universityId || "").trim(),
    college: String(body.college || "").trim(),
    department: String(body.department || "").trim(),
    qualifications: String(body.qualifications || "").trim(),
    employer: String(body.employer || "").trim(),
    companyName: String(body.companyName || "").trim(),
    website: String(body.website || "").trim(),
  };
  const normalizedPhone = phone.replace(/[\s()-]/g, "");
  if (!["student", "mentor", "company"].includes(role)) {
    return { error: "Choose a supported account type", code: "INVALID_ROLE" };
  }
  if (fullName.length < 2 || fullName.length > 120 || !/^\+?[1-9]\d{8,14}$/.test(normalizedPhone)) {
    return { error: "Provide a valid full name and phone number", code: "VALIDATION_ERROR" };
  }
  if (role === "student" && (!/^\d{14}$/.test(signup.nationalId)
    || !signup.universityId || signup.universityId.length > 64
    || !signup.college || signup.college.length > 120 || signup.department.length > 120)) {
    return { error: "Student registration requires a 14-digit national ID, university ID, and college.", code: "STUDENT_PROFILE_REQUIRED" };
  }
  if (role === "mentor" && (signup.qualifications.length < 3 || signup.qualifications.length > 2000
    || signup.employer.length > 160)) {
    return { error: "Mentor registration requires qualifications.", code: "MENTOR_PROFILE_REQUIRED" };
  }
  let validWebsite = true;
  if (signup.website) {
    try {
      const website = new URL(signup.website);
      validWebsite = ["http:", "https:"].includes(website.protocol)
        && Boolean(website.hostname) && !website.username && !website.password;
    } catch {
      validWebsite = false;
    }
  }
  if (role === "company" && (!signup.companyName || signup.companyName.length > 160
    || signup.website.length > 2000 || !validWebsite)) {
    return { error: "Company registration requires a valid company name and website URL.", code: "COMPANY_PROFILE_REQUIRED" };
  }
  return { signup };
}

function encryptOAuthSignupData(signup) {
  const iv = crypto.randomBytes(12);
  const key = crypto.createHash("sha256").update(jwtSecret).update("oauth-signup-state").digest();
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(signup), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64url")).join(".");
}

function decryptOAuthSignupData(encrypted) {
  const [encodedIv, encodedTag, encodedData] = encrypted.split(".");
  if (!encodedIv || !encodedTag || !encodedData) throw new Error("OAuth registration state is invalid");
  const key = crypto.createHash("sha256").update(jwtSecret).update("oauth-signup-state").digest();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(encodedIv, "base64url"));
  decipher.setAuthTag(Buffer.from(encodedTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encodedData, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

function oauthCallbackUrl(req, provider) {
  const callbackBase = process.env.OAUTH_CALLBACK_BASE_URL || `${req.protocol}://${req.get("host")}`;
  const parsed = new URL(callbackBase);
  if (!["http:", "https:"].includes(parsed.protocol) || (isProduction && parsed.protocol !== "https:")) {
    throw new Error("OAuth callback base URL must use HTTPS in production.");
  }
  return new URL(`/api/auth/oauth/${provider}/callback`, parsed).toString();
}

function mailConfiguration() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM;
  let frontendBaseUrl;
  try {
    frontendBaseUrl = new URL(process.env.FRONTEND_BASE_URL || "");
  } catch {
    throw new Error("EMAIL_NOT_CONFIGURED");
  }
  if (!host || !user || !password || !from || !Number.isInteger(port) || port < 1 || port > 65535
    || !["http:", "https:"].includes(frontendBaseUrl.protocol)
    || (isProduction && frontendBaseUrl.protocol !== "https:")) {
    throw new Error("EMAIL_NOT_CONFIGURED");
  }
  return {
    from,
    frontendBaseUrl,
    transporter: nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass: password },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    }),
  };
}

async function sendAccountEmail(to, subject, text, html) {
  const mail = mailConfiguration();
  await mail.transporter.sendMail({ from: mail.from, to, subject, text, html });
}

function createOneTimeToken() {
  const token = crypto.randomBytes(32).toString("hex");
  return {
    token,
    tokenHash: crypto.createHash("sha256").update(token).digest("hex"),
  };
}

function createEmailVerificationCode(email) {
  const code = String(crypto.randomInt(100000, 1000000));
  const tokenHash = crypto
    .createHmac("sha256", jwtSecret)
    .update(`${email.trim().toLowerCase()}:${code}`)
    .digest("hex");
  return { code, tokenHash };
}

function verificationCodeUrl(email) {
  const url = new URL("/verify-email-code", frontendBaseUrl());
  url.searchParams.set("email", email);
  return url.toString();
}

function validPassword(password) {
  return typeof password === "string"
    && password.length >= 12
    && password.length <= 128
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /\d/.test(password);
}

function hashPassword(password) {
  const digest = crypto.createHash("sha256").update(password, "utf8").digest("hex");
  return `sha256$${bcrypt.hashSync(digest, 12)}`;
}

function passwordMatches(password, storedHash) {
  if (storedHash.startsWith("sha256$")) {
    const digest = crypto.createHash("sha256").update(password, "utf8").digest("hex");
    return bcrypt.compareSync(digest, storedHash.slice("sha256$".length));
  }
  return bcrypt.compareSync(password, storedHash);
}

function publicProviderConfiguration() {
  return {
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    microsoft: Boolean(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET),
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    emailVerification: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER
      && process.env.SMTP_PASSWORD && process.env.SMTP_FROM && process.env.FRONTEND_BASE_URL),
    passkeys: true,
  };
}

function frontendBaseUrl() {
  const configured = process.env.FRONTEND_BASE_URL || "http://localhost:5173";
  const parsed = new URL(configured);
  if (!["http:", "https:"].includes(parsed.protocol) || (isProduction && parsed.protocol !== "https:")) {
    throw new Error("FRONTEND_BASE_URL must use HTTPS in production.");
  }
  return parsed;
}

function webAuthnConfiguration() {
  const frontend = frontendBaseUrl();
  const rpID = process.env.WEBAUTHN_RP_ID || frontend.hostname;
  const origins = (process.env.WEBAUTHN_ORIGINS || frontend.origin).split(",").map((origin) => origin.trim()).filter(Boolean);
  return { rpID, origins, rpName: process.env.WEBAUTHN_RP_NAME || "RISE Portal" };
}

function rememberAuthState(res, provider, returnUrl = null, signupData = null) {
  const state = crypto.randomBytes(32).toString("base64url");
  const stateHash = crypto.createHash("sha256").update(state).digest("hex");
  db.prepare("DELETE FROM oauth_states WHERE expires_at<=?").run(new Date().toISOString());
  db.prepare("INSERT INTO oauth_states (state_hash, provider, expires_at, return_url, signup_json) VALUES (?, ?, ?, ?, ?)").run(
    stateHash,
    provider,
    new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    returnUrl,
    signupData ? encryptOAuthSignupData(signupData) : null,
  );
  const secure = isProduction ? "; Secure" : "";
  resCookie(res, "opream_oauth_state", state, 10 * 60, secure);
  return state;
}

function oauthAuthorizationUrl(req, res, providerName, returnUrl = null, signupData = null) {
  const provider = getOAuthProvider(providerName);
  if (!provider) return null;
  const state = rememberAuthState(res, providerName, returnUrl, signupData);
  const authorizeUrl = new URL(provider.authUrl);
  authorizeUrl.searchParams.set("client_id", provider.clientId);
  authorizeUrl.searchParams.set("redirect_uri", oauthCallbackUrl(req, providerName));
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("scope", provider.scope);
  authorizeUrl.searchParams.set("state", state);
  if (providerName === "google") authorizeUrl.searchParams.set("access_type", "online");
  return authorizeUrl.toString();
}

async function createOAuthSignupAccount(providerName, identity, signup) {
  if (db.prepare("SELECT id FROM users WHERE lower(email)=?").get(identity.email)) return null;
  mailConfiguration();
  const token = createOneTimeToken();
  const profile = {
    fullName: signup.fullName || identity.name || identity.email.split("@")[0],
    phone: signup.phone,
    nationalId: signup.nationalId,
    universityId: signup.universityId,
    college: signup.college,
    department: signup.department,
    qualifications: signup.qualifications,
    employer: signup.employer,
    companyName: signup.companyName,
    website: signup.website,
  };
  let transactionStarted = false;
  let userId;
  let companyId = null;
  try {
    db.exec("BEGIN");
    transactionStarted = true;
    const randomPassword = crypto.randomBytes(48).toString("base64url");
    const created = db.prepare(`
      INSERT INTO users (
        email, username, password_hash, role, is_active, profile_json, approval_status
      )
      VALUES (?, NULL, ?, ?, 0, ?, 'email_pending')
    `).run(identity.email, hashPassword(randomPassword), signup.role, JSON.stringify(profile));
    userId = Number(created.lastInsertRowid);
    if (signup.role === "student") {
      db.prepare(`
        INSERT INTO students (user_id, name_en, national_id, university_id, email, mobile, department, college)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        userId, profile.fullName, signup.nationalId, signup.universityId,
        identity.email, signup.phone, signup.department || null, signup.college,
      );
    } else if (signup.role === "mentor") {
      db.prepare(`
        INSERT INTO mentor_profiles (user_id, phone, qualifications, employer)
        VALUES (?, ?, ?, ?)
      `).run(userId, signup.phone, signup.qualifications, signup.employer || null);
    } else {
      companyId = Number(db.prepare(`
        INSERT INTO companies (name, status, contract_status)
        VALUES (?, 'pending', 'Draft')
      `).run(signup.companyName).lastInsertRowid);
      db.prepare("INSERT INTO company_accounts (company_id, user_id) VALUES (?, ?)").run(companyId, userId);
      db.prepare(`
        INSERT INTO company_profiles (user_id, company_id, phone, website)
        VALUES (?, ?, ?, ?)
      `).run(userId, companyId, signup.phone, signup.website || null);
    }
    db.prepare(`
      INSERT INTO oauth_accounts (user_id, provider, provider_user_id, email)
      VALUES (?, ?, ?, ?)
    `).run(userId, providerName, identity.id, identity.email);
    db.prepare(`
      INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
      VALUES (?, ?, ?)
    `).run(userId, token.tokenHash, new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString());
    db.exec("COMMIT");
    transactionStarted = false;
  } catch (registrationError) {
    if (transactionStarted) db.exec("ROLLBACK");
    throw registrationError;
  }

  const verificationCode = createEmailVerificationCode(identity.email);
  db.prepare(`
    INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
    VALUES (?, ?, ?)
  `).run(
    userId,
    verificationCode.tokenHash,
    new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  );
  const verifyUrl = new URL("/verify-email", frontendBaseUrl());
  verifyUrl.searchParams.set("token", token.token);
  try {
    await sendAccountEmail(
      identity.email,
      "Verify your Opream account",
      `Your email verification code is ${verificationCode.code}. It expires in 10 minutes. Enter it here: ${verificationCodeUrl(identity.email)}. You can also use this link within 24 hours: ${verifyUrl.toString()}`,
      `<p>Your Opream verification code is <strong>${verificationCode.code}</strong>. It expires in 10 minutes.</p><p><a href="${verificationCodeUrl(identity.email)}">Enter verification code</a></p><p>You can also verify your email using this link within 24 hours:</p><p><a href="${verifyUrl.toString()}">Verify email</a></p>`,
    );
  } catch (emailError) {
    db.exec("BEGIN");
    try {
      db.prepare("DELETE FROM users WHERE id=? AND is_active=0").run(userId);
      if (companyId !== null) db.prepare("DELETE FROM companies WHERE id=?").run(companyId);
      db.exec("COMMIT");
    } catch (cleanupError) {
      db.exec("ROLLBACK");
      throw cleanupError;
    }
    throw emailError;
  }
  logAuthentication(userId, identity.email, "register.oauth", true, { role: signup.role, provider: providerName });
  return { id: userId, email: identity.email };
}

function resCookie(res, name, value, maxAgeSeconds, secureSuffix = "") {
  const sameSite = cookieSameSite[0].toUpperCase() + cookieSameSite.slice(1);
  res.append("Set-Cookie", `${name}=${encodeURIComponent(value)}; HttpOnly; Path=/api/auth/oauth; Max-Age=${maxAgeSeconds}; SameSite=${sameSite}${secureSuffix}`);
}

function issueTokens(user, rememberMe = false) {
  const accessToken = jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    jwtSecret,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m" },
  );
  const refreshToken = jwt.sign(
    { sub: user.id, type: "refresh", jti: crypto.randomUUID() },
    jwtSecret,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d" },
  );
  const decoded = jwt.decode(refreshToken);
  db.prepare(`
    INSERT INTO refresh_tokens (user_id, token_hash, expires_at, remember_me)
    VALUES (?, ?, ?, ?)
  `).run(user.id, crypto.createHash("sha256").update(refreshToken).digest("hex"), new Date(decoded.exp * 1000).toISOString(), rememberMe ? 1 : 0);
  return { accessToken, refreshToken };
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = (authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null) || readCookie(req, "opream_access");
  if (!token) return error(res, 401, "Authentication required", "UNAUTHORIZED");

  try {
    const payload = jwt.verify(token, jwtSecret);
    const currentUser = db.prepare("SELECT id, email, role, is_active FROM users WHERE id=?").get(payload.sub);
    if (!currentUser || !currentUser.is_active) {
      return error(res, 401, "Account unavailable", "UNAUTHORIZED");
    }
    req.user = { ...payload, sub: currentUser.id, role: currentUser.role, email: currentUser.email };
    next();
  } catch {
    error(res, 401, "Invalid or expired access token", "UNAUTHORIZED");
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (normalizeRole(req.user.role) === "college_admin") return next();
    if (!roles.some((role) => normalizeRole(role) === normalizeRole(req.user.role))) {
      return error(res, 403, "Insufficient permissions", "FORBIDDEN");
    }
    next();
  };
}

function userPermissions(role) {
  const normalizedRole = normalizeRole(role);
  return db.prepare(`
    SELECT p.permission_key
    FROM role_permissions rp
    JOIN roles r ON r.id=rp.role_id
    JOIN permissions p ON p.id=rp.permission_id
    WHERE r.role_key=?
    ORDER BY p.permission_key
  `).all(normalizedRole).map((row) => row.permission_key);
}

function requirePermission(permissionKey) {
  return (req, res, next) => {
    if (normalizeRole(req.user.role) === "college_admin") return next();
    const actionByMethod = {
      GET: "view",
      HEAD: "view",
      POST: "create",
      PUT: "edit",
      PATCH: "edit",
      DELETE: "delete",
    };
    const requiredPermission = permissionKey.endsWith(".manage") &&
      permissionKey !== "college.permissions.manage" &&
      actionByMethod[req.method]
      ? `${permissionKey.slice(0, -".manage".length)}.${actionByMethod[req.method]}`
      : permissionKey;
    const permissions = userPermissions(req.user.role);
    if (!permissions.includes(requiredPermission)) {
      return error(res, 403, "Permission required", "PERMISSION_DENIED");
    }
    next();
  };
}

function requireAnyPermission(...permissionKeys) {
  return (req, res, next) => {
    if (normalizeRole(req.user.role) === "college_admin") return next();
    const granted = new Set(userPermissions(req.user.role));
    const actionByMethod = {
      GET: "view",
      HEAD: "view",
      POST: "create",
      PUT: "edit",
      PATCH: "edit",
      DELETE: "delete",
    };
    const allowed = permissionKeys.some((key) => {
      const requiredPermission = key.endsWith(".manage") &&
        key !== "college.permissions.manage" &&
        actionByMethod[req.method]
        ? `${key.slice(0, -".manage".length)}.${actionByMethod[req.method]}`
        : key;
      return granted.has(requiredPermission);
    });
    if (!allowed) {
      return error(res, 403, "Permission required", "PERMISSION_DENIED");
    }
    next();
  };
}

function hasPermission(user, permissionKey) {
  return userPermissions(user.role).includes(permissionKey);
}

function companyIdForUser(userId) {
  return db.prepare("SELECT company_id FROM company_accounts WHERE user_id=?").get(userId)?.company_id ?? null;
}

function canAccessPlacement(user, placementId) {
  const role = normalizeRole(user.role);
  if (role === "student") {
    return Boolean(db.prepare(`
      SELECT 1 FROM placements p
      JOIN students s ON s.id=p.student_id
      WHERE p.id=? AND s.user_id=?
    `).get(placementId, user.sub));
  }
  if (role === "mentor") {
    return Boolean(db.prepare(`
      SELECT 1 FROM placement_mentors
      WHERE placement_id=? AND mentor_user_id=?
    `).get(placementId, user.sub));
  }
  if (role === "company") {
    const companyId = companyIdForUser(user.sub);
    return companyId !== null && Boolean(db.prepare(`
      SELECT 1 FROM placements p
      JOIN opportunities o ON o.id=p.opportunity_id
      WHERE p.id=? AND o.company_id=?
    `).get(placementId, companyId));
  }
  if (role === "college_admin") {
    return hasPermission(user, "college.placements.approve");
  }
  return false;
}

app.get("/", (req, res) => success(res, { name: "Opream API", status: "running" }));
app.get("/health", (req, res) => success(res, { status: "healthy" }));
app.get("/api/auth/options", (req, res) => success(res, publicProviderConfiguration()));

app.get(
  "/api/college/account-requests",
  authenticate,
  authorize("college_admin"),
  requirePermission("college.accounts.view"),
  (req, res) => {
    const rows = db.prepare(`
      SELECT id, email, username, role, profile_json, created_at
      FROM users
      WHERE approval_status='pending_approval'
      ORDER BY created_at ASC, id ASC
    `).all();
    try {
      const requests = rows.map((row) => ({
        id: row.id,
        email: row.email,
        username: row.username,
        role: row.role,
        created_at: row.created_at,
        metadata: row.profile_json ? JSON.parse(row.profile_json) : {},
      }));
      return success(res, { requests });
    } catch (parseError) {
      console.error("Could not parse account request profile metadata", parseError);
      return error(res, 500, "Could not load account request metadata", "ACCOUNT_REQUEST_DATA_INVALID");
    }
  }
);

function decideAccountRequest(req, res, decision) {
  const userId = Number(req.params.id);
  if (!Number.isSafeInteger(userId) || userId < 1) {
    return error(res, 400, "Invalid account request", "INVALID_ACCOUNT_REQUEST");
  }
  const reasonValue = req.body?.reason;
  if (decision === "reject" && reasonValue !== undefined && typeof reasonValue !== "string") {
    return error(res, 400, "Rejection reason must be text", "INVALID_REJECTION_REASON");
  }
  const reason = typeof reasonValue === "string" ? reasonValue.trim() : "";
  if (reason.length > 500) {
    return error(res, 400, "Rejection reason is too long", "INVALID_REJECTION_REASON");
  }
  const user = db.prepare(
    "SELECT id, email, approval_status FROM users WHERE id=?"
  ).get(userId);
  if (!user) return error(res, 404, "Account request not found", "ACCOUNT_REQUEST_NOT_FOUND");
  if (user.approval_status !== "pending_approval") {
    return error(res, 409, "Account request is no longer pending", "ACCOUNT_REQUEST_ALREADY_DECIDED");
  }

  const transaction = db.transaction(() => {
    const update = decision === "approve"
      ? db.prepare(`
          UPDATE users
          SET approval_status='active', is_active=1, rejection_reason=NULL,
              approved_at=CURRENT_TIMESTAMP, approved_by=?, updated_at=CURRENT_TIMESTAMP
          WHERE id=? AND approval_status='pending_approval'
        `).run(req.user.sub, userId)
      : db.prepare(`
          UPDATE users
          SET approval_status='rejected', is_active=0, rejection_reason=?,
              approved_at=NULL, approved_by=?, updated_at=CURRENT_TIMESTAMP
          WHERE id=? AND approval_status='pending_approval'
        `).run(reason || null, req.user.sub, userId);
    if (update.changes !== 1) return false;
    db.prepare(`
      INSERT INTO notifications (user_id, title, body, category, "read", target)
      VALUES (?, ?, ?, 'account', 0, '/')
    `).run(
      userId,
      decision === "approve" ? "Account approved" : "Account request rejected",
      decision === "approve"
        ? "Your account has been approved. You can now sign in."
        : reason || "Your account request was rejected."
    );
    return true;
  });
  if (!transaction()) {
    return error(res, 409, "Account request is no longer pending", "ACCOUNT_REQUEST_ALREADY_DECIDED");
  }
  return success(res, { id: userId, status: decision === "approve" ? "active" : "rejected" });
}

app.post(
  "/api/college/account-requests/:id/approve",
  authenticate,
  authorize("college_admin"),
  requirePermission("college.accounts.approve"),
  (req, res) => decideAccountRequest(req, res, "approve")
);

app.post(
  "/api/college/account-requests/:id/reject",
  authenticate,
  authorize("college_admin"),
  requirePermission("college.accounts.approve"),
  (req, res) => decideAccountRequest(req, res, "reject")
);

app.post("/api/auth/register", async (req, res) => {
  const body = req.body || {};
  const role = String(body.role || "").trim().toLowerCase();
  const email = String(body.email || "").trim().toLowerCase();
  const fullName = String(body.fullName || "").trim();
  const password = body.password;
  const phone = String(body.phone || "").trim();
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
  if (!["student", "mentor", "company"].includes(role)) {
    return error(res, 400, "Choose a supported account type", "INVALID_ROLE");
  }
  if (!emailValid || fullName.length < 2 || fullName.length > 120 || !validPassword(password)) {
    return error(res, 400, "Provide a valid email and name, and a password of 12-128 characters with upper-case, lower-case, and numeric characters.", "VALIDATION_ERROR");
  }
  if (!takeRateLimit(registrationAttempts, emailRateKey(req, email), 5, 60 * 60 * 1000)) {
    return error(res, 429, "Too many registration attempts. Try again later.", "RATE_LIMITED");
  }
  if (phone && !/^\+?[1-9]\d{8,14}$/.test(phone.replace(/[\s()-]/g, ""))) {
    return error(res, 400, "Enter a valid phone number in international format", "INVALID_PHONE");
  }
  if (body.password !== body.confirmPassword) {
    return error(res, 400, "Passwords do not match", "PASSWORD_MISMATCH");
  }
  const profile = {
    student: {
      nationalId: String(body.nationalId || "").trim(),
      universityId: String(body.universityId || "").trim(),
      college: String(body.college || "").trim(),
      department: String(body.department || "").trim(),
    },
    mentor: {
      qualifications: String(body.qualifications || "").trim(),
      employer: String(body.employer || "").trim(),
    },
    company: {
      companyName: String(body.companyName || "").trim(),
      website: String(body.website || "").trim(),
    },
  }[role];
  if (role === "student" && (!phone || !/^\d{14}$/.test(profile.nationalId)
    || !profile.universityId || profile.universityId.length > 64 || !profile.college || profile.college.length > 120
    || profile.department.length > 120)) {
    return error(res, 400, "Student registration requires a phone number, 14-digit national ID, university ID, and college.", "STUDENT_PROFILE_REQUIRED");
  }
  if (role === "mentor" && (!phone || profile.qualifications.length < 3 || profile.qualifications.length > 2000
    || profile.employer.length > 160)) {
    return error(res, 400, "Mentor registration requires a valid phone number and qualifications.", "MENTOR_PROFILE_REQUIRED");
  }
  let websiteIsValid = true;
  if (role === "company" && profile.website) {
    try {
      const website = new URL(profile.website);
      websiteIsValid = ["http:", "https:"].includes(website.protocol) && Boolean(website.hostname)
        && !website.username && !website.password && profile.website.length <= 2000;
    } catch {
      websiteIsValid = false;
    }
  }
  if (role === "company" && (!phone || !profile.companyName || profile.companyName.length > 160 || !websiteIsValid)) {
    return error(res, 400, "Company registration requires a valid company name and website URL.", "COMPANY_PROFILE_REQUIRED");
  }

  const existing = db.prepare("SELECT id FROM users WHERE lower(email)=?").get(email);
  if (existing) return error(res, 409, "An account with this email already exists", "EMAIL_ALREADY_REGISTERED");
  let userId;
  let tokenHash;
  let transactionStarted = false;
  let transactionCommitted = false;
  try {
    const token = createOneTimeToken();
    tokenHash = token.tokenHash;
    const verificationCode = createEmailVerificationCode(email);
    db.exec("BEGIN");
    transactionStarted = true;
    const created = db.prepare(`
      INSERT INTO users (email, username, password_hash, role, is_active, profile_json, approval_status)
      VALUES (?, ?, ?, ?, 0, ?, 'email_pending')
    `).run(email, null, hashPassword(password), role, JSON.stringify({ fullName, phone, ...profile }));
    userId = Number(created.lastInsertRowid);
    if (role === "student") {
      db.prepare(`
        INSERT INTO students (user_id, name_en, national_id, university_id, email, mobile, department, college)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(userId, fullName, profile.nationalId, profile.universityId, email, phone || null, profile.department || null, profile.college);
    } else if (role === "mentor") {
      db.prepare("INSERT INTO mentor_profiles (user_id, phone, qualifications, employer) VALUES (?, ?, ?, ?)").run(
        userId, phone, profile.qualifications, profile.employer || null,
      );
    } else {
      const companyId = Number(db.prepare(`
        INSERT INTO companies (name, status, contract_status)
        VALUES (?, 'pending', 'Draft')
      `).run(profile.companyName).lastInsertRowid);
      db.prepare("INSERT INTO company_accounts (company_id, user_id) VALUES (?, ?)").run(companyId, userId);
      db.prepare("INSERT INTO company_profiles (user_id, company_id, phone, website) VALUES (?, ?, ?, ?)").run(
        userId, companyId, phone || null, profile.website || null,
      );
    }
    db.prepare(`
      INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
      VALUES (?, ?, ?)
    `).run(userId, tokenHash, new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString());
    db.prepare(`
      INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
      VALUES (?, ?, ?)
    `).run(userId, verificationCode.tokenHash, new Date(Date.now() + 10 * 60 * 1000).toISOString());
    db.exec("COMMIT");
    transactionStarted = false;
    transactionCommitted = true;
    logAuthentication(userId, email, "register", true, { role });
    const verifyUrl = new URL("/verify-email", frontendBaseUrl());
    verifyUrl.searchParams.set("token", token.token);
    await sendAccountEmail(
      email,
      "Verify your Opream account",
      `Your email verification code is ${verificationCode.code}. It expires in 10 minutes. Enter it here: ${verificationCodeUrl(email)}. You can also use this link within 24 hours: ${verifyUrl.toString()}`,
      `<p>Your Opream verification code is <strong>${verificationCode.code}</strong>. It expires in 10 minutes.</p><p><a href="${verificationCodeUrl(email)}">Enter verification code</a></p><p>You can also verify your email using this link within 24 hours:</p><p><a href="${verifyUrl.toString()}">Verify email</a></p>`,
    );
    success(res, { registered: true, verificationRequired: true }, 201);
  } catch (registrationError) {
    if (transactionStarted) db.exec("ROLLBACK");
    if (transactionCommitted) {
      console.error("VERIFICATION_EMAIL_FAILED:", registrationError.message);
      return error(res, registrationError.message === "EMAIL_NOT_CONFIGURED" ? 503 : 502, "Account created, but the verification email could not be sent. Use resend verification after email service configuration.", registrationError.message === "EMAIL_NOT_CONFIGURED" ? "EMAIL_NOT_CONFIGURED" : "EMAIL_SERVICE_UNAVAILABLE");
    }
    if (registrationError.code === "EMAIL_NOT_CONFIGURED") {
      if (tokenHash) db.prepare("DELETE FROM email_verification_tokens WHERE token_hash=?").run(tokenHash);
      return error(res, 503, "Email verification is not configured. Contact the portal administrator.", "EMAIL_NOT_CONFIGURED");
    }
    if (String(registrationError.code || "").startsWith("SQLITE_CONSTRAINT")) {
      return error(res, 409, "The email or student identity is already registered", "IDENTITY_ALREADY_REGISTERED");
    }
    console.error("REGISTRATION_FAILED:", registrationError.message);
    return error(res, 500, "Registration could not be completed", "REGISTRATION_FAILED");
  }
});

const verificationCodeAttempts = new Map();

app.post("/api/auth/verify-email", (req, res) => {
  const token = String(req.body.token || "");
  const email = String(req.body.email || "").trim().toLowerCase();
  const code = String(req.body.code || "");
  const isCodeVerification =
    /^[0-9]{6}$/.test(code) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    email.length <= 254;
  if (isCodeVerification) {
    const now = Date.now();
    const attemptKey = `${req.ip}:${email}`;
    let attempts = verificationCodeAttempts.get(attemptKey);
    if (!attempts || now - attempts.startedAt >= 15 * 60 * 1000) {
      attempts = { startedAt: now, count: 0 };
      verificationCodeAttempts.set(attemptKey, attempts);
    }
    if (attempts.count >= 5) {
      return error(res, 429, "Too many verification attempts", "VERIFICATION_RATE_LIMITED");
    }
    attempts.count += 1;
    if (verificationCodeAttempts.size > 2000) {
      for (const [key, value] of verificationCodeAttempts) {
        if (now - value.startedAt >= 15 * 60 * 1000) verificationCodeAttempts.delete(key);
      }
      if (verificationCodeAttempts.size > 2000) {
        verificationCodeAttempts.delete(verificationCodeAttempts.keys().next().value);
      }
    }
  }
  if (!isCodeVerification && !/^[a-f0-9]{64}$/i.test(token)) return error(res, 400, "Invalid or expired verification link", "INVALID_VERIFICATION_TOKEN");
  const tokenHash = isCodeVerification
    ? crypto.createHmac("sha256", jwtSecret).update(`${email}:${code}`).digest("hex")
    : crypto.createHash("sha256").update(token).digest("hex");
  const pending = db.prepare(`
    SELECT evt.id, evt.user_id, u.email
    FROM email_verification_tokens evt
    JOIN users u ON u.id=evt.user_id
    WHERE evt.token_hash=? AND evt.used_at IS NULL AND evt.expires_at>?
  `).get(tokenHash, new Date().toISOString());
  if (!pending) return error(res, 400, "Invalid or expired verification link", "INVALID_VERIFICATION_TOKEN");
  db.exec("BEGIN");
  try {
    db.prepare(    "UPDATE users SET approval_status='pending_approval', is_active=0, updated_at=CURRENT_TIMESTAMP WHERE id=?").run(pending.user_id);
    db.prepare("UPDATE email_verification_tokens SET used_at=CURRENT_TIMESTAMP WHERE id=? AND used_at IS NULL").run(pending.id);
    db.prepare("UPDATE email_verification_tokens SET used_at=CURRENT_TIMESTAMP WHERE user_id=? AND used_at IS NULL").run(pending.user_id);
    logAuthentication(pending.user_id, pending.email, "email.verify", true);
    db.exec("COMMIT");
  } catch (verificationError) {
    db.exec("ROLLBACK");
    throw verificationError;
  }
  success(res, { verified: true, status: "pending_approval" });
});

app.post("/api/auth/resend-verification", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return error(res, 400, "A valid email address is required", "VALIDATION_ERROR");
  }
  if (!takeRateLimit(emailVerificationAttempts, emailRateKey(req, email), 3, 60 * 60 * 1000)) {
    return error(res, 429, "Too many verification requests. Try again later.", "RATE_LIMITED");
  }
  const pending = db.prepare(`
    SELECT id, approval_status
    FROM users
    WHERE lower(email)=? AND is_active=0
      AND approval_status IN ('email_pending', 'approved')
  `).get(email);
  if (pending) {
    const token = createOneTimeToken();
    const verificationCode = createEmailVerificationCode(email);
    db.prepare("UPDATE email_verification_tokens SET used_at=CURRENT_TIMESTAMP WHERE user_id=? AND used_at IS NULL").run(pending.id);
    db.prepare(`
      INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
      VALUES (?, ?, ?)
    `).run(pending.id, token.tokenHash, new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString());
    db.prepare(`
      INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
      VALUES (?, ?, ?)
    `).run(pending.id, verificationCode.tokenHash, new Date(Date.now() + 10 * 60 * 1000).toISOString());
    const verifyUrl = new URL("/verify-email", frontendBaseUrl());
    verifyUrl.searchParams.set("token", token.token);
    const codeUrl = verificationCodeUrl(email);
    try {
      await sendAccountEmail(
        email,
        "Verify your Opream account",
        `Your email verification code is ${verificationCode.code}. It expires in 10 minutes. Enter it here: ${codeUrl}. You can also use this link within 24 hours: ${verifyUrl}`,
        `<p>Your Opream verification code is <strong>${verificationCode.code}</strong>. It expires in 10 minutes.</p><p><a href="${codeUrl}">Enter verification code</a></p><p><a href="${verifyUrl}">Verify your email address</a></p>`,
      );
    } catch (mailError) {
      db.prepare("UPDATE email_verification_tokens SET used_at=CURRENT_TIMESTAMP WHERE token_hash=?").run(token.tokenHash);
      db.prepare("UPDATE email_verification_tokens SET used_at=CURRENT_TIMESTAMP WHERE token_hash=?").run(verificationCode.tokenHash);
      console.error("VERIFICATION_EMAIL_FAILED:", mailError.message);
      return error(res, mailError.message === "EMAIL_NOT_CONFIGURED" ? 503 : 502, "Verification email could not be sent", mailError.message === "EMAIL_NOT_CONFIGURED" ? "EMAIL_NOT_CONFIGURED" : "EMAIL_SERVICE_UNAVAILABLE");
    }
  }
  success(res, { message: "If an unverified account matches that email, verification instructions will be sent." }, 202);
});

app.post("/api/auth/admin-invitations", authenticate, requirePermission("college.permissions.manage"), async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return error(res, 400, "A valid email address is required", "VALIDATION_ERROR");
  }
  if (db.prepare("SELECT 1 FROM users WHERE lower(email)=?").get(email)) {
    return error(res, 409, "This email already belongs to an account", "EMAIL_ALREADY_REGISTERED");
  }
  const token = createOneTimeToken();
  const invitation = db.prepare(`
    INSERT INTO admin_invitations (email, role, token_hash, invited_by, expires_at)
    VALUES (?, 'college_admin', ?, ?, ?)
  `).run(email, token.tokenHash, req.user.sub, new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString());
  const inviteUrl = new URL("/register/admin", frontendBaseUrl());
  inviteUrl.searchParams.set("token", token.token);
  try {
    await sendAccountEmail(email, "RISE administrator invitation", `Accept this invitation within 48 hours: ${inviteUrl}`, `<p><a href="${inviteUrl}">Accept the administrator invitation</a></p>`);
  } catch (mailError) {
    db.prepare("DELETE FROM admin_invitations WHERE id=?").run(invitation.lastInsertRowid);
    console.error("ADMIN_INVITATION_EMAIL_FAILED:", mailError.message);
    return error(res, mailError.message === "EMAIL_NOT_CONFIGURED" ? 503 : 502, "Invitation email could not be sent", mailError.message === "EMAIL_NOT_CONFIGURED" ? "EMAIL_NOT_CONFIGURED" : "EMAIL_SERVICE_UNAVAILABLE");
  }
  success(res, { invitationSent: true }, 201);
});

app.post("/api/auth/register/admin", async (req, res) => {
  const token = String(req.body.token || "");
  const email = String(req.body.email || "").trim().toLowerCase();
  const fullName = String(req.body.fullName || "").trim();
  const password = req.body.password;
  if (!/^[a-f0-9]{64}$/i.test(token) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || fullName.length < 2 || fullName.length > 120 || !validPassword(password) || password !== req.body.confirmPassword) {
    return error(res, 400, "Invalid invitation or account details", "VALIDATION_ERROR");
  }
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const invitation = db.prepare(`
    SELECT id, email FROM admin_invitations
    WHERE token_hash=? AND lower(email)=? AND used_at IS NULL AND expires_at>?
  `).get(tokenHash, email, new Date().toISOString());
  if (!invitation) return error(res, 400, "This administrator invitation is invalid or expired", "INVALID_INVITATION");
  db.exec("BEGIN");
  try {
    const created = db.prepare(`
      INSERT INTO users (email, password_hash, role, is_active, profile_json, approval_status)
      VALUES (?, ?, 'college_admin', 0, ?, 'pending_approval')
    `).run(email, hashPassword(password), JSON.stringify({ fullName }));
    db.prepare("UPDATE admin_invitations SET used_at=CURRENT_TIMESTAMP WHERE id=? AND used_at IS NULL").run(invitation.id);
    logAuthentication(Number(created.lastInsertRowid), email, "admin.invitation.accept", true);
    db.exec("COMMIT");
  } catch (creationError) {
    db.exec("ROLLBACK");
    if (String(creationError.code || "").startsWith("SQLITE_CONSTRAINT")) return error(res, 409, "An account with this email already exists", "EMAIL_ALREADY_REGISTERED");
    throw creationError;
  }
  success(res, { registered: true, role: "college_admin" }, 201);
});

app.post("/api/auth/login", (req, res) => {
  const account = String(req.body.account || req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const attemptKey = `${req.ip}:${account}`;
  const attempt = loginAttempts.get(attemptKey);
  if (attempt && attempt.lockedUntil > Date.now()) {
    return error(res, 423, "Account locked. Try again after 15 minutes.", "ACCOUNT_LOCKED");
  }
  if (!account || password.length < 8) {
    return error(res, 400, "Account and password are required", "VALIDATION_ERROR");
  }

  const user = db.prepare("SELECT * FROM users WHERE lower(email) = ? OR lower(username) = ?").get(account, account);
  if (!user || !passwordMatches(password, user.password_hash)) {
    const nextAttempt = attempt ? { failures: attempt.failures + 1, lockedUntil: attempt.lockedUntil || 0 } : { failures: 1, lockedUntil: 0 };
    if (nextAttempt.failures >= 5) nextAttempt.lockedUntil = Date.now() + 15 * 60 * 1000;
    loginAttempts.set(attemptKey, nextAttempt);
    logAuthentication(user?.id, user?.email || account, "login", false);
    return error(res, 401, "Invalid email or password", "INVALID_CREDENTIALS");
  }
  if (user.approval_status === "pending_approval") {
    return error(res, 423, "Account under review", "ACCOUNT_PENDING_APPROVAL");
  }
  if (user.approval_status === "rejected") {
    return error(res, 403, "Account request was rejected", "ACCOUNT_REJECTED");
  }
  if (!user.is_active) {
    logAuthentication(user.id, user.email, "login", false, { reason: "inactive" });
    return error(res, 423, "Account is inactive", "ACCOUNT_INACTIVE");
  }

  loginAttempts.delete(attemptKey);
  const rememberMe = req.body.rememberMe === true;
  const tokens = issueTokens(user, rememberMe);
  setAuthCookies(res, tokens, rememberMe);
  logAuthentication(user.id, user.email, "login", true);
  const profile = user.profile_json ? JSON.parse(user.profile_json) : null;
  const response = { user: { id: user.id, email: user.email, role: user.role, ...(profile || {}) } };
  if (req.get("X-Client-Type") !== "browser") {
    response.accessToken = tokens.accessToken;
    response.refreshToken = tokens.refreshToken;
  }
  success(res, response);
});

app.get("/api/auth/oauth/:provider", (req, res) => {
  const providerName = String(req.params.provider || "").toLowerCase();
  let returnUrl = req.query.returnUrl;
  if (typeof returnUrl !== "string" || !returnUrl.startsWith("/") || returnUrl.startsWith("//") || returnUrl.startsWith("/\\")) {
    returnUrl = null;
  }
  const authorizeUrl = oauthAuthorizationUrl(req, res, providerName, returnUrl);
  if (!authorizeUrl) return error(res, 503, "This sign-in provider is not configured", "OAUTH_NOT_CONFIGURED");
  res.redirect(authorizeUrl);
});

app.post("/api/auth/oauth/:provider/register", (req, res) => {
  const providerName = String(req.params.provider || "").toLowerCase();
  if (!getOAuthProvider(providerName)) {
    return error(res, 503, "This sign-in provider is not configured", "OAUTH_NOT_CONFIGURED");
  }
  const normalized = normalizeOAuthSignup(req.body || {});
  if (normalized.error) return error(res, 400, normalized.error, normalized.code);
  if (!takeRateLimit(registrationAttempts, `oauth:${providerName}:${req.ip}`, 5, 60 * 60 * 1000)) {
    return error(res, 429, "Too many registration attempts. Try again later.", "RATE_LIMITED");
  }
  try {
    mailConfiguration();
    const authorizeUrl = oauthAuthorizationUrl(req, res, providerName, null, normalized.signup);
    if (!authorizeUrl) return error(res, 503, "This sign-in provider is not configured", "OAUTH_NOT_CONFIGURED");
    success(res, { authorizeUrl });
  } catch (configurationError) {
    if (configurationError.message !== "EMAIL_NOT_CONFIGURED") throw configurationError;
    return error(res, 503, "Email verification is not configured. Contact the portal administrator.", "EMAIL_NOT_CONFIGURED");
  }
});

app.get("/api/auth/oauth/:provider/callback", async (req, res) => {
  const providerName = String(req.params.provider || "").toLowerCase();
  const frontend = frontendBaseUrl();
  const fail = (code, registration = false) => {
    const target = new URL(registration ? "/register" : "/login", frontend);
    target.searchParams.set("authError", code);
    resCookie(res, "opream_oauth_state", "", 0, isProduction ? "; Secure" : "");
    res.redirect(target.toString());
  };
  const provider = getOAuthProvider(providerName);
  if (!provider) return fail("oauth_not_configured");
  const state = String(req.query.state || "");
  const stateCookie = readCookie(req, "opream_oauth_state");
  if (!state || !stateCookie || state !== stateCookie) return fail("oauth_state_invalid");
  const stateHash = crypto.createHash("sha256").update(state).digest("hex");
  const storedState = db.prepare(`
    SELECT state_hash, return_url, signup_json FROM oauth_states
    WHERE state_hash=? AND provider=? AND expires_at>?
  `).get(stateHash, providerName, new Date().toISOString());
  if (!storedState || req.query.error || typeof req.query.code !== "string") {
    db.prepare("DELETE FROM oauth_states WHERE state_hash=?").run(stateHash);
    return fail("oauth_callback_invalid");
  }
  db.prepare("DELETE FROM oauth_states WHERE state_hash=?").run(stateHash);
  try {
    const redirectUri = oauthCallbackUrl(req, providerName);
    const tokenBody = new URLSearchParams({
      client_id: provider.clientId,
      client_secret: provider.clientSecret,
      code: String(req.query.code),
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    });
    const tokenResponse = await fetch(provider.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: tokenBody,
      signal: AbortSignal.timeout(10000),
    });
    if (!tokenResponse.ok) throw new Error("OAuth token exchange failed");
    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) throw new Error("OAuth provider returned no access token");
    let identity;
    if (providerName === "google") {
      const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
        signal: AbortSignal.timeout(10000),
      });
      if (!profileResponse.ok) throw new Error("Google profile lookup failed");
      const profile = await profileResponse.json();
      if (profile.email_verified !== true || !profile.sub) throw new Error("Google email is not verified");
      identity = { id: String(profile.sub), email: String(profile.email || "").toLowerCase(), name: String(profile.name || "") };
    } else if (providerName === "microsoft") {
      const profileResponse = await fetch("https://graph.microsoft.com/v1.0/me?$select=id,mail,userPrincipalName", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
        signal: AbortSignal.timeout(10000),
      });
      if (!profileResponse.ok) throw new Error("Microsoft profile lookup failed");
      const profile = await profileResponse.json();
      identity = { id: String(profile.id || ""), email: String(profile.mail || profile.userPrincipalName || "").toLowerCase(), name: String(profile.displayName || "") };
    } else {
      const profileResponse = await fetch("https://api.github.com/user", {
        headers: { Authorization: `Bearer ${tokenData.access_token}`, Accept: "application/vnd.github+json", "User-Agent": "RISE-Portal" },
        signal: AbortSignal.timeout(10000),
      });
      if (!profileResponse.ok) throw new Error("GitHub profile lookup failed");
      const profile = await profileResponse.json();
      const emailResponse = await fetch("https://api.github.com/user/emails", {
        headers: { Authorization: `Bearer ${tokenData.access_token}`, Accept: "application/vnd.github+json", "User-Agent": "RISE-Portal" },
        signal: AbortSignal.timeout(10000),
      });
      if (!emailResponse.ok) throw new Error("GitHub email lookup failed");
      const emails = await emailResponse.json();
      const verifiedEmail = emails.find((item) => item.primary && item.verified);
      identity = { id: String(profile.id || ""), email: String(verifiedEmail?.email || "").toLowerCase(), name: String(profile.name || profile.login || "") };
    }
    if (!identity.id || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity.email)) {
      throw new Error("OAuth provider did not return a verified email");
    }
    let user = db.prepare(`
      SELECT u.* FROM oauth_accounts oa JOIN users u ON u.id=oa.user_id
      WHERE oa.provider=? AND oa.provider_user_id=?
    `).get(providerName, identity.id);
    if (!user) {
      user = db.prepare("SELECT * FROM users WHERE lower(email)=? AND is_active=1").get(identity.email);
      if (!user && storedState.signup_json) {
        const signup = JSON.parse(decryptOAuthSignupData(storedState.signup_json));
        const registered = await createOAuthSignupAccount(providerName, identity, signup);
        if (registered) {
          resCookie(res, "opream_oauth_state", "", 0, isProduction ? "; Secure" : "");
          const target = new URL("/login", frontend);
          target.searchParams.set("authNotice", "verification_sent");
          return res.redirect(target.toString());
        }
        user = db.prepare("SELECT * FROM users WHERE lower(email)=? AND is_active=1").get(identity.email);
      }
      if (!user) throw new Error("No active portal account matches this verified provider email");
      db.prepare(`
        INSERT INTO oauth_accounts (user_id, provider, provider_user_id, email)
        VALUES (?, ?, ?, ?)
      `).run(user.id, providerName, identity.id, identity.email);
    }
    if (!user.is_active) throw new Error("The matching account is not active");
    logAuthentication(user.id, user.email, `oauth.${providerName}`, true);
    const tokens = issueTokens(user, true);
    setAuthCookies(res, tokens, true);
    resCookie(res, "opream_oauth_state", "", 0, isProduction ? "; Secure" : "");
    const destination = new URL("/auth/callback", frontend);
    if (storedState.return_url) destination.searchParams.set("returnUrl", storedState.return_url);
    res.redirect(destination.toString());
  } catch (oauthError) {
    console.error(`OAUTH_${providerName.toUpperCase()}_CALLBACK_FAILED:`, oauthError.message);
    const registration = Boolean(storedState.signup_json);
    const code = oauthError.message === "EMAIL_NOT_CONFIGURED"
      ? "email_not_configured"
      : oauthError.message.includes("No active portal account") || oauthError.message.includes("not active")
        ? "account_not_found"
        : "oauth_sign_in_failed";
    return fail(code, registration);
  }
});

app.post("/api/auth/passkeys/register/options", authenticate, async (req, res) => {
  const user = db.prepare("SELECT id, email, is_active FROM users WHERE id=?").get(req.user.sub);
  if (!user?.is_active) return error(res, 401, "Account unavailable", "UNAUTHORIZED");
  const config = webAuthnConfiguration();
  const credentials = db.prepare("SELECT credential_id, transports_json FROM passkey_credentials WHERE user_id=?").all(user.id);
  const options = await generateRegistrationOptions({
    rpName: config.rpName,
    rpID: config.rpID,
    userName: user.email,
    userID: new Uint8Array(Buffer.from(String(user.id))),
    userDisplayName: user.email,
    attestationType: "none",
    excludeCredentials: credentials.map((item) => ({
      id: item.credential_id,
      transports: item.transports_json ? JSON.parse(item.transports_json) : [],
    })),
    authenticatorSelection: { residentKey: "preferred", userVerification: "preferred" },
  });
  storeWebAuthnChallenge(options.challenge, user.id, "register");
  success(res, options);
});

app.post("/api/auth/passkeys/register/verify", authenticate, async (req, res) => {
  const response = req.body.response;
  const challenge = challengeFromClientData(response);
  if (!response?.id || !challenge) return error(res, 400, "Invalid passkey response", "INVALID_PASSKEY_RESPONSE");
  const user = db.prepare("SELECT id, email FROM users WHERE id=? AND is_active=1").get(req.user.sub);
  if (!user || !consumeWebAuthnChallenge(challenge, user.id, "register")) {
    return error(res, 400, "Passkey challenge is invalid or expired", "INVALID_PASSKEY_CHALLENGE");
  }
  const config = webAuthnConfiguration();
  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: config.origins,
    expectedRPID: config.rpID,
  });
  if (!verification.verified || !verification.registrationInfo) {
    return error(res, 400, "Passkey verification failed", "PASSKEY_VERIFICATION_FAILED");
  }
  const credential = verification.registrationInfo.credential;
  db.prepare(`
    INSERT INTO passkey_credentials (credential_id, user_id, public_key, counter, transports_json, device_type, backed_up)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    credential.id,
    user.id,
    Buffer.from(credential.publicKey).toString("base64url"),
    credential.counter,
    JSON.stringify(response.response.transports || []),
    verification.registrationInfo.credentialDeviceType,
    verification.registrationInfo.credentialBackedUp ? 1 : 0,
  );
  success(res, { registered: true }, 201);
});

app.post("/api/auth/passkeys/login/options", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error(res, 400, "Enter the account email address", "VALIDATION_ERROR");
  if (!takeRateLimit(passkeyAttempts, emailRateKey(req, email), 10, 15 * 60 * 1000)) {
    return error(res, 429, "Too many passkey attempts. Try again later.", "RATE_LIMITED");
  }
  const user = db.prepare("SELECT id, is_active FROM users WHERE lower(email)=?").get(email);
  const credentials = user?.is_active
    ? db.prepare("SELECT credential_id, transports_json FROM passkey_credentials WHERE user_id=?").all(user.id)
    : [];
  if (!credentials.length) return error(res, 404, "No passkeys are registered for this account", "PASSKEY_NOT_FOUND");
  const options = await generateAuthenticationOptions({
    rpID: webAuthnConfiguration().rpID,
    userVerification: "preferred",
    allowCredentials: credentials.map((item) => ({
      id: item.credential_id,
      transports: item.transports_json ? JSON.parse(item.transports_json) : [],
    })),
  });
  storeWebAuthnChallenge(options.challenge, user.id, "login");
  success(res, options);
});

app.post("/api/auth/passkeys/login/verify", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const response = req.body.response;
  if (!response?.id || !challengeFromClientData(response)) return error(res, 400, "Invalid passkey response", "INVALID_PASSKEY_RESPONSE");
  if (!takeRateLimit(passkeyAttempts, emailRateKey(req, email), 10, 15 * 60 * 1000)) {
    return error(res, 429, "Too many passkey attempts. Try again later.", "RATE_LIMITED");
  }
  const user = db.prepare("SELECT * FROM users WHERE lower(email)=? AND is_active=1").get(email);
  const storedCredential = user
    ? db.prepare("SELECT * FROM passkey_credentials WHERE user_id=? AND credential_id=?").get(user.id, response.id)
    : null;
  const challenge = challengeFromClientData(response);
  if (!user || !storedCredential || !challenge || !consumeWebAuthnChallenge(challenge, user.id, "login")) {
    logAuthentication(user?.id, email, "passkey.login", false);
    return error(res, 401, "Passkey sign-in failed", "PASSKEY_AUTHENTICATION_FAILED");
  }
  const config = webAuthnConfiguration();
  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: config.origins,
    expectedRPID: config.rpID,
    credential: credentialForWebAuthn(storedCredential),
  });
  if (!verification.verified) {
    logAuthentication(user.id, email, "passkey.login", false);
    return error(res, 401, "Passkey sign-in failed", "PASSKEY_AUTHENTICATION_FAILED");
  }
  db.prepare(`
    UPDATE passkey_credentials SET counter=?, device_type=?, backed_up=?, last_used_at=CURRENT_TIMESTAMP
    WHERE credential_id=? AND user_id=?
  `).run(
    verification.authenticationInfo.newCounter,
    verification.authenticationInfo.credentialDeviceType,
    verification.authenticationInfo.credentialBackedUp ? 1 : 0,
    storedCredential.credential_id,
    user.id,
  );
  const rememberMe = req.body.rememberMe === true;
  const tokens = issueTokens(user, rememberMe);
  setAuthCookies(res, tokens, rememberMe);
  logAuthentication(user.id, email, "passkey.login", true);
  success(res, { user: { id: user.id, email: user.email, role: user.role } });
});

app.get("/api/auth/passkeys", authenticate, (req, res) => {
  success(res, db.prepare(`
    SELECT credential_id AS id, device_type AS deviceType, backed_up AS backedUp, created_at AS createdAt, last_used_at AS lastUsedAt
    FROM passkey_credentials WHERE user_id=? ORDER BY created_at DESC
  `).all(req.user.sub));
});

app.delete("/api/auth/passkeys/:credentialId", authenticate, (req, res) => {
  const deleted = db.prepare("DELETE FROM passkey_credentials WHERE user_id=? AND credential_id=?").run(req.user.sub, req.params.credentialId);
  if (!deleted.changes) return error(res, 404, "Passkey not found", "NOT_FOUND");
  success(res, { deleted: true });
});

app.post("/api/auth/forgot-password", async (req, res) => {
  const email = String(req.body.email || req.body.account || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return error(res, 400, "A valid email address is required", "VALIDATION_ERROR");
  }

  let mail;
  try {
    mail = mailConfiguration();
  } catch (configurationError) {
    if (configurationError.message !== "EMAIL_NOT_CONFIGURED") throw configurationError;
    return error(res, 503, "Password recovery is not configured on this server", "EMAIL_NOT_CONFIGURED");
  }
  const resetKey = emailRateKey(req, email);
  if (!takeRateLimit(passwordResetAttempts, resetKey, 3, 60 * 60 * 1000)) {
    return error(res, 429, "Too many reset requests. Try again later.", "RATE_LIMITED");
  }
  try {
    await mail.transporter.verify();
  } catch (mailError) {
    console.error("PASSWORD_RESET_SMTP_UNAVAILABLE:", mailError.message);
    return error(res, 503, "Password recovery email service is unavailable", "EMAIL_SERVICE_UNAVAILABLE");
  }

  const user = db.prepare("SELECT id FROM users WHERE lower(email)=? AND is_active=1").get(email);
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    db.prepare("DELETE FROM password_reset_tokens WHERE expires_at<=? OR used_at IS NOT NULL").run(new Date().toISOString());
    db.prepare(`
      INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
      VALUES (?, ?, ?)
    `).run(user.id, tokenHash, expiresAt);

    const resetUrl = new URL("/reset-password", mail.frontendBaseUrl);
    resetUrl.searchParams.set("token", token);
    try {
      await mail.transporter.sendMail({
        from: mail.from,
        to: email,
        subject: "Reset your Opream password",
        text: `Use this link within 60 minutes to reset your password: ${resetUrl.toString()}`,
        html: `<p>Use this link within 60 minutes to reset your Opream password:</p><p><a href="${resetUrl.toString()}">Reset password</a></p>`,
      });
    } catch (mailError) {
      db.prepare("DELETE FROM password_reset_tokens WHERE token_hash=?").run(tokenHash);
      console.error("PASSWORD_RESET_EMAIL_DELIVERY_FAILED:", mailError.message);
      return error(res, 502, "Password recovery email could not be delivered", "EMAIL_DELIVERY_FAILED");
    }
  }

  success(res, { message: "If an active account matches that email, reset instructions will be sent." }, 202);
});

app.post("/api/auth/reset-password", (req, res) => {
  const token = String(req.body.token || "");
  const password = String(req.body.password || "");
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return error(res, 400, "A valid password reset token is required", "INVALID_RESET_TOKEN");
  }
  if (password.length < 12 || password.length > 128 || !/\d/.test(password)) {
    return error(res, 400, "Password must be 12-128 characters and include at least one number", "PASSWORD_POLICY");
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const reset = db.prepare(`
    SELECT prt.id, prt.user_id
    FROM password_reset_tokens prt
    JOIN users u ON u.id=prt.user_id
    WHERE prt.token_hash=? AND prt.used_at IS NULL AND prt.expires_at>?
      AND u.is_active=1
  `).get(tokenHash, new Date().toISOString());
  if (!reset) return error(res, 400, "Password reset link is invalid or expired", "INVALID_RESET_TOKEN");

  const passwordHash = hashPassword(password);
  db.exec("BEGIN");
  try {
    db.prepare("UPDATE users SET password_hash=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").run(passwordHash, reset.user_id);
    db.prepare("UPDATE password_reset_tokens SET used_at=CURRENT_TIMESTAMP WHERE id=? AND used_at IS NULL").run(reset.id);
    db.prepare("UPDATE refresh_tokens SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=? AND revoked_at IS NULL").run(reset.user_id);
    audit(reset.user_id, "auth.password_reset", "user", reset.user_id);
    db.exec("COMMIT");
  } catch (resetError) {
    db.exec("ROLLBACK");
    throw resetError;
  }
  clearAuthCookies(res);
  success(res, { passwordReset: true });
});

app.post("/api/auth/refresh", (req, res) => {
  const refreshToken = String(req.body.refreshToken || readCookie(req, "opream_refresh") || "");
  if (!refreshToken) return error(res, 400, "refreshToken is required", "VALIDATION_ERROR");

  try {
    const payload = jwt.verify(refreshToken, jwtSecret);
    if (payload.type !== "refresh") throw new Error("Invalid refresh token");
    const hash = crypto.createHash("sha256").update(refreshToken).digest("hex");
    const stored = db.prepare(`
      SELECT rt.*, u.email, u.role, u.is_active
      FROM refresh_tokens rt
      JOIN users u ON u.id = rt.user_id
      WHERE rt.token_hash = ?
    `).get(hash);
    if (!stored || stored.revoked_at || !stored.is_active) throw new Error("Refresh token revoked");
    db.prepare("UPDATE refresh_tokens SET revoked_at=CURRENT_TIMESTAMP WHERE token_hash=?").run(hash);
    const user = { id: stored.user_id, email: stored.email, role: stored.role };
    const rememberMe = Boolean(stored.remember_me);
    const tokens = issueTokens(user, rememberMe);
    setAuthCookies(res, tokens, rememberMe);
    if (req.get("X-Client-Type") === "browser") {
      return success(res, { refreshed: true });
    }
    success(res, tokens);
  } catch (refreshError) {
    console.warn("REFRESH_REJECTED:", refreshError.message);
    error(res, 401, "Invalid or expired refresh token", "UNAUTHORIZED");
  }
});

app.post("/api/auth/logout", authenticate, (req, res) => {
  const refreshToken = String(req.body.refreshToken || readCookie(req, "opream_refresh") || "");
  if (refreshToken) {
    const hash = crypto.createHash("sha256").update(refreshToken).digest("hex");
    db.prepare("UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = ?").run(hash);
  } else {
    db.prepare("UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = ? AND revoked_at IS NULL").run(req.user.sub);
  }
  clearAuthCookies(res);
  success(res, { loggedOut: true });
});

app.get("/api/auth/me", authenticate, (req, res) => {
  const user = db.prepare("SELECT id, email, role, profile_json, is_active FROM users WHERE id = ?").get(req.user.sub);
  if (!user || !user.is_active) return error(res, 401, "Account unavailable", "UNAUTHORIZED");
  success(res, {
    id: user.id,
    email: user.email,
    role: user.role,
    permissions: userPermissions(user.role),
    ...(user.profile_json ? JSON.parse(user.profile_json) : {}),
  });
});

app.get("/api/roles", authenticate, requirePermission("college.permissions.manage"), (req, res) => {
  success(res, db.prepare("SELECT role_key AS key, name FROM roles ORDER BY id").all());
});

app.get("/api/permissions", authenticate, requirePermission("college.permissions.manage"), (req, res) => {
  success(res, db.prepare("SELECT permission_key AS key, module, name, description FROM permissions ORDER BY module, name").all());
});

app.get("/api/roles/:roleKey/permissions", authenticate, requirePermission("college.permissions.manage"), (req, res) => {
  const roleKey = normalizeRole(req.params.roleKey);
  const role = db.prepare("SELECT role_key, name FROM roles WHERE role_key=?").get(roleKey);
  if (!role) return error(res, 404, "Role not found", "NOT_FOUND");
  const permissions = db.prepare(`
    SELECT p.permission_key AS key
    FROM role_permissions rp
    JOIN roles r ON r.id=rp.role_id
    JOIN permissions p ON p.id=rp.permission_id
    WHERE r.role_key=? ORDER BY p.permission_key
  `).all(roleKey).map((row) => row.key);
  success(res, { role, permissions });
});

app.get("/api/roles/:roleKey/default-permissions", authenticate, requirePermission("college.permissions.manage"), (req, res) => {
  const roleKey = normalizeRole(req.params.roleKey);
  if (!ROLE_DEFAULTS[roleKey]) return error(res, 404, "Role not found", "NOT_FOUND");
  success(res, { role: roleKey, permissions: ROLE_DEFAULTS[roleKey] });
});

app.put("/api/roles/permissions/bulk", authenticate, requirePermission("college.permissions.manage"), (req, res) => {
  const requestedRoles = req.body?.roles;
  if (!requestedRoles || typeof requestedRoles !== "object" || Array.isArray(requestedRoles)) {
    return error(res, 400, "roles must be an object of role keys and permission arrays", "VALIDATION_ERROR");
  }

  const roleKeys = Object.keys(requestedRoles);
  if (!roleKeys.length) return error(res, 400, "At least one role is required", "VALIDATION_ERROR");
  const ownRole = normalizeRole(req.user.role);
  const knownPermissions = new Set(db.prepare("SELECT permission_key FROM permissions").all().map((row) => row.permission_key));
  const changes = [];

  for (const suppliedRoleKey of roleKeys) {
    const roleKey = normalizeRole(suppliedRoleKey);
    if (roleKey !== suppliedRoleKey) {
      return error(res, 400, "Role keys must use their canonical form", "INVALID_ROLE");
    }
    if (roleKey === ownRole) {
      return error(res, 400, "Administrators cannot modify their own role permissions", "SELF_PERMISSION_CHANGE");
    }
    const role = db.prepare("SELECT id, role_key FROM roles WHERE role_key=?").get(roleKey);
    if (!role) return error(res, 404, `Role not found: ${roleKey}`, "NOT_FOUND");
    if (!Array.isArray(requestedRoles[suppliedRoleKey])) {
      return error(res, 400, `Permissions for ${roleKey} must be an array`, "VALIDATION_ERROR");
    }

    const permissions = [...new Set(requestedRoles[suppliedRoleKey].map((item) => String(item)))];
    if (permissions.includes("college.permissions.manage")) {
      return error(res, 400, "Permission management cannot be delegated", "PROTECTED_PERMISSION");
    }
    if (permissions.some((permission) => !knownPermissions.has(permission))) {
      return error(res, 400, `Unknown permission identifier for ${roleKey}`, "INVALID_PERMISSION");
    }
    changes.push({ role, permissions, previous: userPermissions(roleKey) });
  }

  const add = db.prepare(`
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT ?, id FROM permissions WHERE permission_key=?
  `);
  const remove = db.prepare(`
    DELETE FROM role_permissions
    WHERE role_id=? AND permission_id=(SELECT id FROM permissions WHERE permission_key=?)
  `);
  db.exec("BEGIN");
  try {
    for (const change of changes) {
      for (const permission of change.previous) {
        if (!change.permissions.includes(permission)) remove.run(change.role.id, permission);
      }
      for (const permission of change.permissions) {
        if (!change.previous.includes(permission)) add.run(change.role.id, permission);
      }
      if (JSON.stringify([...change.previous].sort()) !== JSON.stringify([...change.permissions].sort())) {
        audit(req.user.sub, "rbac.role_permissions.update", "role", change.role.id, {
          role: change.role.role_key,
          previous: change.previous,
          next: change.permissions,
        });
      }
    }
    db.exec("COMMIT");
  } catch (saveError) {
    db.exec("ROLLBACK");
    throw saveError;
  }

  const updated = Object.fromEntries(changes.map(({ role }) => [role.role_key, userPermissions(role.role_key)]));
  success(res, { roles: updated });
});

app.put("/api/roles/:roleKey/permissions", authenticate, requirePermission("college.permissions.manage"), (req, res) => {
  const roleKey = normalizeRole(req.params.roleKey);
  if (roleKey === normalizeRole(req.user.role)) {
    return error(res, 400, "Administrators cannot modify their own role permissions", "SELF_PERMISSION_CHANGE");
  }
  const role = db.prepare("SELECT id, role_key FROM roles WHERE role_key=?").get(roleKey);
  if (!role) return error(res, 404, "Role not found", "NOT_FOUND");
  if (!Array.isArray(req.body.permissions)) {
    return error(res, 400, "permissions must be an array", "VALIDATION_ERROR");
  }

  const requested = [...new Set(req.body.permissions.map((item) => String(item)))];
  const known = new Set(db.prepare("SELECT permission_key FROM permissions").all().map((row) => row.permission_key));
  const invalid = requested.filter((permission) => !known.has(permission));
  if (invalid.length) return error(res, 400, "Unknown permission identifier", "INVALID_PERMISSION");
  if (requested.includes("college.permissions.manage")) {
    return error(res, 400, "Permission management cannot be delegated", "PROTECTED_PERMISSION");
  }

  const before = userPermissions(roleKey);
  const add = db.prepare(`
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT ?, id FROM permissions WHERE permission_key=?
  `);
  const remove = db.prepare(`
    DELETE FROM role_permissions
    WHERE role_id=? AND permission_id=(SELECT id FROM permissions WHERE permission_key=?)
  `);
  db.exec("BEGIN");
  try {
    for (const permission of before) {
      if (!requested.includes(permission)) remove.run(role.id, permission);
    }
    for (const permission of requested) {
      if (!before.includes(permission)) add.run(role.id, permission);
    }
    audit(req.user.sub, "rbac.role_permissions.update", "role", role.id, {
      role: roleKey,
      previous: before,
      next: requested,
    });
    db.exec("COMMIT");
  } catch (saveError) {
    db.exec("ROLLBACK");
    throw saveError;
  }
  success(res, { role: roleKey, permissions: userPermissions(roleKey) });
});

app.get("/api/seasons", authenticate, (req, res) => {
  const status = String(req.query.status || "");
  const rows = status
    ? db.prepare("SELECT * FROM seasons WHERE status = ? ORDER BY id DESC").all(status)
    : db.prepare("SELECT * FROM seasons ORDER BY id DESC").all();
  success(res, rows);
});

app.post("/api/seasons", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.seasons.manage"), (req, res) => {
  const name = String(req.body.name || "").trim();
  if (!name) return error(res, 400, "Season name is required", "VALIDATION_ERROR");
  const result = db.prepare(`
    INSERT INTO seasons (name, status, start_date, end_date)
    VALUES (?, ?, ?, ?)
  `).run(name, req.body.status || "draft", req.body.startDate || null, req.body.endDate || null);
  audit(req.user.sub, "season.create", "season", Number(result.lastInsertRowid), req.body);
  success(res, db.prepare("SELECT * FROM seasons WHERE id = ?").get(result.lastInsertRowid), 201);
});

app.get("/api/seasons/:id", authenticate, (req, res) => {
  const row = db.prepare("SELECT * FROM seasons WHERE id = ?").get(req.params.id);
  return row ? success(res, row) : error(res, 404, "Season not found", "NOT_FOUND");
});

app.patch("/api/seasons/:id", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.seasons.manage"), (req, res) => {
  const existing = db.prepare("SELECT * FROM seasons WHERE id = ?").get(req.params.id);
  if (!existing) return error(res, 404, "Season not found", "NOT_FOUND");
  db.prepare(`
    UPDATE seasons SET name=?, status=?, start_date=?, end_date=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
  `).run(req.body.name ?? existing.name, req.body.status ?? existing.status, req.body.startDate ?? existing.start_date, req.body.endDate ?? existing.end_date, req.params.id);
  audit(req.user.sub, "season.update", "season", Number(req.params.id), req.body);
  success(res, db.prepare("SELECT * FROM seasons WHERE id = ?").get(req.params.id));
});

app.post("/api/seasons/:id/publish", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.seasons.manage"), (req, res) => {
  const season = db.prepare("SELECT * FROM seasons WHERE id=?").get(req.params.id);
  if (!season) return error(res, 404, "Season not found", "NOT_FOUND");
  db.prepare("UPDATE seasons SET status='published', updated_at=CURRENT_TIMESTAMP WHERE id=?").run(req.params.id);
  audit(req.user.sub, "season.publish", "season", Number(req.params.id), {});
  success(res, db.prepare("SELECT * FROM seasons WHERE id=?").get(req.params.id));
});

app.get("/api/students", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.students.manage"), (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  const limit = Math.min(Math.max(Number(req.query.limit || 50), 1), 200);
  const offset = Math.max(Number(req.query.offset || 0), 0);
  const rows = q
    ? db.prepare(`
        SELECT * FROM students
        WHERE lower(coalesce(name_ar,'')) LIKE ? OR lower(coalesce(name_en,'')) LIKE ?
          OR lower(coalesce(university_id,'')) LIKE ? OR lower(coalesce(email,'')) LIKE ?
        ORDER BY id DESC LIMIT ? OFFSET ?
      `).all(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, limit, offset)
    : db.prepare("SELECT * FROM students ORDER BY id DESC LIMIT ? OFFSET ?").all(limit, offset);
  success(res, rows);
});

app.post("/api/students", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.students.manage"), (req, res) => {
  const nationalId = String(req.body.nationalId || "").trim();
  const universityId = String(req.body.universityId || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!nationalId || !universityId || !email) return error(res, 400, "National ID, University ID, and email are required", "VALIDATION_ERROR");
  if (!/^\d{14}$/.test(nationalId)) return error(res, 400, "National ID must contain 14 digits", "VALIDATION_ERROR");
  const duplicate = db.prepare("SELECT id FROM students WHERE national_id=? OR university_id=? OR email=?").get(nationalId, universityId, email);
  if (duplicate) return error(res, 409, "Student identity already exists", "DUPLICATE_STUDENT");
  const result = db.prepare(`
    INSERT INTO students (name_ar, name_en, national_id, university_id, email, mobile, department, level, gpa, eligibility, placement, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'In review', 'Not placed', 'pending')
  `).run(req.body.nameAr || null, req.body.nameEn || null, nationalId, universityId, email, req.body.mobile || null, req.body.department || null, req.body.level || null, req.body.gpa || null);
  audit(req.user.sub, "student.create", "student", Number(result.lastInsertRowid), { universityId, email });
  success(res, db.prepare("SELECT * FROM students WHERE id=?").get(result.lastInsertRowid), 201);
});

app.get("/api/students/:id", authenticate, (req, res) => {
  const row = db.prepare("SELECT * FROM students WHERE id=?").get(req.params.id);
  if (!row) return error(res, 404, "Student not found", "NOT_FOUND");
  if (normalizeRole(req.user.role) === "college_admin") {
    if (!hasPermission(req.user, "college.students.manage")) {
      return error(res, 403, "Permission required", "PERMISSION_DENIED");
    }
  } else {
    const owner = normalizeRole(req.user.role) === "student"
      && db.prepare("SELECT id FROM students WHERE id=? AND user_id=?").get(req.params.id, req.user.sub);
    if (!owner) return error(res, 403, "Insufficient permissions", "FORBIDDEN");
  }
  return success(res, row);
});

app.patch("/api/students/:id", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.students.manage"), (req, res) => {
  const existing = db.prepare("SELECT * FROM students WHERE id=?").get(req.params.id);
  if (!existing) return error(res, 404, "Student not found", "NOT_FOUND");
  db.prepare(`
    UPDATE students SET name_ar=?, name_en=?, mobile=?, department=?, level=?, gpa=?, eligibility=?, placement=?, status=?, updated_at=CURRENT_TIMESTAMP
    WHERE id=?
  `).run(req.body.nameAr ?? existing.name_ar, req.body.nameEn ?? existing.name_en, req.body.mobile ?? existing.mobile, req.body.department ?? existing.department, req.body.level ?? existing.level, req.body.gpa ?? existing.gpa, req.body.eligibility ?? existing.eligibility, req.body.placement ?? existing.placement, req.body.status ?? existing.status, req.params.id);
  audit(req.user.sub, "student.update", "student", Number(req.params.id), req.body);
  success(res, db.prepare("SELECT * FROM students WHERE id=?").get(req.params.id));
});

app.post("/api/students/:id/eligibility", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.students.manage"), (req, res) => {
  const reason = String(req.body.reason || "").trim();
  const eligibility = String(req.body.eligibility || "").trim();
  if (reason.length < 10 || !eligibility) return error(res, 400, "Eligibility and a reason of at least 10 characters are required", "VALIDATION_ERROR");
  const student = db.prepare("SELECT * FROM students WHERE id=?").get(req.params.id);
  if (!student) return error(res, 404, "Student not found", "NOT_FOUND");
  db.prepare("UPDATE students SET eligibility=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").run(eligibility, req.params.id);
  db.prepare("INSERT INTO eligibility_history (student_id, eligibility, reason, changed_by) VALUES (?, ?, ?, ?)").run(req.params.id, eligibility, reason, req.user.sub);
  audit(req.user.sub, "student.eligibility.change", "student", Number(req.params.id), { eligibility, reason });
  success(res, db.prepare("SELECT * FROM students WHERE id=?").get(req.params.id));
});

app.post("/api/students/:id/archive", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.students.manage"), (req, res) => {
  const status = req.body.status === "active" ? "active" : "archived";
  db.prepare("UPDATE students SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").run(status, req.params.id);
  audit(req.user.sub, "student.archive", "student", Number(req.params.id), { status });
  success(res, db.prepare("SELECT * FROM students WHERE id=?").get(req.params.id));
});

app.post("/api/students/import", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.students.import"), (req, res) => {
  const rows = Array.isArray(req.body.rows) ? req.body.rows : [];
  const mode = String(req.body.mode || "create");
  if (!rows.length) return error(res, 400, "Import rows are required", "VALIDATION_ERROR");
  if (rows.length > 2000) return error(res, 400, "Maximum 2000 import rows", "VALIDATION_ERROR");
  if (!["create", "upsert"].includes(mode)) return error(res, 400, "Import mode must be create or upsert", "VALIDATION_ERROR");
  let imported = 0;
  let updated = 0;
  const skipped = [];
  db.exec("BEGIN");
  try {
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      if (!row || typeof row !== "object" || Array.isArray(row)) {
        skipped.push({ row: index + 1, reason: "Invalid row format" });
        continue;
      }
      const nameAr = String(row.nameAr || "").trim();
      const nameEn = String(row.nameEn || "").trim();
      const nationalId = String(row.nationalId || "").trim();
      const universityId = String(row.universityId || "").trim();
      const email = String(row.email || "").trim().toLowerCase();
      const mobile = String(row.mobile || "").trim();
      const department = String(row.department || "").trim();
      const level = Number(row.level);
      const gpa = row.gpa === "" || row.gpa === null || row.gpa === undefined ? null : Number(row.gpa);
      if (!nameAr || nameAr.length > 100 || !nameEn || nameEn.length > 100
        || !/^\d{14}$/.test(nationalId) || !/^[A-Za-z0-9]{4,20}$/.test(universityId)
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254
        || !/^01\d{9}$/.test(mobile) || !department || department.length > 120
        || !Number.isInteger(level) || level < 1 || level > 4
        || (gpa !== null && (!Number.isFinite(gpa) || gpa < 0 || gpa > 4))) {
        skipped.push({ row: index + 1, reason: "Invalid student fields" });
        continue;
      }
      const existing = db.prepare("SELECT id FROM students WHERE university_id=?").get(universityId);
      if (existing && mode === "create") {
        skipped.push({ row: index + 1, reason: "University ID already exists" });
        continue;
      }
      const conflict = db.prepare(`
        SELECT id FROM students
        WHERE (national_id=? OR lower(email)=?) AND id != ?
      `).get(nationalId, email, existing?.id || 0);
      if (conflict) {
        skipped.push({ row: index + 1, reason: "National ID or email already belongs to another student" });
        continue;
      }
      if (existing) {
        db.prepare(`
          UPDATE students SET name_ar=?, name_en=?, national_id=?, email=?, mobile=?, department=?, level=?, gpa=?, updated_at=CURRENT_TIMESTAMP
          WHERE id=?
        `).run(nameAr, nameEn, nationalId, email, mobile, department, level, gpa, existing.id);
        updated += 1;
      } else {
        db.prepare(`
          INSERT INTO students (name_ar, name_en, national_id, university_id, email, mobile, department, level, gpa)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(nameAr, nameEn, nationalId, universityId, email, mobile, department, level, gpa);
        imported += 1;
      }
    }
    db.exec("COMMIT");
  } catch (requestError) {
    db.exec("ROLLBACK");
    throw requestError;
  }
  audit(req.user.sub, "student.import", "student", null, { imported, updated, skipped: skipped.length });
  success(res, { imported, updated, skipped });
});

app.get("/api/companies", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.companies.manage"), (req, res) => success(res, db.prepare(`
  SELECT c.*, (
    SELECT COUNT(*) FROM placements p
    JOIN opportunities o ON o.id=p.opportunity_id
    WHERE o.company_id=c.id AND p.status='Active'
  ) AS active_placements
  FROM companies c ORDER BY c.id DESC
`).all()));
app.post("/api/companies", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.companies.manage"), (req, res) => {
  const name = String(req.body.name || "").trim();
  const sector = String(req.body.sector || "").trim();
  const capacity = Number(req.body.capacity ?? 0);
  if (!name || name.length > 200 || sector.length > 120 || !Number.isInteger(capacity) || capacity < 0 || capacity > 10000) {
    return error(res, 400, "Company name, sector, or capacity is invalid", "VALIDATION_ERROR");
  }
  const result = db.prepare(`
    INSERT INTO companies (name, sector, capacity, status, contract_status)
    VALUES (?, ?, ?, 'draft', 'Draft')
  `).run(name, sector || null, capacity);
  audit(req.user.sub, "company.create", "company", Number(result.lastInsertRowid), { name, sector, capacity });
  success(res, db.prepare("SELECT * FROM companies WHERE id=?").get(result.lastInsertRowid), 201);
});

app.patch("/api/companies/:id/status", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.companies.manage"), (req, res) => {
  const companyId = Number(req.params.id);
  const nextStatus = String(req.body.status || "").toLowerCase();
  const reason = String(req.body.reason || "").trim();
  const company = db.prepare("SELECT * FROM companies WHERE id=?").get(companyId);
  if (!company) return error(res, 404, "Company not found", "NOT_FOUND");
  const transitions = {
    draft: ["under_review"],
    under_review: ["active"],
    active: ["suspended", "terminated"],
    suspended: ["active"],
    terminated: [],
  };
  if (!transitions[company.status]?.includes(nextStatus)) {
    return error(res, 409, "Company status transition is not allowed", "INVALID_STATUS_TRANSITION");
  }
  if (["suspended", "terminated"].includes(nextStatus) && reason.length < 20) {
    return error(res, 400, "A reason of at least 20 characters is required", "VALIDATION_ERROR");
  }
  db.prepare("UPDATE companies SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").run(nextStatus, companyId);
  audit(req.user.sub, "company.status.change", "company", companyId, {
    previousStatus: company.status,
    status: nextStatus,
    reason: reason || null,
  });
  success(res, db.prepare("SELECT * FROM companies WHERE id=?").get(companyId));
});

app.put("/api/companies/:id/account", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.companies.manage"), (req, res) => {
  const companyId = Number(req.params.id);
  const userId = req.body.userId === null ? null : Number(req.body.userId);
  const company = db.prepare("SELECT id FROM companies WHERE id=?").get(companyId);
  if (!company) return error(res, 404, "Company not found", "NOT_FOUND");
  if (userId !== null && (!Number.isSafeInteger(userId) || userId < 1)) {
    return error(res, 400, "A valid company user ID is required", "VALIDATION_ERROR");
  }
  if (userId !== null) {
    const account = db.prepare("SELECT id, role FROM users WHERE id=? AND is_active=1").get(userId);
    if (!account || normalizeRole(account.role) !== "company") {
      return error(res, 400, "The selected active account must have the Company role", "INVALID_COMPANY_ACCOUNT");
    }
    const existing = db.prepare("SELECT company_id FROM company_accounts WHERE user_id=?").get(userId);
    if (existing && existing.company_id !== companyId) {
      return error(res, 409, "This account is already linked to another company", "COMPANY_ACCOUNT_IN_USE");
    }
  }
  const previous = db.prepare("SELECT user_id FROM company_accounts WHERE company_id=?").get(companyId)?.user_id ?? null;
  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM company_accounts WHERE company_id=?").run(companyId);
    if (userId !== null) {
      db.prepare("INSERT INTO company_accounts (company_id, user_id) VALUES (?, ?)").run(companyId, userId);
    }
    audit(req.user.sub, "company.account.link", "company", companyId, { previousUserId: previous, userId });
    db.exec("COMMIT");
  } catch (saveError) {
    db.exec("ROLLBACK");
    throw saveError;
  }
  success(res, { companyId, userId });
});

app.get("/api/mentors", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.mentors.manage"), (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  const mentors = q
    ? db.prepare(`
        SELECT id, email, is_active, profile_json, created_at
        FROM users WHERE role='mentor' AND (lower(email) LIKE ? OR lower(profile_json) LIKE ?)
        ORDER BY id DESC
      `).all(`%${q}%`, `%${q}%`)
    : db.prepare("SELECT id, email, is_active, profile_json, created_at FROM users WHERE role='mentor' ORDER BY id DESC").all();
  success(res, mentors.map((mentor) => ({
    id: mentor.id,
    email: mentor.email,
    status: mentor.is_active ? "active" : "inactive",
    ...(mentor.profile_json ? JSON.parse(mentor.profile_json) : {}),
  })));
});

app.patch("/api/mentors/:id/status", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.mentors.manage"), (req, res) => {
  const active = req.body.status === "active";
  const result = db.prepare("UPDATE users SET is_active=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND role='mentor'").run(active ? 1 : 0, req.params.id);
  if (!result.changes) return error(res, 404, "Mentor not found", "NOT_FOUND");
  audit(req.user.sub, "mentor.status.update", "user", Number(req.params.id), { status: active ? "active" : "inactive" });
  const mentor = db.prepare("SELECT id, email, is_active, profile_json FROM users WHERE id=?").get(req.params.id);
  success(res, { id: mentor.id, email: mentor.email, status: mentor.is_active ? "active" : "inactive", ...(mentor.profile_json ? JSON.parse(mentor.profile_json) : {}) });
});

app.get("/api/opportunities", authenticate, requireAnyPermission("student.internships.view", "company.opportunities.manage", "college.opportunities.approve"), (req, res) => {
  const role = normalizeRole(req.user.role);
  if (role === "student") {
    return success(res, db.prepare("SELECT * FROM opportunities WHERE status='published' ORDER BY id DESC").all());
  }
  if (role === "company") {
    const companyId = companyIdForUser(req.user.sub);
    if (companyId === null) return error(res, 403, "Company account is not linked", "COMPANY_NOT_LINKED");
    return success(res, db.prepare("SELECT * FROM opportunities WHERE company_id=? ORDER BY id DESC").all(companyId));
  }
  if (role === "college_admin" && hasPermission(req.user, "college.opportunities.approve")) {
    return success(res, db.prepare("SELECT * FROM opportunities ORDER BY id DESC").all());
  }
  return error(res, 403, "Insufficient permissions", "FORBIDDEN");
});
app.post("/api/opportunities", authenticate, authorize("admin", "super_admin", "college_admin", "company_admin"), requireAnyPermission("company.opportunities.manage", "college.opportunities.approve"), (req, res) => {
  const title = String(req.body.title || "").trim();
  if (!title) return error(res, 400, "Opportunity title is required", "VALIDATION_ERROR");
  const role = normalizeRole(req.user.role);
  const companyId = role === "company" ? companyIdForUser(req.user.sub) : Number(req.body.companyId) || null;
  if (role === "company" && companyId === null) return error(res, 403, "Company account is not linked", "COMPANY_NOT_LINKED");
  if (role === "college_admin" && !hasPermission(req.user, "college.opportunities.approve")) {
    return error(res, 403, "Permission required", "PERMISSION_DENIED");
  }
  if (companyId !== null && !db.prepare("SELECT id FROM companies WHERE id=?").get(companyId)) {
    return error(res, 400, "Company not found", "INVALID_COMPANY");
  }
  const status = role === "company" ? "draft" : String(req.body.status || "draft");
  const result = db.prepare(`
    INSERT INTO opportunities (company_id, title, description, track, location, seats, status, deadline, start_date, end_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(companyId, title, req.body.description || null, req.body.track || null, req.body.location || null, req.body.seats || 0, status, req.body.deadline || null, req.body.startDate || null, req.body.endDate || null);
  audit(req.user.sub, "opportunity.create", "opportunity", Number(result.lastInsertRowid), req.body);
  success(res, db.prepare("SELECT * FROM opportunities WHERE id=?").get(result.lastInsertRowid), 201);
});

app.get("/api/opportunities/:id", authenticate, requireAnyPermission("student.internships.view", "company.opportunities.manage", "college.opportunities.approve"), (req, res) => {
  const row = db.prepare("SELECT * FROM opportunities WHERE id=?").get(req.params.id);
  if (!row) return error(res, 404, "Opportunity not found", "NOT_FOUND");
  const role = normalizeRole(req.user.role);
  if (role === "student" && row.status !== "published") return error(res, 404, "Opportunity not found", "NOT_FOUND");
  if (role === "company" && (companyIdForUser(req.user.sub) === null || row.company_id !== companyIdForUser(req.user.sub))) {
    return error(res, 404, "Opportunity not found", "NOT_FOUND");
  }
  if (role === "college_admin" && !hasPermission(req.user, "college.opportunities.approve")) {
    return error(res, 403, "Permission required", "PERMISSION_DENIED");
  }
  if (!["student", "company", "college_admin"].includes(role)) return error(res, 403, "Insufficient permissions", "FORBIDDEN");
  return success(res, row);
});

app.patch("/api/opportunities/:id", authenticate, authorize("admin", "super_admin", "college_admin", "company_admin"), requireAnyPermission("company.opportunities.manage", "college.opportunities.approve"), (req, res) => {
  const existing = db.prepare("SELECT * FROM opportunities WHERE id=?").get(req.params.id);
  if (!existing) return error(res, 404, "Opportunity not found", "NOT_FOUND");
  const role = normalizeRole(req.user.role);
  if (role === "company" && (companyIdForUser(req.user.sub) === null || existing.company_id !== companyIdForUser(req.user.sub))) {
    return error(res, 403, "You cannot manage another company's opportunity", "FORBIDDEN");
  }
  if (role === "college_admin" && !hasPermission(req.user, "college.opportunities.approve")) {
    return error(res, 403, "Permission required", "PERMISSION_DENIED");
  }
  if (role === "company" && req.body.status && !["draft", "pending_approval"].includes(req.body.status)) {
    return error(res, 403, "Company users cannot publish or approve opportunities", "FORBIDDEN");
  }
  db.prepare(`
    UPDATE opportunities SET title=?, description=?, track=?, location=?, seats=?, status=?, deadline=?, start_date=?, end_date=?, updated_at=CURRENT_TIMESTAMP
    WHERE id=?
  `).run(req.body.title ?? existing.title, req.body.description ?? existing.description, req.body.track ?? existing.track, req.body.location ?? existing.location, req.body.seats ?? existing.seats, req.body.status ?? existing.status, req.body.deadline ?? existing.deadline, req.body.startDate ?? existing.start_date, req.body.endDate ?? existing.end_date, req.params.id);
  audit(req.user.sub, "opportunity.update", "opportunity", Number(req.params.id), req.body);
  success(res, db.prepare("SELECT * FROM opportunities WHERE id=?").get(req.params.id));
});

app.post("/api/opportunities/:id/submit", authenticate, authorize("company_admin"), requirePermission("company.opportunities.manage"), (req, res) => {
  const opportunity = db.prepare("SELECT * FROM opportunities WHERE id=?").get(req.params.id);
  if (!opportunity) return error(res, 404, "Opportunity not found", "NOT_FOUND");
  const companyId = companyIdForUser(req.user.sub);
  if (companyId === null || opportunity.company_id !== companyId) {
    return error(res, 404, "Opportunity not found", "NOT_FOUND");
  }
  db.prepare("UPDATE opportunities SET status='pending_approval', updated_at=CURRENT_TIMESTAMP WHERE id=?").run(req.params.id);
  audit(req.user.sub, "opportunity.submit", "opportunity", Number(req.params.id), {});
  return success(res, db.prepare("SELECT * FROM opportunities WHERE id=?").get(req.params.id));
});

app.post("/api/opportunities/:id/publish", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.opportunities.approve"), (req, res) => {
  const opportunity = db.prepare("SELECT * FROM opportunities WHERE id=?").get(req.params.id);
  if (!opportunity) return error(res, 404, "Opportunity not found", "NOT_FOUND");
  const role = normalizeRole(req.user.role);
  if (role !== "college_admin" || !hasPermission(req.user, "college.opportunities.approve")) {
    return error(res, 403, "Permission required", "PERMISSION_DENIED");
  }
  db.prepare("UPDATE opportunities SET status='published', updated_at=CURRENT_TIMESTAMP WHERE id=?").run(req.params.id);
  audit(req.user.sub, "opportunity.publish", "opportunity", Number(req.params.id), {});
  success(res, db.prepare("SELECT * FROM opportunities WHERE id=?").get(req.params.id));
});

app.get("/api/applications", authenticate, requireAnyPermission("student.applications.view", "company.applicants.view", "college.applications.view"), (req, res) => {
  const role = normalizeRole(req.user.role);
  if (role === "student") {
    const rows = db.prepare(`
        SELECT a.*, s.university_id, o.title AS opportunity_title
        FROM applications a
        JOIN students s ON s.id=a.student_id
        JOIN opportunities o ON o.id=a.opportunity_id
        JOIN users u ON u.id=s.user_id
        WHERE u.id=? ORDER BY a.id DESC
      `).all(req.user.sub);
    return success(res, rows);
  }
  if (role === "company") {
    const companyId = companyIdForUser(req.user.sub);
    if (companyId === null) return error(res, 403, "Company account is not linked", "COMPANY_NOT_LINKED");
    const rows = db.prepare(`
        SELECT a.*, s.university_id, o.title AS opportunity_title
        FROM applications a
        JOIN students s ON s.id=a.student_id
        JOIN opportunities o ON o.id=a.opportunity_id
        WHERE o.company_id=? ORDER BY a.id DESC
      `).all(companyId);
    return success(res, rows);
  }
  if (role === "college_admin" && hasPermission(req.user, "college.applications.view")) {
    const rows = db.prepare(`
        SELECT a.*, s.university_id, o.title AS opportunity_title
        FROM applications a
        JOIN students s ON s.id=a.student_id
        JOIN opportunities o ON o.id=a.opportunity_id
        ORDER BY a.id DESC
      `).all();
    return success(res, rows);
  }
  return error(res, 403, "Insufficient permissions", "FORBIDDEN");
});

app.post("/api/applications", authenticate, authorize("student"), requirePermission("student.applications.view"), (req, res) => {
  const student = db.prepare("SELECT s.* FROM students s JOIN users u ON u.id=s.user_id WHERE u.id=?").get(req.user.sub);
  if (!student) return error(res, 400, "Student profile is required", "VALIDATION_ERROR");
  const opportunityId = Number(req.body.opportunityId);
  if (!opportunityId) return error(res, 400, "Opportunity ID is required", "VALIDATION_ERROR");
  const opportunity = db.prepare("SELECT * FROM opportunities WHERE id=?").get(opportunityId);
  if (!opportunity) return error(res, 404, "Opportunity not found", "NOT_FOUND");
  if (opportunity.status !== "published") return error(res, 409, "Applications are not open for this opportunity", "OPPORTUNITY_CLOSED");
  try {
    const result = db.prepare("INSERT INTO applications (student_id, opportunity_id, status, cv, statement) VALUES (?, ?, 'Submitted', ?, ?)").run(student.id, opportunityId, req.body.cv || null, req.body.statement || null);
    audit(req.user.sub, "application.submit", "application", Number(result.lastInsertRowid), { opportunityId });
    success(res, db.prepare("SELECT * FROM applications WHERE id=?").get(result.lastInsertRowid), 201);
  } catch {
    error(res, 409, "The student has already applied to this opportunity", "DUPLICATE_APPLICATION");
  }
});

app.get("/api/placements", authenticate, requireAnyPermission("college.placements.approve", "student.training.view", "mentor.dashboard.view", "company.dashboard.view"), (req, res) => {
  const role = normalizeRole(req.user.role);
  if (role === "student") {
    const rows = db.prepare(`
      SELECT p.*, s.name_en AS student_name, o.title AS opportunity_title
      FROM placements p
      JOIN students s ON s.id=p.student_id
      JOIN opportunities o ON o.id=p.opportunity_id
      JOIN users u ON u.id=s.user_id
      WHERE u.id=? ORDER BY p.id DESC
    `).all(req.user.sub);
    return success(res, rows);
  }
  if (role === "company") {
    const companyId = companyIdForUser(req.user.sub);
    if (companyId === null) return error(res, 403, "Company account is not linked", "COMPANY_NOT_LINKED");
    return success(res, db.prepare(`
      SELECT p.*, s.name_en AS student_name, o.title AS opportunity_title
      FROM placements p
      JOIN students s ON s.id=p.student_id
      JOIN opportunities o ON o.id=p.opportunity_id
      WHERE o.company_id=? ORDER BY p.id DESC
    `).all(companyId));
  }
  if (role === "mentor") {
    return success(res, db.prepare(`
      SELECT p.*, s.name_en AS student_name, o.title AS opportunity_title
      FROM placements p
      JOIN students s ON s.id=p.student_id
      JOIN opportunities o ON o.id=p.opportunity_id
      JOIN placement_mentors pm ON pm.placement_id=p.id
      WHERE pm.mentor_user_id=? ORDER BY p.id DESC
    `).all(req.user.sub));
  }
  if (role !== "college_admin" || !hasPermission(req.user, "college.placements.approve")) {
    return error(res, 403, "Insufficient permissions", "FORBIDDEN");
  }
  success(res, db.prepare(`
    SELECT p.*, s.name_en AS student_name, o.title AS opportunity_title
    FROM placements p
    JOIN students s ON s.id=p.student_id
    JOIN opportunities o ON o.id=p.opportunity_id
    ORDER BY p.id DESC
  `).all());
});

app.post("/api/placements", authenticate, authorize("admin", "super_admin", "college_admin", "company_admin"), requirePermission("college.placements.approve"), (req, res) => {
  const studentId = Number(req.body.studentId);
  const opportunityId = Number(req.body.opportunityId);
  if (!studentId || !opportunityId) return error(res, 400, "Student and opportunity IDs are required", "VALIDATION_ERROR");
  const result = db.prepare(`
    INSERT INTO placements (student_id, opportunity_id, status, start_date, end_date)
    VALUES (?, ?, 'Pending College Approval', ?, ?)
  `).run(studentId, opportunityId, req.body.startDate || null, req.body.endDate || null);
  audit(req.user.sub, "placement.create", "placement", Number(result.lastInsertRowid), req.body);
  success(res, db.prepare("SELECT * FROM placements WHERE id=?").get(result.lastInsertRowid), 201);
});

app.post("/api/placements/:id/approve", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.placements.approve"), (req, res) => {
  const placement = db.prepare("SELECT * FROM placements WHERE id=?").get(req.params.id);
  if (!placement) return error(res, 404, "Placement not found", "NOT_FOUND");
  db.prepare("UPDATE placements SET status='Active', updated_at=CURRENT_TIMESTAMP WHERE id=?").run(req.params.id);
  db.prepare("UPDATE students SET placement='Placed', updated_at=CURRENT_TIMESTAMP WHERE id=?").run(placement.student_id);
  audit(req.user.sub, "placement.approve", "placement", Number(req.params.id), {});
  success(res, db.prepare("SELECT * FROM placements WHERE id=?").get(req.params.id));
});

app.post("/api/placements/:id/reject", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.placements.approve"), (req, res) => {
  const reason = String(req.body.reason || "").trim();
  if (!reason) return error(res, 400, "A rejection reason is required", "VALIDATION_ERROR");
  const placement = db.prepare("SELECT * FROM placements WHERE id=?").get(req.params.id);
  if (!placement) return error(res, 404, "Placement not found", "NOT_FOUND");
  db.prepare("UPDATE placements SET status='Company Reconsideration', reason=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").run(reason, req.params.id);
  audit(req.user.sub, "placement.reject", "placement", Number(req.params.id), { reason });
  success(res, db.prepare("SELECT * FROM placements WHERE id=?").get(req.params.id));
});

app.put("/api/placements/:id/mentor", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.placements.approve"), (req, res) => {
  const placementId = Number(req.params.id);
  const mentorId = req.body.mentorId === null ? null : Number(req.body.mentorId);
  const placement = db.prepare("SELECT id FROM placements WHERE id=?").get(placementId);
  if (!placement) return error(res, 404, "Placement not found", "NOT_FOUND");
  if (mentorId !== null && (!Number.isSafeInteger(mentorId) || mentorId < 1)) {
    return error(res, 400, "A valid mentor user ID is required", "VALIDATION_ERROR");
  }
  if (mentorId !== null) {
    const mentor = db.prepare("SELECT id, role FROM users WHERE id=? AND is_active=1").get(mentorId);
    if (!mentor || normalizeRole(mentor.role) !== "mentor") {
      return error(res, 400, "The selected active account must have the Mentor role", "INVALID_MENTOR_ACCOUNT");
    }
  }
  const previous = db.prepare("SELECT mentor_user_id FROM placement_mentors WHERE placement_id=? ORDER BY mentor_user_id").all(placementId).map((row) => row.mentor_user_id);
  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM placement_mentors WHERE placement_id=?").run(placementId);
    if (mentorId !== null) {
      db.prepare("INSERT INTO placement_mentors (placement_id, mentor_user_id) VALUES (?, ?)").run(placementId, mentorId);
    }
    audit(req.user.sub, "placement.mentor.assign", "placement", placementId, { previousMentorIds: previous, mentorId });
    db.exec("COMMIT");
  } catch (saveError) {
    db.exec("ROLLBACK");
    throw saveError;
  }
  success(res, { placementId, mentorId });
});

app.get("/api/exams", authenticate, requireAnyPermission("student.exams.view", "company.questions.manage", "college.exams.manage"), (req, res) => {
  const role = normalizeRole(req.user.role);
  if (role === "student" && hasPermission(req.user, "student.exams.view")) {
    const student = db.prepare("SELECT id FROM students WHERE user_id=?").get(req.user.sub);
    if (!student) return success(res, []);
    return success(res, db.prepare(`
      SELECT DISTINCT e.id, e.opportunity_id, e.title, e.duration_minutes, e.status, e.release_at, e.created_at, e.updated_at
      FROM exams e
      JOIN placements p ON p.opportunity_id=e.opportunity_id
      WHERE p.student_id=? AND p.status='Active' AND e.status='published'
        AND (e.release_at IS NULL OR datetime(e.release_at)<=CURRENT_TIMESTAMP)
      ORDER BY e.id DESC
    `).all(student.id));
  }
  if (role === "company" && hasPermission(req.user, "company.questions.manage")) {
    const companyId = companyIdForUser(req.user.sub);
    if (companyId === null) return error(res, 403, "Company account is not linked", "COMPANY_NOT_LINKED");
    return success(res, db.prepare(`
      SELECT e.* FROM exams e
      JOIN opportunities o ON o.id=e.opportunity_id
      WHERE o.company_id=? ORDER BY e.id DESC
    `).all(companyId));
  }
  if (role === "college_admin" && hasPermission(req.user, "college.exams.manage")) {
    return success(res, db.prepare("SELECT * FROM exams ORDER BY id DESC").all());
  }
  return error(res, 403, "Insufficient permissions", "FORBIDDEN");
});

app.post("/api/exams", authenticate, authorize("admin", "super_admin", "college_admin", "company_admin"), requireAnyPermission("company.questions.manage", "college.exams.manage"), (req, res) => {
  const title = String(req.body.title || "").trim();
  if (!title || title.length > 200) return error(res, 400, "Exam title is required and must be at most 200 characters", "VALIDATION_ERROR");
  const role = normalizeRole(req.user.role);
  const opportunityId = Number(req.body.opportunityId);
  if (!Number.isSafeInteger(opportunityId) || opportunityId < 1) return error(res, 400, "A valid opportunity ID is required", "VALIDATION_ERROR");
  const opportunity = db.prepare("SELECT id, company_id FROM opportunities WHERE id=?").get(opportunityId);
  if (!opportunity) return error(res, 404, "Opportunity not found", "NOT_FOUND");
  if (role === "company") {
    const companyId = companyIdForUser(req.user.sub);
    if (!hasPermission(req.user, "company.questions.manage") || companyId === null || opportunity.company_id !== companyId) {
      return error(res, 404, "Opportunity not found", "NOT_FOUND");
    }
  } else if (role !== "college_admin" || !hasPermission(req.user, "college.exams.manage")) {
    return error(res, 403, "Permission required", "PERMISSION_DENIED");
  }
  const duration = Number(req.body.durationMinutes || 45);
  if (!Number.isSafeInteger(duration) || duration < 1 || duration > 600) {
    return error(res, 400, "Exam duration must be between 1 and 600 minutes", "VALIDATION_ERROR");
  }
  const result = db.prepare(`
    INSERT INTO exams (opportunity_id, title, duration_minutes, status, release_at)
    VALUES (?, ?, ?, 'draft', ?)
  `).run(opportunityId, title, duration, req.body.releaseAt || null);
  audit(req.user.sub, "exam.create", "exam", Number(result.lastInsertRowid), { opportunityId });
  success(res, db.prepare("SELECT * FROM exams WHERE id=?").get(result.lastInsertRowid), 201);
});

app.get("/api/exams/:id", authenticate, requireAnyPermission("student.exams.view", "company.questions.manage", "college.exams.manage"), (req, res) => {
  const exam = db.prepare("SELECT * FROM exams WHERE id=?").get(req.params.id);
  if (!exam) return error(res, 404, "Exam not found", "NOT_FOUND");
  const role = normalizeRole(req.user.role);
  if (role === "student") {
    const student = db.prepare("SELECT id FROM students WHERE user_id=?").get(req.user.sub);
    const assigned = student && exam.status === "published"
      && (!exam.release_at || Date.parse(exam.release_at) <= Date.now())
      && db.prepare("SELECT 1 FROM placements WHERE student_id=? AND opportunity_id=? AND status='Active'").get(student.id, exam.opportunity_id);
    if (!hasPermission(req.user, "student.exams.view") || !assigned) return error(res, 404, "Exam not found", "NOT_FOUND");
    const questions = db.prepare("SELECT id, exam_id, question_type, text, options_json, points FROM exam_questions WHERE exam_id=?").all(req.params.id);
    return success(res, { ...exam, questions });
  }
  if (role === "company") {
    const companyId = companyIdForUser(req.user.sub);
    const owner = companyId !== null && db.prepare("SELECT 1 FROM opportunities WHERE id=? AND company_id=?").get(exam.opportunity_id, companyId);
    if (!hasPermission(req.user, "company.questions.manage") || !owner) return error(res, 404, "Exam not found", "NOT_FOUND");
  } else if (role !== "college_admin" || !hasPermission(req.user, "college.exams.manage")) {
    return error(res, 403, "Permission required", "PERMISSION_DENIED");
  }
  const questions = db.prepare("SELECT * FROM exam_questions WHERE exam_id=?").all(req.params.id);
  return success(res, { ...exam, questions });
});

app.post("/api/exams/:id/publish", authenticate, authorize("admin", "super_admin", "college_admin"), requirePermission("college.exams.manage"), (req, res) => {
  const exam = db.prepare("SELECT id FROM exams WHERE id=?").get(req.params.id);
  if (!exam) return error(res, 404, "Exam not found", "NOT_FOUND");
  db.prepare("UPDATE exams SET status='published', updated_at=CURRENT_TIMESTAMP WHERE id=?").run(req.params.id);
  audit(req.user.sub, "exam.publish", "exam", Number(req.params.id), {});
  return success(res, db.prepare("SELECT * FROM exams WHERE id=?").get(req.params.id));
});

app.post("/api/exams/:id/questions", authenticate, authorize("admin", "super_admin", "college_admin", "company_admin"), requireAnyPermission("company.questions.manage", "college.exams.manage"), (req, res) => {
  const text = String(req.body.text || "").trim();
  const questionType = String(req.body.questionType || "").trim();
  if (!text || text.length > 10000 || !questionType || questionType.length > 50) return error(res, 400, "Question text and type are required and must be within the supported size", "VALIDATION_ERROR");
  const exam = db.prepare("SELECT id, opportunity_id FROM exams WHERE id=?").get(req.params.id);
  if (!exam) return error(res, 404, "Exam not found", "NOT_FOUND");
  const role = normalizeRole(req.user.role);
  if (role === "company") {
    const companyId = companyIdForUser(req.user.sub);
    const owner = companyId !== null && db.prepare("SELECT 1 FROM opportunities WHERE id=? AND company_id=?").get(exam.opportunity_id, companyId);
    if (!hasPermission(req.user, "company.questions.manage") || !owner) return error(res, 404, "Exam not found", "NOT_FOUND");
  } else if (role !== "college_admin" || !hasPermission(req.user, "college.exams.manage")) {
    return error(res, 403, "Permission required", "PERMISSION_DENIED");
  }
  const result = db.prepare(`
    INSERT INTO exam_questions (exam_id, question_type, text, options_json, answer_key_json, points)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.params.id, questionType, text, JSON.stringify(req.body.options || []), JSON.stringify(req.body.answerKey || null), req.body.points || 1);
  audit(req.user.sub, "exam.question.create", "exam_question", Number(result.lastInsertRowid), { examId: req.params.id });
  success(res, db.prepare("SELECT * FROM exam_questions WHERE id=?").get(result.lastInsertRowid), 201);
});

app.get("/api/placements/:id/attendance", authenticate, (req, res) => {
  const placement = db.prepare("SELECT * FROM placements WHERE id=?").get(req.params.id);
  if (!placement) return error(res, 404, "Placement not found", "NOT_FOUND");
  const role = normalizeRole(req.user.role);
  if (role === "college_admin") {
    if (!hasPermission(req.user, "college.placements.approve")) {
      return error(res, 403, "Permission required", "PERMISSION_DENIED");
    }
  } else if (role === "student") {
    if (!canAccessPlacement(req.user, placement.id) || !hasPermission(req.user, "student.training.view")) {
      return error(res, 403, "Insufficient permissions", "FORBIDDEN");
    }
  } else if (role === "company") {
    if (!hasPermission(req.user, "company.dashboard.view") || !canAccessPlacement(req.user, placement.id)) {
      return error(res, 403, "Insufficient permissions", "FORBIDDEN");
    }
  } else if (role === "mentor") {
    if (!hasPermission(req.user, "mentor.dashboard.view") || !canAccessPlacement(req.user, placement.id)) {
      return error(res, 403, "Insufficient permissions", "FORBIDDEN");
    }
  } else {
    return error(res, 403, "Insufficient permissions", "FORBIDDEN");
  }
  success(res, db.prepare(`
    SELECT a.* FROM attendance a
    JOIN training_sessions s ON s.id=a.session_id
    WHERE s.placement_id=? ORDER BY a.id DESC
  `).all(req.params.id));
});

app.post("/api/placements/:id/tasks", authenticate, authorize("admin", "super_admin", "college_admin", "company_admin", "mentor"), requireAnyPermission("mentor.tasks.manage", "company.opportunities.manage", "college.placements.approve"), (req, res) => {
  const title = String(req.body.title || "").trim();
  if (!title) return error(res, 400, "Task title is required", "VALIDATION_ERROR");
  const placement = db.prepare("SELECT id FROM placements WHERE id=?").get(req.params.id);
  if (!placement) return error(res, 404, "Placement not found", "NOT_FOUND");
  if (!canAccessPlacement(req.user, placement.id)) return error(res, 403, "Insufficient permissions", "FORBIDDEN");
  const result = db.prepare("INSERT INTO tasks (placement_id, title, description, due_at) VALUES (?, ?, ?, ?)").run(req.params.id, title, req.body.description || null, req.body.dueAt || null);
  audit(req.user.sub, "task.create", "task", Number(result.lastInsertRowid), req.body);
  success(res, db.prepare("SELECT * FROM tasks WHERE id=?").get(result.lastInsertRowid), 201);
});

app.get("/api/placements/:id/tasks", authenticate, requireAnyPermission("student.tasks.view", "mentor.tasks.manage", "company.opportunities.manage", "college.placements.approve"), (req, res) => {
  const placement = db.prepare("SELECT id FROM placements WHERE id=?").get(req.params.id);
  if (!placement) return error(res, 404, "Placement not found", "NOT_FOUND");
  if (!canAccessPlacement(req.user, placement.id)) return error(res, 403, "Insufficient permissions", "FORBIDDEN");
  return success(res, db.prepare("SELECT * FROM tasks WHERE placement_id=? ORDER BY id DESC").all(req.params.id));
});

app.get("/api/tasks", authenticate, requireAnyPermission("student.tasks.view", "mentor.tasks.manage", "company.opportunities.manage", "college.placements.approve"), (req, res) => {
  const role = normalizeRole(req.user.role);
  let scope = "";
  let parameters = [];
  if (role === "student") {
    scope = "s.user_id=?";
    parameters = [req.user.sub];
  } else if (role === "mentor") {
    scope = "EXISTS (SELECT 1 FROM placement_mentors pm WHERE pm.placement_id=p.id AND pm.mentor_user_id=?)";
    parameters = [req.user.sub];
  } else if (role === "company") {
    scope = `EXISTS (
      SELECT 1 FROM opportunities o
      JOIN company_accounts ca ON ca.company_id=o.company_id
      WHERE o.id=p.opportunity_id AND ca.user_id=?
    )`;
    parameters = [req.user.sub];
  } else if (role === "college_admin" && hasPermission(req.user, "college.placements.approve")) {
    scope = "1=1";
  } else {
    return error(res, 403, "Insufficient permissions", "FORBIDDEN");
  }

  const tasks = db.prepare(`
    SELECT t.id, t.placement_id, t.title, t.description, t.due_at, t.status, t.created_at,
      ts.id AS submission_id, ts.notes AS submission_notes, ts.file_url AS submission_url,
      ts.grade, ts.submitted_at,
      CASE WHEN ts.id IS NULL THEN t.status
        WHEN ts.grade IS NULL THEN 'Submitted' ELSE 'Graded' END AS submission_status
    FROM tasks t
    JOIN placements p ON p.id=t.placement_id
    JOIN students s ON s.id=p.student_id
    LEFT JOIN task_submissions ts ON ts.task_id=t.id AND ts.student_id=s.id
    WHERE ${scope}
    ORDER BY t.due_at IS NULL, t.due_at ASC, t.id DESC
  `).all(...parameters);
  success(res, tasks);
});

app.post("/api/tasks/:id/submissions", authenticate, authorize("student"), requirePermission("student.tasks.view"), (req, res) => {
  const taskId = Number(req.params.id);
  if (!Number.isSafeInteger(taskId) || taskId < 1) return error(res, 400, "A valid task ID is required", "VALIDATION_ERROR");
  const task = db.prepare(`
    SELECT t.id, p.student_id
    FROM tasks t
    JOIN placements p ON p.id=t.placement_id
    JOIN students s ON s.id=p.student_id
    WHERE t.id=? AND s.user_id=?
  `).get(taskId, req.user.sub);
  if (!task) return error(res, 404, "Task not found", "NOT_FOUND");

  const notes = String(req.body.notes || "").trim();
  const submissionUrl = String(req.body.url || "").trim();
  if (notes.length > 5000) return error(res, 400, "Submission notes must be 5000 characters or fewer", "VALIDATION_ERROR");
  if (submissionUrl.length > 2048) return error(res, 400, "Submission URL must be 2048 characters or fewer", "VALIDATION_ERROR");
  if (!notes && !submissionUrl) return error(res, 400, "Add submission notes or a repository URL", "VALIDATION_ERROR");
  if (submissionUrl) {
    let parsedUrl;
    try {
      parsedUrl = new URL(submissionUrl);
    } catch {
      return error(res, 400, "Submission URL is invalid", "VALIDATION_ERROR");
    }
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return error(res, 400, "Submission URL must use HTTP or HTTPS", "VALIDATION_ERROR");
    }
  }

  db.exec("BEGIN");
  try {
    const existing = db.prepare("SELECT id FROM task_submissions WHERE task_id=? AND student_id=? ORDER BY id DESC LIMIT 1").get(taskId, task.student_id);
    let submissionId;
    if (existing) {
      db.prepare(`
        UPDATE task_submissions SET notes=?, file_url=?, grade=NULL, submitted_at=CURRENT_TIMESTAMP
        WHERE id=?
      `).run(notes || null, submissionUrl || null, existing.id);
      submissionId = existing.id;
    } else {
      submissionId = Number(db.prepare(`
        INSERT INTO task_submissions (task_id, student_id, notes, file_url)
        VALUES (?, ?, ?, ?)
      `).run(taskId, task.student_id, notes || null, submissionUrl || null).lastInsertRowid);
    }
    audit(req.user.sub, "task.submit", "task_submission", submissionId, { taskId });
    db.exec("COMMIT");
    success(res, db.prepare(`
      SELECT id, task_id, student_id, notes, file_url AS url, grade, submitted_at
      FROM task_submissions WHERE id=?
    `).get(submissionId), existing ? 200 : 201);
  } catch (submissionError) {
    db.exec("ROLLBACK");
    throw submissionError;
  }
});

app.get("/api/notifications", authenticate, requirePermission("shared.notifications.view"), (req, res) => {
  success(res, db.prepare("SELECT * FROM notifications WHERE user_id=? OR user_id IS NULL ORDER BY id DESC").all(req.user.sub));
});

app.post("/api/notifications/:id/read", authenticate, requirePermission("shared.notifications.view"), (req, res) => {
  const updated = db.prepare(`
    UPDATE notifications SET read=1
    WHERE id=? AND (user_id=? OR user_id IS NULL)
  `).run(req.params.id, req.user.sub);
  if (!updated.changes) return error(res, 404, "Notification not found", "NOT_FOUND");
  const notification = db.prepare(`
    SELECT * FROM notifications WHERE id=? AND (user_id=? OR user_id IS NULL)
  `).get(req.params.id, req.user.sub);
  if (!notification) return error(res, 404, "Notification not found", "NOT_FOUND");
  success(res, notification);
});

app.use((err, req, res, next) => {
  if (err) {
    const status = err.message.includes("CORS") ? 403 : 500;
    console.error("API_ERROR:", err);
    return error(res, status, status === 403 ? err.message : "Internal server error", status === 403 ? "CORS_ERROR" : "INTERNAL_ERROR");
  }
  next();
});

app.listen(port, host, () => {
  console.log(`Opream API listening on http://${host}:${port}`);
});

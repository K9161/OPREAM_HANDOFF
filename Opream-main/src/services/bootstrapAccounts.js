'use strict';

const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Company = require('../models/Company');
const Branch = require('../models/Branch');
const Mentor = require('../models/Mentor');
const Student = require('../models/Student');
const logger = require('../utils/logger');

// Creates ready-to-use login accounts for each role from environment variables, the same way
// ADMIN_ACCOUNT / ADMIN_PASSWORD works for the College admin. Every block is optional:
// a role is only created when both its *_ACCOUNT and *_PASSWORD are set.
//
//   COMPANY_ACCOUNT / COMPANY_PASSWORD  (+ COMPANY_NAME, COMPANY_TAX_ID, COMPANY_FIRST_NAME, COMPANY_LAST_NAME)
//   MENTOR_ACCOUNT  / MENTOR_PASSWORD   (+ MENTOR_FIRST_NAME, MENTOR_LAST_NAME)   -> attached to the company above
//   STUDENT_ACCOUNT / STUDENT_PASSWORD  (+ STUDENT_FIRST_NAME, STUDENT_LAST_NAME, STUDENT_UNIVERSITY_ID,
//                                          STUDENT_NATIONAL_ID, STUDENT_MOBILE)
//
// Existing accounts are left untouched unless ADMIN_RESET_PASSWORD=true (or SEED_RESET_PASSWORDS=true),
// in which case their password/status is reset. Passwords are never logged.

const env = (name, fallback = '') => String(process.env[name] || fallback).trim();
const isTrue = (name) => env(name).toLowerCase() === 'true';

function checkPassword(label, pw) {
  if (pw.length < 8 || pw.length > 50 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    throw new Error(`${label}_PASSWORD must be 8-50 characters and contain letters and digits`);
  }
}

// Find-or-create a login user. Returns { user, created }.
async function ensureUser({ account, password, firstName, lastName, role, company_id = null }, reset) {
  const acc = account.toLowerCase();
  let user = await User.findOne({ account: acc }).select('_id');
  if (!user) {
    user = await User.create({
      firstName, lastName, account: acc, role, company_id,
      password: await bcrypt.hash(password, 12),
      status: 'Active',
    });
    return { user, created: true };
  }
  if (reset) {
    await User.updateOne({ _id: user._id }, {
      $set: {
        password: await bcrypt.hash(password, 12), role, company_id, status: 'Active',
        loginAttempts: 0, lockUntil: null, refreshTokenHash: null, passwordChangedAt: new Date(),
      },
    });
  }
  return { user, created: false };
}

async function ensureCompany() {
  const taxId = env('COMPANY_TAX_ID', 'TAX-DEFAULT-001');
  const now = new Date();
  const end = new Date(now.getFullYear() + 2, now.getMonth(), now.getDate());
  let company = await Company.findOne({ taxId });
  if (!company) {
    company = await Company.create({
      name: env('COMPANY_NAME', 'Opream Demo Company'),
      taxId,
      status: 'Approved',
      contract: { contractNumber: `CNT-${taxId}`, agreedCapacity: 50, status: 'Active', startDate: now, endDate: end },
    });
  } else if (company.contract?.status !== 'Active' && isTrue('ADMIN_RESET_PASSWORD')) {
    // Login of company users is blocked while the contract is not Active; reactivate on explicit reset only.
    company.status = 'Approved';
    company.contract.status = 'Active';
    company.contract.endDate = company.contract.endDate && company.contract.endDate > now ? company.contract.endDate : end;
    await company.save();
  }
  return company;
}

async function seedRoleAccountsIfNeeded() {
  const reset = isTrue('ADMIN_RESET_PASSWORD') || isTrue('SEED_RESET_PASSWORDS');
  const created = [];
  let company = null;

  // ----- Company admin -----
  const cAcc = env('COMPANY_ACCOUNT');
  const cPass = env('COMPANY_PASSWORD');
  if (cAcc && cPass) {
    checkPassword('COMPANY', cPass);
    company = await ensureCompany();
    const r = await ensureUser({
      account: cAcc, password: cPass, role: 'company_admin', company_id: company._id,
      firstName: env('COMPANY_FIRST_NAME', 'Company'), lastName: env('COMPANY_LAST_NAME', 'Admin'),
    }, reset);
    if (r.created) created.push('company_admin');
  }

  // ----- Mentor (needs a company + branch) -----
  const mAcc = env('MENTOR_ACCOUNT');
  const mPass = env('MENTOR_PASSWORD');
  if (mAcc && mPass) {
    checkPassword('MENTOR', mPass);
    if (!company) company = await ensureCompany();
    let branch = await Branch.findOne({ company_id: company._id, name: 'Main Branch' });
    if (!branch) {
      branch = await Branch.create({
        company_id: company._id, name: 'Main Branch',
        location: { type: 'Point', coordinates: [31.104, 29.074] }, geofenceRadius: 200, isActive: true,
      });
    }
    const r = await ensureUser({
      account: mAcc, password: mPass, role: 'mentor', company_id: company._id,
      firstName: env('MENTOR_FIRST_NAME', 'Mentor'), lastName: env('MENTOR_LAST_NAME', 'User'),
    }, reset);
    await Mentor.updateOne(
      { user: r.user._id },
      { $setOnInsert: { user: r.user._id, company_id: company._id, branch_id: branch._id, tracks: ['Backend'], isActive: true } },
      { upsert: true }
    );
    if (r.created) created.push('mentor');
  }

  // ----- Student (College record + login) -----
  const sAcc = env('STUDENT_ACCOUNT');
  const sPass = env('STUDENT_PASSWORD');
  if (sAcc && sPass) {
    checkPassword('STUDENT', sPass);
    const firstName = env('STUDENT_FIRST_NAME', 'Student');
    const lastName = env('STUDENT_LAST_NAME', 'User');
    const r = await ensureUser({ account: sAcc, password: sPass, role: 'student', firstName, lastName }, reset);
    const mobile = env('STUDENT_MOBILE', '01000000001');
    if (!/^01\d{9}$/.test(mobile)) throw new Error('STUDENT_MOBILE must look like 01XXXXXXXXX');
    const academicEmail = sAcc.toLowerCase();
    const hasRecord = await Student.exists({ $or: [{ user: r.user._id }, { academicEmail }] });
    if (!hasRecord) {
      await Student.create({
        user: r.user._id, academicEmail, firstName, lastName, mobile,
        universityId: env('STUDENT_UNIVERSITY_ID', '230000001'),
        nationalId: env('STUDENT_NATIONAL_ID', '30001010000001'),
        isEligible: true,
      });
    } else {
      await Student.updateOne({ academicEmail, user: { $exists: false } }, { $set: { user: r.user._id } });
    }
    if (r.created) created.push('student');
  }

  if (created.length) logger.info(`role accounts created: ${created.join(', ')}`);
  return created;
}

module.exports = { seedRoleAccountsIfNeeded };

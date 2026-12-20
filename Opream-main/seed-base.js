'use strict';
// Shared by seed-mentor.js and seed-test-data.js. Find-or-create by natural keys, so it works on an
// empty database AND on one that was already seeded (no hard-coded ObjectIds).
const bcrypt = require('bcryptjs');
const Company = require('./src/models/Company');
const Branch = require('./src/models/Branch');
const User = require('./src/models/User');
const Mentor = require('./src/models/Mentor');

const MENTOR = { email: 'mentor.test@nub.edu.eg', password: 'MentorPass1234' };
const COLLEGE = { email: 'college.test@nub.edu.eg', password: 'CollegePass1234' }; // role 'admin' = College Admin
const COMPANY = { email: 'company.test@nub.edu.eg', password: 'CompanyPass1234' }; // role 'company_admin'

// Find-or-create a login user and ALWAYS reset password/role/status/lock so the account is guaranteed to work.
async function upsertLogin({ email, password, firstName, lastName, role, company_id }) {
  const hash = await bcrypt.hash(password, 10);
  return User.findOneAndUpdate(
    { account: email },
    { $set: { firstName, lastName, account: email, password: hash, role, company_id, status: 'Active',
              loginAttempts: 0, lockUntil: null, refreshTokenHash: null, passwordChangedAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

// College admin: role 'admin', no company (College sees everything).
async function ensureCollegeAdmin() {
  const user = await upsertLogin({ ...COLLEGE, firstName: 'College', lastName: 'Admin', role: 'admin', company_id: null });
  return { user, ...COLLEGE };
}

// Company admin: role 'company_admin', attached to the same approved company (Active contract) as the mentor.
async function ensureCompanyAdmin(company) {
  const user = await upsertLogin({ ...COMPANY, firstName: 'Nour', lastName: 'Salem', role: 'company_admin', company_id: company._id });
  return { user, ...COMPANY };
}

async function ensureMentorBase() {
  const company = await Company.findOneAndUpdate(
    { taxId: 'TAX-MENTOR-001' },
    { name: 'NUB Tech Hub', taxId: 'TAX-MENTOR-001', status: 'Approved',
      contract: { contractNumber: 'CNT-001', agreedCapacity: 50, status: 'Active', startDate: new Date('2026-01-01'), endDate: new Date('2027-12-31') } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const branch = await Branch.findOneAndUpdate(
    { company_id: company._id, name: 'Main Branch' },
    { company_id: company._id, name: 'Main Branch', location: { type: 'Point', coordinates: [31.104, 29.074] }, geofenceRadius: 200, isActive: true },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const hash = await bcrypt.hash(MENTOR.password, 10);
  const user = await User.findOneAndUpdate(
    { account: MENTOR.email },
    { firstName: 'Kareem', lastName: 'Hassan', account: MENTOR.email, password: hash, role: 'mentor', company_id: company._id, status: 'Active' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const mentor = await Mentor.findOneAndUpdate(
    { user: user._id },
    { user: user._id, company_id: company._id, branch_id: branch._id, tracks: ['Backend'], isActive: true },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return { company, branch, user, mentor, ...MENTOR };
}

// Everything at once: company + branch + mentor + company admin + college admin.
async function ensureAllAccounts() {
  const base = await ensureMentorBase();
  const college = await ensureCollegeAdmin();
  const companyAdmin = await ensureCompanyAdmin(base.company);
  return { ...base, college, companyAdmin };
}

module.exports = { ensureMentorBase, ensureCollegeAdmin, ensureCompanyAdmin, ensureAllAccounts, MENTOR, COLLEGE, COMPANY };

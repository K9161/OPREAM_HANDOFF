'use strict';
// Shared by seed-mentor.js and seed-test-data.js. Find-or-create by natural keys, so it works on an
// empty database AND on one that was already seeded (no hard-coded ObjectIds).
const bcrypt = require('bcryptjs');
const Company = require('./src/models/Company');
const Branch = require('./src/models/Branch');
const User = require('./src/models/User');
const Mentor = require('./src/models/Mentor');

const MENTOR = { email: process.env.MENTOR_ACCOUNT || '', password: process.env.MENTOR_PASSWORD || '' };

async function ensureMentorBase() {
  if (!MENTOR.email || !MENTOR.password) {
    throw new Error('MENTOR_ACCOUNT and MENTOR_PASSWORD are required to seed the mentor account');
  }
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
  return { company, branch, user, mentor };
}

module.exports = { ensureMentorBase, MENTOR };

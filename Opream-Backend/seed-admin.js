'use strict';
// Creates (or resets) the College admin account for demo/dev databases.
// The server only creates the admin at startup from ADMIN_ACCOUNT / ADMIN_PASSWORD, and the other seed
// scripts (seed-mentor.js, seed-test-data.js) never create one — that is why an admin login fails on
// a freshly seeded demo database.
//
// Usage (credentials come from the environment, nothing is hard-coded):
//   ADMIN_ACCOUNT=admin@nub.edu.eg ADMIN_PASSWORD='<12+ chars>' node seed-admin.js
// Re-running it resets that admin's password, role and status (and clears any login lock).
require('./src/utils/dnsOverride');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const config = require('./src/config');
const User = require('./src/models/User');

(async () => {
  const account = String(process.env.ADMIN_ACCOUNT || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!account || !password || password.length < 12) {
    console.error('Set ADMIN_ACCOUNT and ADMIN_PASSWORD (12+ characters) before running seed-admin.js');
    process.exit(1);
  }
  await mongoose.connect(config.mongoUri || process.env.MONGO_URI || process.env.MONGODB_URI);
  const hash = await bcrypt.hash(password, 12);
  const user = await User.findOneAndUpdate(
    { account },
    {
      $set: {
        firstName: process.env.ADMIN_FIRST_NAME || 'College', lastName: process.env.ADMIN_LAST_NAME || 'Admin',
        account, password: hash, role: 'admin', status: 'Active',
        loginAttempts: 0, lockUntil: null, refreshTokenHash: null, passwordChangedAt: new Date(),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log('ADMIN READY:', { account, userId: String(user._id), role: user.role });
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });

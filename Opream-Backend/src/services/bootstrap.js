'use strict';

const bcrypt = require('bcryptjs');
const User = require('../models/User');
const logger = require('../utils/logger');

// Makes sure the College admin from ADMIN_ACCOUNT / ADMIN_PASSWORD exists.
//  - Creates it when no user with that account exists (even if another admin already exists),
//    so changing the variables on Railway and redeploying actually takes effect.
//  - If the account already exists and ADMIN_RESET_PASSWORD=true, resets its password, role and status
//    (remove that variable after the first successful login).
// The password is never logged.
async function seedAdminIfNeeded() {
  const { ADMIN_PASSWORD, ADMIN_FIRST_NAME, ADMIN_LAST_NAME } = process.env;
  const ADMIN_ACCOUNT = process.env.ADMIN_ACCOUNT || process.env.ADMIN_EMAIL; // ADMIN_EMAIL accepted as an alias
  const reset = String(process.env.ADMIN_RESET_PASSWORD || '').toLowerCase() === 'true';

  if (!ADMIN_ACCOUNT || !ADMIN_PASSWORD) {
    if (!(await User.exists({ role: 'admin' }))) {
      logger.warn('no admin account exists; set ADMIN_ACCOUNT and ADMIN_PASSWORD to create one');
    }
    return false;
  }
  if (ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');

  const account = ADMIN_ACCOUNT.trim().toLowerCase();
  const existing = await User.findOne({ account }).select('_id');

  if (!existing) {
    await User.create({
      firstName: ADMIN_FIRST_NAME || 'College',
      lastName: ADMIN_LAST_NAME || 'Admin',
      account,
      password: await bcrypt.hash(ADMIN_PASSWORD, 12),
      role: 'admin',
      status: 'Active',
    });
    logger.info('admin account created');
    return true;
  }

  if (reset) {
    await User.updateOne(
      { _id: existing._id },
      {
        $set: {
          password: await bcrypt.hash(ADMIN_PASSWORD, 12),
          role: 'admin',
          status: 'Active',
          loginAttempts: 0,
          lockUntil: null,
          refreshTokenHash: null,
          passwordChangedAt: new Date(),
        },
      }
    );
    logger.info('admin account password reset from ADMIN_RESET_PASSWORD');
    return true;
  }
  return false;
}

module.exports = { seedAdminIfNeeded };

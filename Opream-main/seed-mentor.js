require('./src/utils/dnsOverride');
const mongoose = require('mongoose');
const config = require('./src/config');
const { ensureAllAccounts } = require('./seed-base');

// Creates (or repairs) the College admin, Company admin and Mentor accounts + their company/branch.
// Safe to run many times: it finds by email and resets password/status/lock each time.
(async () => {
  await mongoose.connect(config.mongoUri || process.env.MONGO_URI || process.env.MONGODB_URI);
  const b = await ensureAllAccounts();
  console.log('DONE. Login accounts:');
  console.log('  College (admin)  ->', b.college.email, '/', b.college.password, '| userId=' + String(b.college.user._id));
  console.log('  Company (admin)  ->', b.companyAdmin.email, '/', b.companyAdmin.password, '| userId=' + String(b.companyAdmin.user._id));
  console.log('  Mentor           ->', b.email, '/', b.password, '| userId=' + String(b.user._id));
  console.log('  companyId=' + String(b.company._id), 'branchId=' + String(b.branch._id));
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });

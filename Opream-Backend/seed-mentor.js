require('./src/utils/dnsOverride');
const mongoose = require('mongoose');
const config = require('./src/config');
const { ensureMentorBase } = require('./seed-base');

(async () => {
  await mongoose.connect(config.mongoUri || process.env.MONGO_URI || process.env.MONGODB_URI);
  const b = await ensureMentorBase();
  console.log('DONE:', { email: b.user.account, userId: String(b.user._id), companyId: String(b.company._id), branchId: String(b.branch._id) });
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });

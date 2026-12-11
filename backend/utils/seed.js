require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
(async () => {
  const { MONGO_URI, PLATFORM_EMAIL, PLATFORM_PASSWORD, PLATFORM_NAME } = process.env;
  if (!PLATFORM_EMAIL || !PLATFORM_PASSWORD || PLATFORM_PASSWORD.length < 10) {
    console.error('Set PLATFORM_EMAIL and a PLATFORM_PASSWORD (min 10 chars) in .env first.'); process.exit(1);
  }
  await mongoose.connect(MONGO_URI);
  if (await User.findOne({ role: 'platform', email: PLATFORM_EMAIL.toLowerCase() })) { console.log('Platform user already exists'); process.exit(0); }
  await User.create({ name: PLATFORM_NAME || 'Platform Admin', email: PLATFORM_EMAIL, password: PLATFORM_PASSWORD, role: 'platform', college: null });
  console.log('Platform user created:', PLATFORM_EMAIL);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });

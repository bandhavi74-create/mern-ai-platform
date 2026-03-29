'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const env = require('../config/env');

mongoose.connect(env.mongoUri).then(async () => {
  const col = mongoose.connection.collection('users');
  const newExpiry = new Date(Date.now() + 15 * 60 * 1000);
  const update = { $set: { verificationOTPExpires: newExpiry } };
  await col.updateOne({ email: 'banana@gmail.com' }, update);
  const u = await col.findOne(
    { email: 'banana@gmail.com' },
    { projection: { verificationOTP: 1, verificationOTPExpires: 1 } }
  );
  console.log('OTP:', u.verificationOTP, '| New expiry:', u.verificationOTPExpires.toISOString());
  await mongoose.disconnect();
  process.exit(0);
}).catch(e => { console.error(e.message); process.exit(1); });

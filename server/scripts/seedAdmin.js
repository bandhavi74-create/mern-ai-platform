'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const mongoose = require('mongoose');
const User = require('../models/User');
const env = require('../config/env');

const seed = async () => {
  try {
    await mongoose.connect(env.mongoUri);
    console.log('[Seed] Connected to MongoDB');

    const existing = await User.findOne({ email: env.adminSeed.email });

    if (existing) {
      console.log(`[Seed] Admin user already exists: ${env.adminSeed.email}`);
      process.exit(0);
    }

    const admin = await User.create({
      firstName: env.adminSeed.firstName,
      lastName: env.adminSeed.lastName,
      email: env.adminSeed.email,
      password: env.adminSeed.password,
      role: 'admin',
      isEmailVerified: true,
      isActive: true,
      authProvider: 'local',
    });

    console.log(`[Seed] Admin user created successfully:`);
    console.log(`       Email:  ${admin.email}`);
    console.log(`       Role:   ${admin.role}`);
    console.log(`[Seed] IMPORTANT: Change the admin password after first login!`);
    process.exit(0);
  } catch (err) {
    console.error('[Seed] Error:', err.message);
    process.exit(1);
  }
};

seed();

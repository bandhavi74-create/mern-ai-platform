'use strict';
/**
 * One-time migration: drop the stale `username_1` unique index from the users
 * collection. This index causes duplicate-key errors (username: null) because
 * the User model has no `username` field and the index was created by a
 * previous schema iteration.
 *
 * Run once:  node scripts/dropUsernameIndex.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const mongoose = require('mongoose');
const env = require('../config/env');

const run = async () => {
  try {
    await mongoose.connect(env.mongoUri);
    console.log('[Migration] Connected to MongoDB');

    const collection = mongoose.connection.collection('users');
    const indexes = await collection.indexes();
    const exists = indexes.some((idx) => idx.name === 'username_1');

    if (!exists) {
      console.log('[Migration] username_1 index not found — nothing to do.');
      process.exit(0);
    }

    await collection.dropIndex('username_1');
    console.log('[Migration] ✅  Dropped username_1 index successfully.');
    process.exit(0);
  } catch (err) {
    console.error('[Migration] ❌  Error:', err.message);
    process.exit(1);
  }
};

run();

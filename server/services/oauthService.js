'use strict';
const User = require('../models/User');

/**
 * Find an existing user by Google profile OR create a new one.
 * If a local account with the same email already exists, link the Google ID to it.
 *
 * @param {object} profile - Google OAuth profile object from Passport
 * @returns {Promise<User>}
 */
const findOrCreateGoogleUser = async (profile) => {
  const email = profile.emails?.[0]?.value?.toLowerCase();

  if (!email) {
    throw new Error('Google account has no associated email address');
  }

  // 1. Already linked via googleId
  let user = await User.findOne({ googleId: profile.id });
  if (user) {
    user.lastLogin = new Date();
    await user.save();
    return user;
  }

  // 2. Local account with the same email — link it
  user = await User.findOne({ email });
  if (user) {
    user.googleId = profile.id;
    user.authProvider = 'google';
    user.isEmailVerified = true; // Google already verified the email
    if (!user.profilePicture) {
      user.profilePicture = profile.photos?.[0]?.value || '';
    }
    user.lastLogin = new Date();
    await user.save();
    return user;
  }

  // 3. Brand-new Google user — create account
  const newUser = await User.create({
    googleId: profile.id,
    email,
    firstName: profile.name?.givenName || 'User',
    lastName: profile.name?.familyName || '',
    profilePicture: profile.photos?.[0]?.value || '',
    authProvider: 'google',
    isEmailVerified: true, // Google verified
    role: 'user',
    lastLogin: new Date(),
  });

  return newUser;
};

module.exports = { findOrCreateGoogleUser };

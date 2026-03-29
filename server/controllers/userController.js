'use strict';
const User = require('../models/User');

// ── Get Own Profile ───────────────────────────────────────────────────────────
const getProfile = (req, res) => {
  res.json({
    success: true,
    data: { user: req.user },
  });
};

// ── Update Profile ────────────────────────────────────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, profilePicture } = req.body;

    const allowedUpdates = {};
    if (firstName !== undefined) allowedUpdates.firstName = firstName;
    if (lastName !== undefined) allowedUpdates.lastName = lastName;
    if (profilePicture !== undefined) allowedUpdates.profilePicture = profilePicture;

    const user = await User.findByIdAndUpdate(req.user._id, allowedUpdates, {
      new: true,
      runValidators: true,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

// ── Change Password ───────────────────────────────────────────────────────────
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');

    if (!user.password) {
      return res.status(400).json({
        success: false,
        error: 'Password change is not available for Google accounts.',
        code: 'OAUTH_ACCOUNT',
      });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        error: 'Current password is incorrect.',
        code: 'INCORRECT_PASSWORD',
      });
    }

    user.password = newPassword;
    // Invalidate all existing sessions by clearing refresh token
    user.refreshToken = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully. Please log in again.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile, changePassword };

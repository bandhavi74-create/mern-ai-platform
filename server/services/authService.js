'use strict';
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const emailService = require('./emailService');
const env = require('../config/env');

// ── Token cookie helpers ──────────────────────────────────────────────────────
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'strict',
};

const setTokenCookies = (res, accessToken, refreshToken) => {
  res.cookie('accessToken', accessToken, {
    ...COOKIE_OPTIONS,
    maxAge: 24 * 60 * 60 * 1000, // 24 h
  });
  res.cookie('refreshToken', refreshToken, {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

const clearTokenCookies = (res) => {
  res.clearCookie('accessToken', COOKIE_OPTIONS);
  res.clearCookie('refreshToken', COOKIE_OPTIONS);
};

// ── Register ──────────────────────────────────────────────────────────────────
const register = async ({ firstName, lastName, email, password }) => {
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) {
    // Generic message to avoid email enumeration
    throw Object.assign(new Error('Registration failed'), { statusCode: 409 });
  }

  const user = new User({ firstName, lastName, email, password, authProvider: 'local' });
  const otp = user.generateOTP();
  await user.save();

  try {
    await emailService.sendOTPEmail(user.email, otp, user.firstName);
  } catch (emailErr) {
    // Roll back: delete the user so they can re-try registration after fixing email config
    await User.deleteOne({ _id: user._id });
    throw Object.assign(
      new Error('Failed to send verification email. Please try again.'),
      { statusCode: 500 }
    );
  }

  return user;
};

// ── Verify Email OTP ─────────────────────────────────────────────────────────
const verifyEmail = async (email, otp) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+verificationOTP +verificationOTPExpires'
  );

  if (
    !user ||
    !user.verificationOTP ||
    user.verificationOTP !== otp ||
    user.verificationOTPExpires < new Date()
  ) {
    throw Object.assign(new Error('Invalid or expired OTP'), { statusCode: 400 });
  }

  user.isEmailVerified = true;
  user.verificationOTP = undefined;
  user.verificationOTPExpires = undefined;
  await user.save();

  return user;
};

// ── Login ─────────────────────────────────────────────────────────────────────
const login = async (email, password, res) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  // Constant-time failure to prevent timing attacks
  if (!user) {
    await bcrypt.compare(password, '$2b$12$invalidhashpadding00000000000000000000000000000000');
    throw Object.assign(new Error('Invalid credentials'), { statusCode: 401 });
  }

  if (!user.isActive) {
    throw Object.assign(new Error('Account has been deactivated'), { statusCode: 403 });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw Object.assign(new Error('Invalid credentials'), { statusCode: 401 });
  }

  if (!user.isEmailVerified) {
    throw Object.assign(new Error('Please verify your email address before logging in'), {
      statusCode: 403,
    });
  }

  const accessToken = user.generateJWT();
  const refreshToken = user.generateRefreshToken();

  await user.setRefreshToken(refreshToken);
  user.lastLogin = new Date();
  await user.save();

  setTokenCookies(res, accessToken, refreshToken);

  return user;
};

// ── Refresh Access Token ──────────────────────────────────────────────────────
const refreshAccessToken = async (rawRefreshToken, res) => {
  let payload;
  try {
    payload = jwt.verify(rawRefreshToken, env.jwt.refreshSecret);
  } catch {
    throw Object.assign(new Error('Invalid or expired refresh token'), { statusCode: 401 });
  }

  const user = await User.findById(payload.userId).select('+refreshToken');
  if (!user || !user.refreshToken) {
    throw Object.assign(new Error('Invalid session'), { statusCode: 401 });
  }

  const isValid = await bcrypt.compare(rawRefreshToken, user.refreshToken);
  if (!isValid) {
    throw Object.assign(new Error('Invalid refresh token'), { statusCode: 401 });
  }

  // Rotate: generate new pair
  const newAccessToken = user.generateJWT();
  const newRefreshToken = user.generateRefreshToken();

  await user.setRefreshToken(newRefreshToken);
  await user.save();

  setTokenCookies(res, newAccessToken, newRefreshToken);

  return user;
};

// ── Logout ────────────────────────────────────────────────────────────────────
const logout = async (userId, res) => {
  await User.findByIdAndUpdate(userId, { $unset: { refreshToken: '' } });
  clearTokenCookies(res);
};

// ── Forgot Password ───────────────────────────────────────────────────────────
const forgotPassword = async (email) => {
  const user = await User.findOne({ email: email.toLowerCase() });

  // Always respond with success to prevent email enumeration
  if (!user || user.authProvider !== 'local') return;

  const rawToken = user.generatePasswordResetToken();
  await user.save();

  await emailService.sendPasswordResetEmail(user.email, rawToken, user.firstName);
};

// ── Reset Password ────────────────────────────────────────────────────────────
const resetPassword = async (rawToken, newPassword) => {
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw Object.assign(new Error('Password reset token is invalid or has expired'), {
      statusCode: 400,
    });
  }

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  // Invalidate all existing sessions
  user.refreshToken = undefined;
  await user.save();
};

// ── Resend Verification OTP ────────────────────────────────────────────────
const resendOTP = async (email) => {
  const user = await User.findOne({ email: email.toLowerCase() });

  // Always succeed to prevent email enumeration
  if (!user || user.isEmailVerified) return;

  const otp = user.generateOTP();
  await user.save();
  await emailService.sendOTPEmail(user.email, otp, user.firstName);
};

module.exports = {
  register,
  verifyEmail,
  resendOTP,
  login,
  refreshAccessToken,
  logout,
  forgotPassword,
  resetPassword,
  setTokenCookies,
  clearTokenCookies,
};

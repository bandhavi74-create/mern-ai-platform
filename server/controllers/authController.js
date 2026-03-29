'use strict';
const authService = require('../services/authService');

// ── Register ──────────────────────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    const user = await authService.register({ firstName, lastName, email, password });

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email for the verification OTP.',
      data: { userId: user._id, email: user.email },
    });
  } catch (err) {
    next(err);
  }
};

// ── Verify Email OTP ─────────────────────────────────────────────────────────
const verifyEmail = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    await authService.verifyEmail(email, otp);

    res.json({
      success: true,
      message: 'Email verified successfully. You can now log in.',
    });
  } catch (err) {
    next(err);
  }
};

// ── Resend OTP ─────────────────────────────────────────────────────────────
const resendOTP = async (req, res, next) => {
  try {
    const { email } = req.body;
    await authService.resendOTP(email);

    // Always respond with success to prevent email enumeration
    res.json({
      success: true,
      message: 'If your email is registered and unverified, a new code has been sent.',
    });
  } catch (err) {
    next(err);
  }
};

// ── Login ─────────────────────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await authService.login(email, password, res);

    res.json({
      success: true,
      message: 'Login successful.',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

// ── Refresh Token ─────────────────────────────────────────────────────────────
const refresh = async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.refreshToken;
    if (!rawRefreshToken) {
      return res.status(401).json({
        success: false,
        error: 'No refresh token provided.',
        code: 'NO_REFRESH_TOKEN',
      });
    }

    const user = await authService.refreshAccessToken(rawRefreshToken, res);

    res.json({
      success: true,
      message: 'Token refreshed.',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

// ── Logout ────────────────────────────────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    await authService.logout(req.user._id, res);

    res.json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    next(err);
  }
};

// ── Forgot Password ───────────────────────────────────────────────────────────
const forgotPassword = async (req, res, next) => {
  try {
    await authService.forgotPassword(req.body.email);

    // Always respond with success to prevent email enumeration
    res.json({
      success: true,
      message: 'If that email address is registered, a password reset link has been sent.',
    });
  } catch (err) {
    next(err);
  }
};

// ── Reset Password ────────────────────────────────────────────────────────────
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    await authService.resetPassword(token, password);

    res.json({
      success: true,
      message: 'Password reset successfully. Please log in with your new password.',
    });
  } catch (err) {
    next(err);
  }
};

// ── Google OAuth Callback ─────────────────────────────────────────────────────
const googleCallback = async (req, res) => {
  // req.user is populated by Passport after successful OAuth
  const user = req.user;
  const accessToken = user.generateJWT();
  const refreshToken = user.generateRefreshToken();

  await user.setRefreshToken(refreshToken);
  user.lastLogin = new Date();
  await user.save();

  authService.setTokenCookies(res, accessToken, refreshToken);

  // Destroy the temporary OAuth session — JWT cookies handle auth from here
  req.session?.destroy?.(() => {});

  // Always redirect to the configured frontend URL
  const env = require('../config/env');
  res.redirect(`${env.frontendUrl}/dashboard`);
};

// ── Get Current User ──────────────────────────────────────────────────────
const getMe = (req, res) => {
  res.json({
    success: true,
    data: { user: req.user },
  });
};

module.exports = {
  register,
  verifyEmail,
  resendOTP,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  googleCallback,
  getMe,
};

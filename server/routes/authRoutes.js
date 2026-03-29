'use strict';
const express = require('express');
const passport = require('passport');
const router = express.Router();

const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  validate,
  registerRules,
  loginRules,
  verifyEmailRules,
  forgotPasswordRules,
  resetPasswordRules,
} = require('../middleware/validation');

// Apply rate limiter to all auth routes
router.use(authLimiter);

// ── Public routes ─────────────────────────────────────────────────────────────
router.post('/register', registerRules, validate, authController.register);
router.post('/verify-email', verifyEmailRules, validate, authController.verifyEmail);
router.post('/resend-otp', forgotPasswordRules, validate, authController.resendOTP);
router.post('/login', loginRules, validate, authController.login);
router.post('/refresh', authController.refresh);
router.post('/forgot-password', forgotPasswordRules, validate, authController.forgotPassword);
router.post('/reset-password', resetPasswordRules, validate, authController.resetPassword);

// ── Google OAuth ──────────────────────────────────────────────────────────────
// session:true on the initial redirect so Passport can store OAuth state
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);
// After callback, JWT cookies are set and session is no longer needed
router.get(
  '/google/callback',
  passport.authenticate('google', { failureRedirect: `${process.env.FRONTEND_URL}/login?error=google_failed`, session: false }),
  authController.googleCallback
);

// ── Protected routes ──────────────────────────────────────────────────────────
router.post('/logout', protect, authController.logout);
router.get('/me', protect, authController.getMe);

module.exports = router;

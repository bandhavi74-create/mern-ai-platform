'use strict';
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../config/env');

const SALT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    // ── Identity ────────────────────────────────────────────────────────────
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      minlength: [2, 'First name must be at least 2 characters'],
      maxlength: [50, 'First name must not exceed 50 characters'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      minlength: [2, 'Last name must be at least 2 characters'],
      maxlength: [50, 'Last name must not exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },

    // ── Auth ─────────────────────────────────────────────────────────────────
    password: {
      type: String,
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // never returned in queries by default
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },
    googleId: {
      type: String,
      sparse: true, // allows null/undefined + unique for set values
    },
    profilePicture: {
      type: String,
      default: '',
    },

    // ── Roles & Status ────────────────────────────────────────────────────────
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    // ── Token Storage ─────────────────────────────────────────────────────────
    refreshToken: {
      type: String,
      select: false,
    },

    // ── Email Verification OTP ────────────────────────────────────────────────
    verificationOTP: {
      type: String,
      select: false,
    },
    verificationOTPExpires: {
      type: Date,
      select: false,
    },

    // ── Password Reset ────────────────────────────────────────────────────────
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
    },

    // ── Activity ───────────────────────────────────────────────────────────────
    lastLogin: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
// email and googleId indexes are declared inline (unique/sparse on the field)
// Only add compound/extra indexes here to avoid Mongoose duplicate-index warnings
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ lastLogin: -1 });

// ── Pre-save: hash password if modified ──────────────────────────────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  try {
    this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
    next();
  } catch (err) {
    next(err);
  }
});

// ── Instance Methods ──────────────────────────────────────────────────────────

/**
 * Compare a plain-text candidate password against the stored hash.
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Generate a signed JWT access token (24h).
 * Payload contains only userId, email, and role — no sensitive data.
 */
userSchema.methods.generateJWT = function () {
  return jwt.sign(
    { userId: this._id, email: this.email, role: this.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
};

/**
 * Generate a signed JWT refresh token (7d) — stored hashed in DB.
 */
userSchema.methods.generateRefreshToken = function () {
  return jwt.sign(
    { userId: this._id },
    env.jwt.refreshSecret,
    { expiresIn: env.jwt.refreshExpiresIn }
  );
};

/**
 * Hash and store the refresh token on the document.
 */
userSchema.methods.setRefreshToken = async function (token) {
  this.refreshToken = await bcrypt.hash(token, 10);
};

/**
 * Generate a 6-digit numeric OTP and set its 10-minute expiry.
 * Returns the plain OTP (to be emailed).
 */
userSchema.methods.generateOTP = function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.verificationOTP = otp;
  this.verificationOTPExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 min
  return otp;
};

/**
 * Generate a password reset token (crypto hex, 1-hour expiry).
 * Returns the raw token (to be emailed in a link).
 */
userSchema.methods.generatePasswordResetToken = function () {
  const rawToken = crypto.randomBytes(32).toString('hex');
  // Store hashed version
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(rawToken)
    .digest('hex');
  this.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  return rawToken;
};

/**
 * RBAC helper — check if this user can perform a given action.
 * Extend the permission map as needed.
 */
userSchema.methods.can = function (action) {
  const permissions = {
    admin: [
      'manage_users',
      'view_analytics',
      'upload_files',
      'manage_files',
      'view_admin_dashboard',
    ],
    user: ['view_own_profile', 'edit_own_profile'],
  };
  return (permissions[this.role] || []).includes(action);
};

/**
 * toJSON — removes all sensitive fields before serialization.
 */
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.verificationOTP;
  delete obj.verificationOTPExpires;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  return obj;
};

const User = mongoose.model('User', userSchema);
module.exports = User;

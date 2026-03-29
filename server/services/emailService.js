'use strict';
const nodemailer = require('nodemailer');
const env = require('../config/env');

// ── Transporter ───────────────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: env.email.host,
  port: env.email.port,
  auth: {
    user: env.email.user,
    pass: env.email.pass,
  },
});

// ── Helpers ───────────────────────────────────────────────────────────────────
const baseEmailOptions = (to, subject) => ({
  from: `"MERN AI Platform" <${env.email.from}>`,
  to,
  subject,
});

// ── Public Functions ──────────────────────────────────────────────────────────

/**
 * Send a 6-digit OTP email for account verification.
 * @param {string} to - Recipient email address
 * @param {string} otp - 6-digit OTP code
 * @param {string} firstName - User's first name for personalisation
 */
const sendOTPEmail = async (to, otp, firstName) => {
  const mailOptions = {
    ...baseEmailOptions(to, 'Verify Your Email — MERN AI Platform'),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Verify Your Email Address</h2>
        <p>Hi ${firstName},</p>
        <p>Thank you for registering. Use the OTP below to verify your email address.</p>
        <div style="
          background: #f1f5f9;
          border-radius: 8px;
          padding: 20px;
          text-align: center;
          margin: 24px 0;
        ">
          <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #1e3a8a;">
            ${otp}
          </span>
        </div>
        <p style="color: #64748b; font-size: 14px;">
          This OTP expires in <strong>10 minutes</strong> and can only be used once.
        </p>
        <p style="color: #64748b; font-size: 14px;">
          If you did not create an account, you can safely ignore this email.
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

/**
 * Send a password reset link email.
 * @param {string} to - Recipient email address
 * @param {string} resetToken - Raw (unhashed) reset token
 * @param {string} firstName - User's first name
 */
const sendPasswordResetEmail = async (to, resetToken, firstName) => {
  const resetUrl = `${env.frontendUrl}/reset-password?token=${resetToken}`;

  const mailOptions = {
    ...baseEmailOptions(to, 'Reset Your Password — MERN AI Platform'),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Reset Your Password</h2>
        <p>Hi ${firstName},</p>
        <p>We received a request to reset the password for your account. Click the button below to set a new password.</p>
        <div style="text-align: center; margin: 32px 0;">
          <a href="${resetUrl}" style="
            background: #2563eb;
            color: white;
            padding: 12px 28px;
            border-radius: 6px;
            text-decoration: none;
            font-weight: bold;
            font-size: 16px;
          ">Reset Password</a>
        </div>
        <p style="color: #64748b; font-size: 14px;">
          This link expires in <strong>1 hour</strong>.
        </p>
        <p style="color: #64748b; font-size: 14px;">
          If you did not request a password reset, please ignore this email. Your password will remain unchanged.
        </p>
        <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">
          Or copy and paste this URL into your browser:<br/>
          <a href="${resetUrl}" style="color: #3b82f6;">${resetUrl}</a>
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = { sendOTPEmail, sendPasswordResetEmail };

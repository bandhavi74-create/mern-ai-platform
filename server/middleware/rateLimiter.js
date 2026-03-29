'use strict';
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

/**
 * Auth rate limiter — applied to all /api/auth/* routes.
 * Max 10 requests per 15 minutes per IP.
 */
const authLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests from this IP. Please try again later.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  // Only count failed requests — successful logins/registers don't count toward limit
  skipSuccessfulRequests: true,
  // Skip Google OAuth redirect routes — they are not brute-force targets
  skip: (req) => req.path.startsWith('/google'),
});

/**
 * General API rate limiter — applied globally as a baseline.
 * Max 200 requests per 15 minutes per IP.
 */
const generalLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests. Please slow down.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

module.exports = { authLimiter, generalLimiter };

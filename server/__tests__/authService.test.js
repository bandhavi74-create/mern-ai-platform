'use strict';

// ── Mock all external modules before requiring authService ─────────────────
jest.mock('../models/User');
jest.mock('../services/emailService');
jest.mock('bcryptjs');
jest.mock('jsonwebtoken');
jest.mock('../config/env', () => ({
  jwt: {
    secret: 'test-secret-that-is-long-enough-32chars',
    refreshSecret: 'refresh-secret-32-characters-long',
    expiresIn: '24h',
    refreshExpiresIn: '7d',
  },
  nodeEnv: 'test',
  frontendUrl: 'http://localhost:5173',
}));

const bcrypt        = require('bcryptjs');
const User          = require('../models/User');
const emailService  = require('../services/emailService');
const authService   = require('../services/authService');

// ── Helpers ────────────────────────────────────────────────────────────────
const buildUser = (overrides = {}) => ({
  _id: 'uid1',
  firstName: 'Jane',
  lastName: 'Doe',
  email: 'jane@example.com',
  role: 'user',
  isActive: true,
  isEmailVerified: false,
  authProvider: 'local',
  verificationOTP: '123456',
  verificationOTPExpires: new Date(Date.now() + 10 * 60 * 1000),
  comparePassword: jest.fn(),
  generateJWT: jest.fn().mockReturnValue('access.token'),
  generateRefreshToken: jest.fn().mockReturnValue('refresh.token'),
  setRefreshToken: jest.fn().mockResolvedValue(undefined),
  generateOTP: jest.fn().mockReturnValue('654321'),
  generatePasswordResetToken: jest.fn().mockReturnValue('raw-reset-token'),
  save: jest.fn().mockResolvedValue(undefined),
  ...overrides,
});

// ── register ───────────────────────────────────────────────────────────────
describe('authService.register', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws 409 if email already exists', async () => {
    User.findOne = jest.fn().mockResolvedValue(buildUser());

    await expect(
      authService.register({ firstName: 'A', lastName: 'B', email: 'jane@example.com', password: 'Pass1word!' })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('creates a new user and sends OTP email', async () => {
    User.findOne = jest.fn().mockResolvedValue(null);

    const savedUser = buildUser();
    // Simulate "new User(...)" by mocking the constructor return
    User.mockImplementation(() => savedUser);

    emailService.sendOTPEmail = jest.fn().mockResolvedValue(undefined);

    const result = await authService.register({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      password: 'Pass1word!',
    });

    expect(savedUser.generateOTP).toHaveBeenCalled();
    expect(savedUser.save).toHaveBeenCalled();
    expect(emailService.sendOTPEmail).toHaveBeenCalledWith('jane@example.com', '654321', 'Jane');
    expect(result).toBe(savedUser);
  });
});

// ── verifyEmail ────────────────────────────────────────────────────────────
describe('authService.verifyEmail', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws 400 for invalid OTP', async () => {
    User.findOne = jest.fn().mockReturnValue({
      select: jest.fn().mockResolvedValue(buildUser({ verificationOTP: '999999' })),
    });

    await expect(authService.verifyEmail('jane@example.com', '000000')).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('throws 400 for expired OTP', async () => {
    User.findOne = jest.fn().mockReturnValue({
      select: jest.fn().mockResolvedValue(
        buildUser({ verificationOTPExpires: new Date(Date.now() - 1000) })
      ),
    });

    await expect(authService.verifyEmail('jane@example.com', '123456')).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('marks email as verified and clears OTP', async () => {
    const user = buildUser();
    User.findOne = jest.fn().mockReturnValue({
      select: jest.fn().mockResolvedValue(user),
    });

    await authService.verifyEmail('jane@example.com', '123456');

    expect(user.isEmailVerified).toBe(true);
    expect(user.verificationOTP).toBeUndefined();
    expect(user.save).toHaveBeenCalled();
  });
});

// ── login ──────────────────────────────────────────────────────────────────
describe('authService.login', () => {
  const mockRes = () => {
    const res = {};
    res.cookie = jest.fn().mockReturnValue(res);
    return res;
  };

  beforeEach(() => jest.clearAllMocks());

  it('throws 401 when user not found (still does a dummy bcrypt compare)', async () => {
    User.findOne = jest.fn().mockReturnValue({
      select: jest.fn().mockResolvedValue(null),
    });
    bcrypt.compare = jest.fn().mockResolvedValue(false);

    await expect(authService.login('bad@example.com', 'pass', mockRes())).rejects.toMatchObject({
      statusCode: 401,
    });
    // Dummy compare should still be called (timing attack prevention)
    expect(bcrypt.compare).toHaveBeenCalled();
  });

  it('throws 401 when password is wrong', async () => {
    const user = buildUser({ isEmailVerified: true });
    user.comparePassword = jest.fn().mockResolvedValue(false);
    User.findOne = jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    await expect(authService.login('jane@example.com', 'wrong', mockRes())).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it('throws 403 when email is not verified', async () => {
    const user = buildUser({ isEmailVerified: false });
    user.comparePassword = jest.fn().mockResolvedValue(true);
    User.findOne = jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    await expect(authService.login('jane@example.com', 'Pass1!', mockRes())).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('throws 403 when account is deactivated', async () => {
    const user = buildUser({ isEmailVerified: true, isActive: false });
    user.comparePassword = jest.fn().mockResolvedValue(true);
    User.findOne = jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    await expect(authService.login('jane@example.com', 'Pass1!', mockRes())).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it('sets cookies and returns user on valid credentials', async () => {
    const user = buildUser({ isEmailVerified: true });
    user.comparePassword       = jest.fn().mockResolvedValue(true);
    user.generateJWT           = jest.fn().mockReturnValue('access.tok');
    user.generateRefreshToken  = jest.fn().mockReturnValue('refresh.tok');
    user.setRefreshToken       = jest.fn().mockResolvedValue(undefined);
    user.save                  = jest.fn().mockResolvedValue(undefined);
    User.findOne = jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    const res = mockRes();
    const result = await authService.login('jane@example.com', 'Pass1!', res);

    expect(res.cookie).toHaveBeenCalledWith('accessToken', 'access.tok', expect.any(Object));
    expect(res.cookie).toHaveBeenCalledWith('refreshToken', 'refresh.tok', expect.any(Object));
    expect(result).toBe(user);
  });
});

// ── forgotPassword ─────────────────────────────────────────────────────────
describe('authService.forgotPassword', () => {
  beforeEach(() => jest.clearAllMocks());

  it('resolves silently even if no user found (no email enumeration)', async () => {
    User.findOne = jest.fn().mockResolvedValue(null);
    emailService.sendPasswordResetEmail = jest.fn();

    await expect(authService.forgotPassword('nobody@example.com')).resolves.toBeUndefined();
    expect(emailService.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('sends reset email if user exists', async () => {
    const user = buildUser();
    User.findOne = jest.fn().mockResolvedValue(user);
    emailService.sendPasswordResetEmail = jest.fn().mockResolvedValue(undefined);

    await authService.forgotPassword('jane@example.com');

    expect(user.generatePasswordResetToken).toHaveBeenCalled();
    expect(user.save).toHaveBeenCalled();
    expect(emailService.sendPasswordResetEmail).toHaveBeenCalledWith(
      'jane@example.com',
      'raw-reset-token',
      'Jane'
    );
  });
});

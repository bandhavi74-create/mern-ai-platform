'use strict';

// ── Auth middleware ────────────────────────────────────────────────────────
jest.mock('jsonwebtoken');
jest.mock('../models/User');
jest.mock('../config/env', () => ({
  jwt: { secret: 'test-secret-that-is-long-enough-32chars', refreshSecret: 'refresh-secret-32-characters-long' },
  nodeEnv: 'test',
}));

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

// Helpers
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json   = jest.fn().mockReturnValue(res);
  return res;
};

const mockReq = (cookies = {}) => ({ cookies });

describe('protect middleware', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 NO_TOKEN when no cookie', async () => {
    const req  = mockReq({});
    const res  = mockRes();
    const next = jest.fn();

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'NO_TOKEN' }));
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 TOKEN_EXPIRED when jwt throws TokenExpiredError', async () => {
    const err = new Error('jwt expired');
    err.name = 'TokenExpiredError';
    jwt.verify.mockImplementation(() => { throw err; });

    const req  = mockReq({ accessToken: 'expired.token' });
    const res  = mockRes();
    const next = jest.fn();

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'TOKEN_EXPIRED' }));
  });

  it('returns 401 TOKEN_INVALID when jwt throws JsonWebTokenError', async () => {
    const err = new Error('invalid');
    err.name = 'JsonWebTokenError';
    jwt.verify.mockImplementation(() => { throw err; });

    const req  = mockReq({ accessToken: 'bad.token' });
    const res  = mockRes();

    await protect(req, res, jest.fn());
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'TOKEN_INVALID' }));
  });

  it('returns 401 USER_NOT_FOUND when no user in DB', async () => {
    jwt.verify.mockReturnValue({ userId: 'someId' });
    User.findById = jest.fn().mockResolvedValue(null);

    const req  = mockReq({ accessToken: 'valid.token' });
    const res  = mockRes();

    await protect(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'USER_NOT_FOUND' }));
  });

  it('returns 403 ACCOUNT_DEACTIVATED for inactive user', async () => {
    jwt.verify.mockReturnValue({ userId: 'someId' });
    User.findById = jest.fn().mockResolvedValue({ isActive: false });

    const req  = mockReq({ accessToken: 'valid.token' });
    const res  = mockRes();

    await protect(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'ACCOUNT_DEACTIVATED' }));
  });

  it('calls next() and attaches user on valid token', async () => {
    const fakeUser = { _id: '123', isActive: true, role: 'user' };
    jwt.verify.mockReturnValue({ userId: '123' });
    User.findById = jest.fn().mockResolvedValue(fakeUser);

    const req  = mockReq({ accessToken: 'valid.token' });
    const res  = mockRes();
    const next = jest.fn();

    await protect(req, res, next);
    expect(next).toHaveBeenCalledWith();
    expect(req.user).toBe(fakeUser);
  });
});

// ── RBAC middleware ────────────────────────────────────────────────────────
describe('requireRole middleware', () => {
  it('returns 403 FORBIDDEN when role does not match', () => {
    const req  = { user: { role: 'user' } };
    const res  = mockRes();
    const next = jest.fn();

    requireRole('admin')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'FORBIDDEN' }));
    expect(next).not.toHaveBeenCalled();
  });

  it('calls next() when role matches', () => {
    const req  = { user: { role: 'admin' } };
    const res  = mockRes();
    const next = jest.fn();

    requireRole('admin')(req, res, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('calls next() when user has one of multiple allowed roles', () => {
    const req  = { user: { role: 'admin' } };
    const next = jest.fn();

    requireRole('user', 'admin')(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith();
  });
});

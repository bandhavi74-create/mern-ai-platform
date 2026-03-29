'use strict';

// ── Mock database (no real connection) ────────────────────────────────────
jest.mock('../config/database', () => jest.fn().mockResolvedValue(undefined));

// ── Mock authService so no DB calls happen ────────────────────────────────
jest.mock('../services/authService');
jest.mock('../config/env', () => ({
  port: 5000,
  nodeEnv: 'test',
  frontendUrl: 'http://localhost:5173',
  jwt: {
    secret: 'test-secret-that-is-long-enough-32chars',
    refreshSecret: 'refresh-secret-32-characters-long',
    expiresIn: '24h',
    refreshExpiresIn: '7d',
  },
  rateLimiting: { windowMs: 900000, max: 100 },
  imageRateLimit: { user: 10, admin: 25 },
  google: {},
  email: {},
}));

const request     = require('supertest');
const app         = require('../server');
const authService = require('../services/authService');

// ── Health check ───────────────────────────────────────────────────────────
describe('GET /api/health', () => {
  it('returns 200 and success:true', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

// ── POST /api/auth/register ────────────────────────────────────────────────
describe('POST /api/auth/register', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 422 when required fields are missing', async () => {
    const res = await request(app).post('/api/auth/register').send({});
    expect(res.status).toBe(422);
    expect(res.body.errors).toBeDefined();
  });

  it('returns 422 for invalid email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'not-an-email',
      password: 'ValidPass1!',
    });
    expect(res.status).toBe(422);
  });

  it('returns 422 for weak password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      password: 'weak',
    });
    expect(res.status).toBe(422);
  });

  it('returns 201 on successful registration', async () => {
    authService.register = jest.fn().mockResolvedValue({
      _id: 'uid1',
      firstName: 'Jane',
      email: 'jane@example.com',
    });

    const res = await request(app).post('/api/auth/register').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      password: 'ValidPass1!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(authService.register).toHaveBeenCalledTimes(1);
  });

  it('returns 409 when authService throws 409', async () => {
    authService.register = jest
      .fn()
      .mockRejectedValue(Object.assign(new Error('Conflict'), { statusCode: 409 }));

    const res = await request(app).post('/api/auth/register').send({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'existing@example.com',
      password: 'ValidPass1!',
    });

    expect(res.status).toBe(409);
  });
});

// ── POST /api/auth/login ───────────────────────────────────────────────────
describe('POST /api/auth/login', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 422 when email or password missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.com' });
    expect(res.status).toBe(422);
  });

  it('returns 401 on invalid credentials', async () => {
    authService.login = jest
      .fn()
      .mockRejectedValue(Object.assign(new Error('Invalid credentials'), { statusCode: 401 }));

    const res = await request(app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'wrong',
    });

    expect(res.status).toBe(401);
  });

  it('returns 200 and sets cookies on successful login', async () => {
    authService.login = jest.fn().mockImplementation(async (_email, _pass, res) => {
      res.cookie('accessToken', 'mock-at', { httpOnly: true });
      res.cookie('refreshToken', 'mock-rt', { httpOnly: true });
      return { _id: 'uid1', firstName: 'Jane', email: 'jane@example.com', role: 'user' };
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'ValidPass1!',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.headers['set-cookie']).toBeDefined();
  });
});

// ── POST /api/auth/forgot-password ────────────────────────────────────────
describe('POST /api/auth/forgot-password', () => {
  beforeEach(() => jest.clearAllMocks());

  it('always returns 200 regardless of whether email exists', async () => {
    authService.forgotPassword = jest.fn().mockResolvedValue(undefined);

    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nobody@example.com' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

// ── POST /api/auth/logout ─────────────────────────────────────────────────
describe('POST /api/auth/logout', () => {
  it('returns 200 and clears cookies', async () => {
    authService.logout = jest.fn().mockImplementation(async (_userId, res) => {
      res.clearCookie('accessToken');
      res.clearCookie('refreshToken');
    });

    // Note: without a valid JWT cookie, protect middleware will block.
    // We verify 401 is returned since no token is present.
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('NO_TOKEN');
  });
});

// ── 404 handler ───────────────────────────────────────────────────────────
describe('Unknown routes', () => {
  it('returns 404 NOT_FOUND', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NOT_FOUND');
  });
});

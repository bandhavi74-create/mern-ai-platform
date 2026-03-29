'use strict';

jest.mock('../config/database', () => jest.fn().mockResolvedValue(undefined));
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

jest.mock('jsonwebtoken');
jest.mock('../models/User');

const request = require('supertest');
const jwt     = require('jsonwebtoken');
const User    = require('../models/User');
const app     = require('../server');

// ── Admin stub ─────────────────────────────────────────────────────────────
const adminUser = {
  _id: { toString: () => 'adminId' },
  firstName: 'Admin',
  lastName:  'Test',
  email:     'admin@example.com',
  role:      'admin',
  isActive:  true,
};

// ── Auth setup helpers ─────────────────────────────────────────────────────
const asAdmin = () => {
  jwt.verify.mockReturnValue({ userId: 'adminId' });
  User.findById = jest.fn().mockResolvedValue(adminUser);
};

const asUser = () => {
  jwt.verify.mockReturnValue({ userId: 'userId' });
  User.findById = jest.fn().mockResolvedValue({
    ...adminUser,
    _id: { toString: () => 'userId' },
    role: 'user',
  });
};

// Helper to build a chainable find mock
const findChain = (result) => ({
  sort:  jest.fn().mockReturnThis(),
  skip:  jest.fn().mockReturnThis(),
  limit: jest.fn().mockResolvedValue(result),
});

// ── GET /api/admin/users ──────────────────────────────────────────────────
describe('GET /api/admin/users', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    const res = await request(app).get('/api/admin/users');
    expect(res.status).toBe(401);
  });

  it('returns 403 for regular user', async () => {
    asUser();
    const res = await request(app)
      .get('/api/admin/users')
      .set('Cookie', 'accessToken=dummy');
    expect(res.status).toBe(403);
  });

  it('returns 200 with paginated users for admin', async () => {
    asAdmin();
    User.find = jest.fn().mockReturnValue(findChain([adminUser]));
    User.countDocuments = jest.fn().mockResolvedValue(1);

    const res = await request(app)
      .get('/api/admin/users')
      .set('Cookie', 'accessToken=dummy');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.users)).toBe(true);
    expect(res.body.data.pagination.total).toBe(1);
  });
});

// ── GET /api/admin/analytics ──────────────────────────────────────────────
describe('GET /api/admin/analytics', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    const res = await request(app).get('/api/admin/analytics');
    expect(res.status).toBe(401);
  });

  it('returns analytics data for admin', async () => {
    asAdmin();
    User.countDocuments = jest.fn().mockResolvedValue(5);

    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Cookie', 'accessToken=dummy');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      totalUsers: 5,
      activeUsers: 5,
    });
  });
});

// ── PUT /api/admin/users/:id/role ─────────────────────────────────────────
describe('PUT /api/admin/users/:id/role', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 403 for regular user', async () => {
    asUser();
    const res = await request(app)
      .put('/api/admin/users/targetId/role')
      .set('Cookie', 'accessToken=dummy')
      .send({ role: 'admin' });
    expect(res.status).toBe(403);
  });

  it('returns 200 when admin updates a different user role', async () => {
    asAdmin();
    const updatedUser = { ...adminUser, _id: 'targetId', role: 'admin' };
    User.findByIdAndUpdate = jest.fn().mockResolvedValue(updatedUser);

    const res = await request(app)
      .put('/api/admin/users/targetId/role')
      .set('Cookie', 'accessToken=dummy')
      .send({ role: 'admin' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns 403 when admin tries to modify their own role', async () => {
    asAdmin();
    const res = await request(app)
      .put('/api/admin/users/adminId/role')
      .set('Cookie', 'accessToken=dummy')
      .send({ role: 'user' });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('SELF_ROLE_CHANGE');
  });
});

// ── DELETE /api/admin/users/:id ───────────────────────────────────────────
describe('DELETE /api/admin/users/:id', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 403 for regular user', async () => {
    asUser();
    const res = await request(app)
      .delete('/api/admin/users/target')
      .set('Cookie', 'accessToken=dummy');
    expect(res.status).toBe(403);
  });

  it('returns 200 when admin deletes a different user', async () => {
    asAdmin();
    User.findByIdAndDelete = jest.fn().mockResolvedValue(adminUser);

    const res = await request(app)
      .delete('/api/admin/users/targetId')
      .set('Cookie', 'accessToken=dummy');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns 403 when admin tries to delete themselves', async () => {
    asAdmin();
    const res = await request(app)
      .delete('/api/admin/users/adminId')
      .set('Cookie', 'accessToken=dummy');

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('SELF_DELETE');
  });
});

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

// ── Mock JWT + User so protect middleware can be sidestepped ───────────────
jest.mock('jsonwebtoken');
jest.mock('../models/User');

const request      = require('supertest');
const jwt          = require('jsonwebtoken');
const User         = require('../models/User');
const app          = require('../server');
const adminService = require('../services/adminService');

const adminUser = {
  _id: 'adminId',
  firstName: 'Admin',
  lastName: 'User',
  email: 'admin@example.com',
  role: 'admin',
  isActive: true,
};

// Simulate a valid admin JWT cookie
const withAdminCookie = () => {
  jwt.verify.mockReturnValue({ userId: 'adminId' });
  User.findById = jest.fn().mockResolvedValue(adminUser);
};

// Simulate a valid user JWT cookie (non-admin)
const withUserCookie = () => {
  jwt.verify.mockReturnValue({ userId: 'userId' });
  User.findById = jest.fn().mockResolvedValue({
    ...adminUser,
    _id: 'userId',
    role: 'user',
  });
};

describe('GET /api/admin/users', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    const res = await request(app).get('/api/admin/users');
    expect(res.status).toBe(401);
  });

  it('returns 403 when authenticated as regular user', async () => {
    withUserCookie();
    const res = await request(app)
      .get('/api/admin/users')
      .set('Cookie', 'accessToken=dummy');
    expect(res.status).toBe(403);
  });

  it('returns 200 with paginated users when authenticated as admin', async () => {
    withAdminCookie();
    adminService.listUsers = jest.fn().mockResolvedValue({
      users: [adminUser],
      total: 1,
      page: 1,
      pages: 1,
    });

    const res = await request(app)
      .get('/api/admin/users')
      .set('Cookie', 'accessToken=dummy');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.users)).toBe(true);
  });
});

describe('GET /api/admin/analytics', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 when not authenticated', async () => {
    const res = await request(app).get('/api/admin/analytics');
    expect(res.status).toBe(401);
  });

  it('returns analytics data for admin', async () => {
    withAdminCookie();
    adminService.getAnalytics = jest.fn().mockResolvedValue({
      totalUsers: 5,
      activeUsers: 4,
      inactiveUsers: 1,
      verifiedUsers: 3,
      adminUsers: 1,
      googleUsers: 2,
      localUsers: 3,
      newUsersThisMonth: 2,
    });

    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Cookie', 'accessToken=dummy');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body).toMatchObject({ totalUsers: 5, adminUsers: 1 });
  });
});

describe('PUT /api/admin/users/:id/role', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 403 for non-admin', async () => {
    withUserCookie();
    const res = await request(app)
      .put('/api/admin/users/someId/role')
      .set('Cookie', 'accessToken=dummy')
      .send({ role: 'admin' });
    expect(res.status).toBe(403);
  });

  it('returns 200 when admin updates role', async () => {
    withAdminCookie();
    adminService.updateUserRole = jest.fn().mockResolvedValue({
      ...adminUser,
      _id: 'targetId',
      role: 'admin',
    });

    const res = await request(app)
      .put('/api/admin/users/targetId/role')
      .set('Cookie', 'accessToken=dummy')
      .send({ role: 'admin' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('DELETE /api/admin/users/:id', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 403 for non-admin', async () => {
    withUserCookie();
    const res = await request(app)
      .delete('/api/admin/users/someId')
      .set('Cookie', 'accessToken=dummy');
    expect(res.status).toBe(403);
  });

  it('returns 200 when admin deletes a user', async () => {
    withAdminCookie();
    adminService.deleteUser = jest.fn().mockResolvedValue(undefined);

    const res = await request(app)
      .delete('/api/admin/users/targetId')
      .set('Cookie', 'accessToken=dummy');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

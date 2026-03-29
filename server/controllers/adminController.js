'use strict';
const User = require('../models/User');
const UploadedFile = require('../models/UploadedFile');
const DocumentChunk = require('../models/DocumentChunk');
const Message = require('../models/Message');

// ── List All Users (paginated) ────────────────────────────────────────────────
const listUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 10);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isActive !== undefined)
      filter.isActive = req.query.isActive === 'true';

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── Update User Role ──────────────────────────────────────────────────────────
const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Admin cannot modify their own role
    if (id === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'You cannot modify your own role.',
        code: 'SELF_ROLE_CHANGE',
      });
    }

    if (!['user', 'admin'].includes(role)) {
      return res.status(422).json({
        success: false,
        error: 'Role must be either "user" or "admin".',
        code: 'INVALID_ROLE',
      });
    }

    const user = await User.findByIdAndUpdate(id, { role }, { new: true });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
        code: 'USER_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      message: `User role updated to "${role}".`,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

// ── Toggle User Active Status ─────────────────────────────────────────────────
const toggleUserActive = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (id === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'You cannot deactivate your own account.',
        code: 'SELF_DEACTIVATION',
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
        code: 'USER_NOT_FOUND',
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

// ── Delete User ───────────────────────────────────────────────────────────────
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (id === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'You cannot delete your own account.',
        code: 'SELF_DELETE',
      });
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
        code: 'USER_NOT_FOUND',
      });
    }

    res.json({
      success: true,
      message: 'User deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

// ── Analytics ─────────────────────────────────────────────────────────────────
const getAnalytics = async (req, res, next) => {
  try {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - 7);
    startOfWeek.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      activeUsers,
      adminCount,
      localUsers,
      googleUsers,
      newThisMonth,
      verifiedUsers,
      totalFiles,
      vectorizedFiles,
      totalChunks,
      queriesThisWeek,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ authProvider: 'local' }),
      User.countDocuments({ authProvider: 'google' }),
      User.countDocuments({ createdAt: { $gte: startOfMonth } }),
      User.countDocuments({ isEmailVerified: true }),
      UploadedFile.countDocuments(),
      UploadedFile.countDocuments({ isVectorized: true }),
      DocumentChunk.countDocuments(),
      Message.countDocuments({ role: 'user', createdAt: { $gte: startOfWeek } }),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        adminCount,
        userCount: totalUsers - adminCount,
        byProvider: { local: localUsers, google: googleUsers },
        newThisMonth,
        verifiedUsers,
        files: {
          totalFiles,
          vectorizedFiles,
          totalChunks,
        },
        queries: {
          queriesThisWeek,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listUsers,
  updateUserRole,
  toggleUserActive,
  deleteUser,
  getAnalytics,
};

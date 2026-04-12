'use strict';
const express = require('express');
const router = express.Router();

const adminController = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

// All admin routes require authentication AND admin role
router.use(protect, requireRole('admin'));

router.get('/users', adminController.listUsers);
router.put('/users/:id/role', adminController.updateUserRole);
router.put('/users/:id/active', adminController.toggleUserActive);
router.delete('/users/:id', adminController.deleteUser);
router.get('/analytics', adminController.getAnalytics);
router.get('/images/stats', adminController.getImageStats);

module.exports = router;

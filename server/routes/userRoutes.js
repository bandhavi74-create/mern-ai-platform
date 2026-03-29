'use strict';
const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const {
  validate,
  updateProfileRules,
  changePasswordRules,
} = require('../middleware/validation');

// All user routes require authentication
router.use(protect);

router.get('/profile', userController.getProfile);
router.put('/profile', updateProfileRules, validate, userController.updateProfile);
router.put('/password', changePasswordRules, validate, userController.changePassword);

module.exports = router;

'use strict';
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');
const { analyzeData } = require('../controllers/analysisController');

// Admin-only: analyze uploaded Excel/CSV with a natural language query
router.post('/data', protect, requireRole('admin'), analyzeData);

module.exports = router;

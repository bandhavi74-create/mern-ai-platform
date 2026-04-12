'use strict';
const express = require('express');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');
const { uploadFile, getFileStatus, listFiles, deleteFile } = require('../controllers/fileController');

// Multer storage — store to disk in uploads/
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const randomHex = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomHex}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.docx', '.txt', '.xlsx', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('File type not allowed'), false);
    }
  },
});

// All file routes are admin-only
router.post('/upload', protect, requireRole('admin'), (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      // Handle multer-specific errors with a clean JSON response
      const message = err.code === 'LIMIT_FILE_SIZE'
        ? 'File exceeds 10 MB limit.'
        : err.message || 'File upload error.';
      return res.status(400).json({ success: false, error: message });
    }
    next();
  });
}, uploadFile);
router.get('/', protect, requireRole('admin'), listFiles);
router.get('/:id/status', protect, requireRole('admin'), getFileStatus);
router.delete('/:id', protect, requireRole('admin'), deleteFile);

module.exports = router;

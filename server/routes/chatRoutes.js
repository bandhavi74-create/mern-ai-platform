'use strict';
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createThread,
  listThreads,
  deleteThread,
  sendMessage,
  getMessages,
} = require('../controllers/chatController');

// All chat routes require authentication (any role)
router.post('/threads', protect, createThread);
router.get('/threads', protect, listThreads);
router.delete('/threads/:id', protect, deleteThread);
router.post('/threads/:id/messages', protect, sendMessage);
router.get('/threads/:id/messages', protect, getMessages);

module.exports = router;

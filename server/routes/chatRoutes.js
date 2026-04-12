'use strict';
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createThread,
  listThreads,
  deleteThread,
  updateThread,
  sendMessage,
  getMessages,
  saveImageMessage,
} = require('../controllers/chatController');

// All chat routes require authentication (any role)
router.post('/threads', protect, createThread);
router.get('/threads', protect, listThreads);
router.delete('/threads/:id', protect, deleteThread);
router.patch('/threads/:id', protect, updateThread);
router.post('/threads/:id/messages', protect, sendMessage);
router.post('/threads/:id/messages/image', protect, saveImageMessage);
router.get('/threads/:id/messages', protect, getMessages);

module.exports = router;

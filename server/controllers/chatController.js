'use strict';
const chatService = require('../services/chatService');

// POST /api/chat/threads
const createThread = async (req, res) => {
  try {
    const { firstMessage } = req.body;
    if (!firstMessage || typeof firstMessage !== 'string' || !firstMessage.trim()) {
      return res.status(400).json({ success: false, error: 'firstMessage is required.' });
    }
    const thread = await chatService.createThread(req.user._id, firstMessage.trim());
    res.status(201).json({ success: true, thread });
  } catch (err) {
    console.error('[chatController] createThread:', err);
    res.status(500).json({ success: false, error: 'Failed to create thread.' });
  }
};

// GET /api/chat/threads
const listThreads = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const result = await chatService.listThreads(req.user._id, page, limit);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to list threads.' });
  }
};

// DELETE /api/chat/threads/:id
const deleteThread = async (req, res) => {
  try {
    const deleted = await chatService.deleteThread(req.params.id, req.user._id);
    if (!deleted) return res.status(404).json({ success: false, error: 'Thread not found.' });
    res.json({ success: true, message: 'Thread deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to delete thread.' });
  }
};

// POST /api/chat/threads/:id/messages
const sendMessage = async (req, res) => {
  try {
    const { content, useRAG } = req.body;
    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ success: false, error: 'content is required.' });
    }
    const assistantMsg = await chatService.sendMessage(
      req.params.id,
      req.user._id,
      content.trim(),
      useRAG !== false  // default true
    );
    res.json({ success: true, message: assistantMsg });
  } catch (err) {
    if (err.status === 404) {
      return res.status(404).json({ success: false, error: err.message });
    }
    console.error('[chatController] sendMessage:', err);
    res.status(500).json({ success: false, error: 'Failed to send message.' });
  }
};

// GET /api/chat/threads/:id/messages
const getMessages = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const result = await chatService.getMessages(req.params.id, req.user._id, page, limit);
    if (!result) return res.status(404).json({ success: false, error: 'Thread not found.' });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to get messages.' });
  }
};

module.exports = { createThread, listThreads, deleteThread, sendMessage, getMessages };

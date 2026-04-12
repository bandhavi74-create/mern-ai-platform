'use strict';
const OpenAI = require('openai');
const ChatThread = require('../models/ChatThread');
const Message = require('../models/Message');
const DocumentChunk = require('../models/DocumentChunk');
const ragService = require('./ragService');
const env = require('../config/env');

const openai = new OpenAI({ apiKey: env.openai.apiKey });

const HISTORY_LIMIT = 10;  // last N messages sent as context
const DEFAULT_SYSTEM_PROMPT = `You are a helpful AI assistant. Be concise, accurate, and friendly.
This platform has a built-in image generation feature powered by gpt-image-1. If the user asks you to generate, create, or draw images, let them know they can click the orange image button in the chat input bar, or type /generate, to open the image generation panel.`;


// ── Thread helpers ────────────────────────────────────────────────────────────

const generateTitle = (content) => {
  const words = content.trim().replace(/\s+/g, ' ').slice(0, 60);
  return words.length === content.trim().length ? words : words + '…';
};

const createThread = async (userId, firstMessage) => {
  const title = generateTitle(firstMessage);
  return ChatThread.create({ userId, title });
};

const listThreads = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const [threads, total] = await Promise.all([
    ChatThread.find({ userId, isActive: true })
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ChatThread.countDocuments({ userId, isActive: true }),
  ]);
  return { threads, total, page, pages: Math.ceil(total / limit) };
};

const deleteThread = async (threadId, userId) => {
  const thread = await ChatThread.findOneAndDelete({ _id: threadId, userId });
  if (!thread) return null;
  await Message.deleteMany({ threadId });
  return thread;
};

const updateThread = async (threadId, userId, title) => {
  return ChatThread.findOneAndUpdate(
    { _id: threadId, userId },
    { title: title.slice(0, 100) },
    { new: true }
  );
};

const verifyThreadOwnership = async (threadId, userId) => {
  return ChatThread.findOne({ _id: threadId, userId });
};

// ── Message helpers ───────────────────────────────────────────────────────────

const getMessages = async (threadId, userId, page = 1, limit = 50) => {
  // Verify thread belongs to user
  const thread = await ChatThread.findOne({ _id: threadId, userId });
  if (!thread) return null;

  const skip = (page - 1) * limit;
  const [messages, total] = await Promise.all([
    Message.find({ threadId })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Message.countDocuments({ threadId }),
  ]);
  return { messages, total, page, pages: Math.ceil(total / limit) };
};

const getRecentHistory = async (threadId) => {
  return Message.find({ threadId })
    .sort({ createdAt: -1 })
    .limit(HISTORY_LIMIT)
    .lean()
    .then((msgs) => msgs.reverse());
};

// ── Send message (core) ───────────────────────────────────────────────────────

/**
 * sendMessage
 * @param {string} threadId  - existing thread ID
 * @param {string} userId    - authenticated user ID
 * @param {string} content   - user message text
 * @param {boolean} useRAG   - whether to query document context
 * Returns the saved assistant Message document
 */
const sendMessage = async (threadId, userId, content, useRAG = true) => {
  const startTime = Date.now();

  // 1. Verify thread ownership
  const thread = await ChatThread.findOne({ _id: threadId, userId });
  if (!thread) throw Object.assign(new Error('Thread not found'), { status: 404 });

  // 2. Save user message
  const userMsg = await Message.create({ threadId, userId, role: 'user', content });

  // 3. Get conversation history
  const history = await getRecentHistory(threadId);

  // 4. Optionally run RAG
  let systemPrompt = DEFAULT_SYSTEM_PROMPT;
  let sources = [];
  let usedRAG = false;

  if (useRAG) {
    const ragResult = await ragService.query(content);
    if (ragResult.usedRAG) {
      systemPrompt = ragResult.systemPrompt;
      sources = ragResult.sources;
      usedRAG = true;
    }
  }

  // 5. Build messages array for GPT-3.5-turbo
  const messages = [{ role: 'system', content: systemPrompt }];
  history.forEach((m) => {
    // Skip the user message we just saved (it will be the last entry)
    if (m._id.toString() !== userMsg._id.toString()) {
      messages.push({ role: m.role, content: m.content });
    }
  });
  messages.push({ role: 'user', content });

  // 6. Call GPT-3.5-turbo
  const completion = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages,
  });

  const assistantContent = completion.choices[0].message.content;
  const tokensUsed = completion.usage?.total_tokens || 0;
  const processingTime = Date.now() - startTime;

  // 7. Save assistant message
  const assistantMsg = await Message.create({
    threadId,
    userId,
    role: 'assistant',
    content: assistantContent,
    sources: usedRAG ? sources.map((s) => ({
      filename: s.filename,
      pageNum: s.pageNum,
      score: s.score,
      chunkIndex: s.chunkIndex,
    })) : [],
    metadata: {
      tokens: tokensUsed,
      model: 'gpt-3.5-turbo',
      processingTime,
    },
  });

  // 8. Update thread stats
  await ChatThread.findByIdAndUpdate(threadId, {
    lastMessageAt: new Date(),
    $inc: { messageCount: 2 },
  });

  return assistantMsg;
};

module.exports = { createThread, listThreads, deleteThread, updateThread, verifyThreadOwnership, getMessages, sendMessage };

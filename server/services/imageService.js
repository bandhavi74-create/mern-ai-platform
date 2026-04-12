'use strict';
const OpenAI = require('openai');
const GeneratedImage = require('../models/GeneratedImage');
const env = require('../config/env');

const openai = new OpenAI({ apiKey: env.openai.apiKey });

// Cost per image in USD (gpt-image-1, 1024x1024)
const COSTS = {
  'gpt-image-1': { low: 0.011, medium: 0.042, high: 0.167 },
  'dall-e-2':    { low: 0.02,  medium: 0.02,  high: 0.02  },
};

const calculateCost = (model, quality) => {
  const modelCosts = COSTS[model] || COSTS['gpt-image-1'];
  return modelCosts[quality] || modelCosts.low;
};

// ── Per-user rolling 1-hour rate limit check ──────────────────────────────────
const checkRateLimit = async (userId, isAdmin) => {
  const windowStart = new Date(Date.now() - 60 * 60 * 1000); // 1 hour ago
  const maxImages = isAdmin
    ? env.imageRateLimit.admin
    : env.imageRateLimit.user;

  const count = await GeneratedImage.countDocuments({
    userId,
    createdAt: { $gte: windowStart },
    status: { $in: ['completed', 'generating'] },
  });

  if (count >= maxImages) {
    const err = new Error(
      `Rate limit exceeded. You can generate up to ${maxImages} images per hour.`
    );
    err.statusCode = 429;
    err.code = 'IMAGE_RATE_LIMIT';
    err.remaining = 0;
    err.limit = maxImages;
    throw err;
  }

  return { count, limit: maxImages, remaining: maxImages - count };
};

// ── gpt-image-1 generation with 3× exponential backoff ───────────────────────
const generateWithRetry = async (params, maxRetries = 3) => {
  let lastError;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await openai.images.generate({
        model: 'gpt-image-1',
        prompt: params.prompt,
        n: 1,
        size: params.size || '1024x1024',
        quality: params.quality || 'low',
      });
      return response;
    } catch (err) {
      lastError = err;
      // Retry on rate limit (429) or server errors (5xx)
      const status = err.status || err.response?.status;
      if (attempt < maxRetries - 1 && (status === 429 || status >= 500)) {
        const delay = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
        await new Promise((res) => setTimeout(res, delay));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
};

// ── Generate image ────────────────────────────────────────────────────────────
const generateImage = async ({ userId, prompt, size, quality, threadId, messageId }) => {
  const startTime = Date.now();

  const response = await generateWithRetry({ prompt, size, quality });

  const imageObj = response.data[0];
  const b64 = imageObj.b64_json;
  const mimeType = 'image/png';
  const imageData = `data:${mimeType};base64,${b64}`;
  const fileSize = Math.round((b64.length * 3) / 4); // approximate bytes
  const generationTime = Date.now() - startTime;
  const cost = calculateCost('gpt-image-1', quality || 'low');

  const image = await GeneratedImage.create({
    userId,
    threadId: threadId || null,
    messageId: messageId || null,
    prompt,
    revisedPrompt: '',
    imageData,
    status: 'completed',
    size: size || '1024x1024',
    quality: quality || 'low',
    style: '',
    model: 'gpt-image-1',
    fileSize,
    mimeType,
    generationTime,
    cost,
  });

  return image;
};

// ── gpt-image-1 variation via images.edit ────────────────────────────────────
const createVariation = async ({ userId, sourceImage, prompt, size }) => {
  const startTime = Date.now();

  // gpt-image-1 supports images.edit for variations
  const response = await openai.images.edit({
    model: 'gpt-image-1',
    image: sourceImage,
    prompt: prompt || 'Create a variation of this image',
    n: 1,
    size: size || '1024x1024',
    quality: 'low',
  });

  const imageObj = response.data[0];
  const b64 = imageObj.b64_json;
  const mimeType = 'image/png';
  const imageData = `data:${mimeType};base64,${b64}`;
  const fileSize = Math.round((b64.length * 3) / 4);
  const generationTime = Date.now() - startTime;
  const cost = calculateCost('gpt-image-1', 'low');

  const image = await GeneratedImage.create({
    userId,
    prompt: prompt || 'Variation',
    revisedPrompt: '',
    imageData,
    status: 'completed',
    size: size || '1024x1024',
    quality: 'low',
    style: '',
    model: 'gpt-image-1',
    fileSize,
    mimeType,
    generationTime,
    cost,
  });

  return image;
};

// ── Get user's images ─────────────────────────────────────────────────────────
const listImages = async (userId, { page = 1, limit = 20, status } = {}) => {
  const skip = (page - 1) * limit;
  const filter = { userId };
  if (status) filter.status = status;

  const [images, total] = await Promise.all([
    GeneratedImage.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-imageData'),
    GeneratedImage.countDocuments(filter),
  ]);

  return { images, total, page, limit, totalPages: Math.ceil(total / limit) };
};

// ── Get ALL images (gallery — every user's completed images) ──────────────────
// Excludes imageData for performance; clients fetch per-card via GET /images/:id.
const listAllImages = async ({ page = 1, limit = 20 } = {}) => {
  const skip = (page - 1) * limit;
  const filter = { status: 'completed' };

  const [images, total] = await Promise.all([
    GeneratedImage.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-imageData'),
    GeneratedImage.countDocuments(filter),
  ]);

  return { images, total, page, limit, totalPages: Math.ceil(total / limit) };
};

// ── Get single image (with data) ──────────────────────────────────────────────
const getImageById = async (imageId) => {
  return GeneratedImage.findById(imageId);
};

// ── Delete image ──────────────────────────────────────────────────────────────
const deleteImage = async (imageId) => {
  return GeneratedImage.findByIdAndDelete(imageId);
};

// ── Get generation history / stats for a user ─────────────────────────────────
const getHistory = async (userId) => {
  const [stats] = await GeneratedImage.aggregate([
    { $match: { userId: require('mongoose').Types.ObjectId.createFromHexString(userId.toString()), status: 'completed' } },
    {
      $group: {
        _id: null,
        totalImages: { $sum: 1 },
        totalCost: { $sum: '$cost' },
        avgGenerationTime: { $avg: '$generationTime' },
        totalDownloads: { $sum: '$downloads' },
        totalViews: { $sum: '$views' },
      },
    },
  ]);

  return stats || {
    totalImages: 0,
    totalCost: 0,
    avgGenerationTime: 0,
    totalDownloads: 0,
    totalViews: 0,
  };
};

module.exports = {
  generateImage,
  createVariation,
  listImages,
  listAllImages,
  getImageById,
  deleteImage,
  getHistory,
  checkRateLimit,
  calculateCost,
};

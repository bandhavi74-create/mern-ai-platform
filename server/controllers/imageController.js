'use strict';
const imageService = require('../services/imageService');

// ── Generate Image ────────────────────────────────────────────────────────────
const generateImage = async (req, res, next) => {
  try {
    const { prompt, size, quality, style, threadId, messageId } = req.body;

    if (!prompt || !prompt.trim()) {
      return res.status(422).json({ success: false, error: 'Prompt is required.', code: 'MISSING_PROMPT' });
    }
    if (prompt.length > 4000) {
      return res.status(422).json({ success: false, error: 'Prompt must be 4000 characters or fewer.', code: 'PROMPT_TOO_LONG' });
    }

    const isAdmin = req.user.role === 'admin';
    await imageService.checkRateLimit(req.user._id, isAdmin);

    const image = await imageService.generateImage({
      userId: req.user._id,
      prompt: prompt.trim(),
      size,
      quality,
      style,
      threadId,
      messageId,
    });

    res.status(201).json({ success: true, data: { image } });
  } catch (err) {
    if (err.code === 'IMAGE_RATE_LIMIT') {
      return res.status(429).json({
        success: false,
        error: err.message,
        code: err.code,
        limit: err.limit,
        remaining: err.remaining,
      });
    }
    next(err);
  }
};

// ── List All Images (gallery — all users' completed images) ──────────────────
const listAllImages = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);
    const result = await imageService.listAllImages({ page, limit });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

// ── List Images (user's own gallery) ─────────────────────────────────────────
const listImages = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);
    const { status } = req.query;

    const result = await imageService.listImages(req.user._id, { page, limit, status });

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

// ── Get Single Image (with base64 data + increment views) ─────────────────────
// Any authenticated user can view any image (gallery is shared).
// Ownership is enforced on destructive operations (delete, togglePublic) only.
const getImage = async (req, res, next) => {
  try {
    const image = await imageService.getImageById(req.params.id);
    if (!image) {
      return res.status(404).json({ success: false, error: 'Image not found.', code: 'NOT_FOUND' });
    }

    // Increment views
    image.views += 1;
    await image.save();

    res.json({ success: true, data: { image } });
  } catch (err) {
    next(err);
  }
};

// ── Download Image (increment downloads, serve as file) ──────────────────────
const downloadImage = async (req, res, next) => {
  try {
    const image = await imageService.getImageById(req.params.id);
    if (!image) {
      return res.status(404).json({ success: false, error: 'Image not found.', code: 'NOT_FOUND' });
    }

    if (image.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Access denied.', code: 'FORBIDDEN' });
    }

    if (!image.imageData) {
      return res.status(404).json({ success: false, error: 'Image data not available.', code: 'NO_DATA' });
    }

    // Increment downloads
    image.downloads += 1;
    await image.save();

    // Strip the data URI prefix to get raw base64
    const base64Data = image.imageData.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    const filename = `generated-${image._id}.png`;
    res.set({
      'Content-Type': image.mimeType || 'image/png',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length,
    });
    res.send(buffer);
  } catch (err) {
    next(err);
  }
};

// ── Delete Image ──────────────────────────────────────────────────────────────
const deleteImage = async (req, res, next) => {
  try {
    const image = await imageService.getImageById(req.params.id);
    if (!image) {
      return res.status(404).json({ success: false, error: 'Image not found.', code: 'NOT_FOUND' });
    }

    // Only owner or admin can delete
    if (image.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Access denied.', code: 'FORBIDDEN' });
    }

    await imageService.deleteImage(req.params.id);
    res.json({ success: true, message: 'Image deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// ── Toggle isPublic ───────────────────────────────────────────────────────────
const togglePublic = async (req, res, next) => {
  try {
    const image = await imageService.getImageById(req.params.id);
    if (!image) {
      return res.status(404).json({ success: false, error: 'Image not found.', code: 'NOT_FOUND' });
    }
    if (image.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Access denied.', code: 'FORBIDDEN' });
    }

    image.isPublic = !image.isPublic;
    await image.save();

    res.json({ success: true, data: { isPublic: image.isPublic } });
  } catch (err) {
    next(err);
  }
};

// ── Get History / Stats for the authenticated user ────────────────────────────
const getHistory = async (req, res, next) => {
  try {
    const stats = await imageService.getHistory(req.user._id);
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
};

// ── Create Variation (DALL-E 2) ───────────────────────────────────────────────
const createVariation = async (req, res, next) => {
  try {
    const image = await imageService.getImageById(req.params.id);
    if (!image) {
      return res.status(404).json({ success: false, error: 'Image not found.', code: 'NOT_FOUND' });
    }
    if (image.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Access denied.', code: 'FORBIDDEN' });
    }
    if (!image.imageData) {
      return res.status(400).json({ success: false, error: 'No image data available for variation.', code: 'NO_DATA' });
    }

    const isAdmin = req.user.role === 'admin';
    await imageService.checkRateLimit(req.user._id, isAdmin);

    // Convert base64 data URI to Buffer for OpenAI API
    const base64Data = image.imageData.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    // OpenAI SDK expects a File-like object; we pass a Blob
    const { Blob } = require('buffer');
    const blob = new Blob([buffer], { type: 'image/png' });
    // Attach filename property (required by OpenAI SDK)
    const fileObj = Object.assign(blob, { name: 'image.png' });

    const variation = await imageService.createVariation({
      userId: req.user._id,
      sourceImage: fileObj,
      prompt: req.body.prompt || `Variation of: ${image.prompt}`,
      size: image.size,
    });

    res.status(201).json({ success: true, data: { image: variation } });
  } catch (err) {
    if (err.code === 'IMAGE_RATE_LIMIT') {
      return res.status(429).json({
        success: false,
        error: err.message,
        code: err.code,
        limit: err.limit,
        remaining: err.remaining,
      });
    }
    next(err);
  }
};

module.exports = {
  generateImage,
  listImages,
  listAllImages,
  getImage,
  downloadImage,
  deleteImage,
  togglePublic,
  getHistory,
  createVariation,
};

'use strict';
const express = require('express');
const router = express.Router();

const imageController = require('../controllers/imageController');
const { protect } = require('../middleware/auth');

// All image routes require authentication
router.use(protect);

// POST /api/images/generate
router.post('/generate', imageController.generateImage);

// GET /api/images — list user's own images (no base64)
router.get('/', imageController.listImages);

// GET /api/images/all — all users' completed images (gallery)
router.get('/all', imageController.listAllImages);

// GET /api/images/history — generation stats for the current user
router.get('/history', imageController.getHistory);

// GET /api/images/:id — single image with base64 + increment views
router.get('/:id', imageController.getImage);

// GET /api/images/:id/download — download as PNG file
router.get('/:id/download', imageController.downloadImage);

// DELETE /api/images/:id
router.delete('/:id', imageController.deleteImage);

// PUT /api/images/:id/public — toggle isPublic
router.put('/:id/public', imageController.togglePublic);

// POST /api/images/:id/variations — DALL-E 2 variation
router.post('/:id/variations', imageController.createVariation);

module.exports = router;

'use strict';
const mongoose = require('mongoose');

const generatedImageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    threadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatThread',
      default: null,
    },
    messageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    prompt: {
      type: String,
      required: true,
      maxlength: 4000,
    },
    revisedPrompt: {
      type: String,
      default: '',
    },
    // Base64 data URI: "data:image/png;base64,..."
    imageData: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['generating', 'completed', 'failed'],
      default: 'generating',
    },
    size: {
      type: String,
      enum: ['1024x1024', '1536x1024', '1024x1536', 'auto'],
      default: '1024x1024',
    },
    quality: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'low',
    },
    style: {
      type: String,
      default: '',
    },
    model: {
      type: String,
      default: 'gpt-image-1',
    },
    // Approximate file size in bytes
    fileSize: {
      type: Number,
      default: 0,
    },
    mimeType: {
      type: String,
      default: 'image/png',
    },
    // Time taken to generate in milliseconds
    generationTime: {
      type: Number,
      default: 0,
    },
    // Cost in USD
    cost: {
      type: Number,
      default: 0,
    },
    downloads: {
      type: Number,
      default: 0,
    },
    views: {
      type: Number,
      default: 0,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

generatedImageSchema.index({ userId: 1 });
generatedImageSchema.index({ threadId: 1 });
generatedImageSchema.index({ status: 1 });
generatedImageSchema.index({ createdAt: -1 });
generatedImageSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('GeneratedImage', generatedImageSchema);

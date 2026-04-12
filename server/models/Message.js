'use strict';
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    threadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatThread',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    hasFile: {
      type: Boolean,
      default: false,
    },
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UploadedFile',
      default: null,
    },
    // RAG source attribution
    sources: [
      {
        filename: String,
        pageNum: Number,
        score: Number,
        chunkIndex: Number,
      },
    ],
    metadata: {
      tokens: { type: Number, default: 0 },
      model: { type: String, default: '' },
      processingTime: { type: Number, default: 0 }, // ms
      // Week 3 — image message support
      type: { type: String, default: '' },   // 'image' for image messages
      imageId: { type: mongoose.Schema.Types.ObjectId, ref: 'GeneratedImage', default: null },
      imageData: { type: String, default: '' }, // base64 data URI (for chat display)
      imagePrompt: { type: String, default: '' },
      imageSize: { type: String, default: '' },
      imageQuality: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

messageSchema.index({ threadId: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);

'use strict';
const mongoose = require('mongoose');

const uploadedFileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Optional — tracks which thread triggered the upload
    threadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatThread',
      default: null,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    filename: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ['pdf', 'docx', 'txt', 'xlsx', 'csv'],
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'processed', 'failed'],
      default: 'pending',
    },
    processingError: {
      type: String,
      default: null,
    },
    isVectorized: {
      type: Boolean,
      default: false,
    },
    chunkCount: {
      type: Number,
      default: 0,
    },
    metadata: {
      pageCount: { type: Number, default: 0 },
      wordCount: { type: Number, default: 0 },
      charCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

uploadedFileSchema.index({ userId: 1, isVectorized: 1 });
uploadedFileSchema.index({ processingStatus: 1 });

module.exports = mongoose.model('UploadedFile', uploadedFileSchema);

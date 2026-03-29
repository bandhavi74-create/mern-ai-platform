'use strict';
const mongoose = require('mongoose');

const chatThreadSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: [100, 'Title must not exceed 100 characters'],
      default: 'New Chat',
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    messageCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

chatThreadSchema.index({ userId: 1, lastMessageAt: -1 });

module.exports = mongoose.model('ChatThread', chatThreadSchema);

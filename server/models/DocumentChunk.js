'use strict';
const mongoose = require('mongoose');

const documentChunkSchema = new mongoose.Schema(
  {
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UploadedFile',
      required: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    // 1536-dimensional vector from text-embedding-ada-002
    embedding: {
      type: [Number],
      required: true,
    },
    metadata: {
      pageNum: { type: Number, default: 1 },
      startChar: { type: Number, default: 0 },
      endChar: { type: Number, default: 0 },
      tokens: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

// Compound index for fast chunk retrieval by file
documentChunkSchema.index({ fileId: 1, chunkIndex: 1 });

/*
 * IMPORTANT: You must create a vector search index manually in MongoDB Atlas
 * Collection: documentchunks
 * Index name: vector_index
 * Config:
 * {
 *   "fields": [{
 *     "type": "vector",
 *     "path": "embedding",
 *     "numDimensions": 1536,
 *     "similarity": "cosine"
 *   }]
 * }
 */

module.exports = mongoose.model('DocumentChunk', documentChunkSchema);

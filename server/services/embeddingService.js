'use strict';
const OpenAI = require('openai');
const DocumentChunk = require('../models/DocumentChunk');
const env = require('../config/env');

const openai = new OpenAI({ apiKey: env.openai.apiKey });

const EMBEDDING_MODEL = 'text-embedding-ada-002';
const BATCH_SIZE = 100; // safe batch size well under 2048 limit
const MAX_RETRIES = 4;

// ── Retry with exponential backoff ────────────────────────────────────────────
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const embedWithRetry = async (texts, attempt = 0) => {
  try {
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: texts,
    });
    return response.data.map((d) => d.embedding);
  } catch (err) {
    const isRateLimit = err.status === 429;
    const isServerError = err.status >= 500;
    if ((isRateLimit || isServerError) && attempt < MAX_RETRIES) {
      const delay = Math.pow(2, attempt) * 1000 + Math.random() * 500;
      console.warn(`[Embedding] Rate limited / server error, retrying in ${Math.round(delay)}ms (attempt ${attempt + 1})`);
      await sleep(delay);
      return embedWithRetry(texts, attempt + 1);
    }
    throw err;
  }
};

// ── Generate single query embedding ───────────────────────────────────────────
const embedQuery = async (text) => {
  const embeddings = await embedWithRetry([text]);
  return embeddings[0];
};

// ── Embed and store chunks for a file ─────────────────────────────────────────
const embedAndStoreChunks = async (fileId, chunks) => {
  // Delete any existing chunks for this file (re-processing)
  await DocumentChunk.deleteMany({ fileId });

  const chunkDocs = [];

  // Process in batches
  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    const batch = chunks.slice(i, i + BATCH_SIZE);
    const embeddings = await embedWithRetry(batch);

    const batchDocs = batch.map((content, batchIdx) => ({
      fileId,
      chunkIndex: i + batchIdx,
      content,
      embedding: embeddings[batchIdx],
      metadata: {
        tokens: Math.ceil(content.length / 4),
        startChar: 0,
        endChar: content.length,
        pageNum: 1,
      },
    }));

    chunkDocs.push(...batchDocs);
  }

  await DocumentChunk.insertMany(chunkDocs);
  return chunkDocs.length;
};

module.exports = { embedQuery, embedAndStoreChunks };

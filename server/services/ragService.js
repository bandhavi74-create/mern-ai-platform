'use strict';
const DocumentChunk = require('../models/DocumentChunk');
const UploadedFile = require('../models/UploadedFile');
const embeddingService = require('./embeddingService');

const VECTOR_INDEX = 'vector_index';
const TOP_K = 5;
const SCORE_THRESHOLD = 0.75;
const MAX_CONTEXT_CHARS = 12000; // ~3000 tokens

// ── Vector Search ─────────────────────────────────────────────────────────────

const search = async (queryText, topK = TOP_K) => {
  const queryEmbedding = await embeddingService.embedQuery(queryText);

  const results = await DocumentChunk.aggregate([
    {
      $vectorSearch: {
        index: VECTOR_INDEX,
        path: 'embedding',
        queryVector: queryEmbedding,
        numCandidates: topK * 10,
        limit: topK,
      },
    },
    {
      $addFields: {
        score: { $meta: 'vectorSearchScore' },
      },
    },
    {
      $match: {
        score: { $gte: SCORE_THRESHOLD },
      },
    },
    {
      $project: {
        fileId: 1,
        chunkIndex: 1,
        content: 1,
        metadata: 1,
        score: 1,
      },
    },
  ]);

  return results;
};

// ── Context Assembly ──────────────────────────────────────────────────────────

const assembleContext = async (chunks) => {
  if (!chunks.length) return { contextText: '', sources: [] };

  const fileIds = [...new Set(chunks.map((c) => c.fileId.toString()))];
  const files = await UploadedFile.find({ _id: { $in: fileIds } }).select('originalName');
  const fileMap = {};
  files.forEach((f) => { fileMap[f._id.toString()] = f.originalName; });

  let contextText = '';
  const sources = [];

  for (const chunk of chunks) {
    const fileName = fileMap[chunk.fileId.toString()] || 'Unknown';
    const snippet = `[Source: ${fileName}, chunk ${chunk.chunkIndex}]\n${chunk.content}`;

    if (contextText.length + snippet.length > MAX_CONTEXT_CHARS) break;

    contextText += snippet + '\n\n';
    sources.push({
      filename: fileName,
      chunkIndex: chunk.chunkIndex,
      pageNum: chunk.metadata?.pageNum || 1,
      score: chunk.score,
    });
  }

  return { contextText: contextText.trim(), sources };
};

// ── Grounded Prompt Builder ───────────────────────────────────────────────────

const buildGroundedSystemPrompt = (contextText) => {
  return `You are a helpful assistant that answers questions strictly based on the provided document context.\n\nCONTEXT:\n${contextText}\n\nINSTRUCTIONS:\n- Answer ONLY using information from the context above.\n- If the context does not contain enough information to answer, say: "I don't have enough information in the provided documents to answer that."\n- Cite the source document name when referencing specific facts.\n- Be concise and accurate.`;
};

// ── Main RAG Pipeline ─────────────────────────────────────────────────────────

const query = async (userQuestion, topK = TOP_K) => {
  const chunks = await search(userQuestion, topK);

  if (!chunks.length) {
    return { systemPrompt: null, sources: [], usedRAG: false };
  }

  const { contextText, sources } = await assembleContext(chunks);

  if (!contextText) {
    return { systemPrompt: null, sources: [], usedRAG: false };
  }

  const systemPrompt = buildGroundedSystemPrompt(contextText);
  return { systemPrompt, sources, usedRAG: true };
};

module.exports = { query, search, assembleContext };

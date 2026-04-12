'use strict';
require('dotenv').config();
const mongoose = require('mongoose');
const DocumentChunk = require('../models/DocumentChunk');
const embeddingService = require('../services/embeddingService');
const ragService = require('../services/ragService');

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to DB:', mongoose.connection.db.databaseName);

  const chunkCount = await DocumentChunk.countDocuments();
  const sample = await DocumentChunk.findOne().select('content embedding fileId');
  console.log('\n--- Data check ---');
  console.log('Total chunks:', chunkCount);
  console.log('Sample chunk preview:', sample?.content?.substring(0, 80));
  console.log('Embedding length:', sample?.embedding?.length || 'MISSING');

  console.log('\n--- Generating query embedding ---');
  const question = 'What is this document about?';
  const queryEmbedding = await embeddingService.embedQuery(question);
  console.log('Query embedding length:', queryEmbedding.length);

  console.log('\n--- Raw $vectorSearch (no score filter) ---');
  try {
    const raw = await DocumentChunk.aggregate([
      {
        $vectorSearch: {
          index: 'vector_index',
          path: 'embedding',
          queryVector: queryEmbedding,
          numCandidates: 50,
          limit: 5,
        },
      },
      { $addFields: { score: { $meta: 'vectorSearchScore' } } },
      { $project: { content: 1, score: 1, chunkIndex: 1 } },
    ]);
    if (raw.length === 0) {
      console.log('❌ $vectorSearch returned 0 results - index likely does NOT exist or docs not indexed yet');
      console.log('   → Go to MongoDB Atlas UI > Search > Create Search Index > vector_index');
      console.log('   → Collection: llm.documentchunks, field: embedding, dims: 1536, similarity: cosine');
    } else {
      console.log('✅ $vectorSearch returned', raw.length, 'results:');
      raw.forEach((r) =>
        console.log(`   Score: ${r.score.toFixed(4)} | Chunk ${r.chunkIndex} | ${r.content.substring(0, 60)}`)
      );
      const above075 = raw.filter((r) => r.score >= 0.75);
      console.log(`   Above 0.75 threshold: ${above075.length} results`);
      if (above075.length === 0) {
        console.log('⚠️  All scores below 0.75 threshold – lowering threshold in ragService.js recommended');
      }
    }
  } catch (err) {
    console.error('❌ $vectorSearch ERROR:', err.message);
    console.error('   This means the vector index "vector_index" does not exist on documentchunks');
  }

  console.log('\n--- Full RAG pipeline test ---');
  const result = await ragService.query(question);
  console.log('usedRAG:', result.usedRAG);
  console.log('Sources:', result.sources);

  await mongoose.disconnect();
}

main().catch((e) => { console.error('Fatal:', e.message); process.exit(1); });

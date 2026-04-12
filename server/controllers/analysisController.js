'use strict';
const OpenAI = require('openai');
const UploadedFile = require('../models/UploadedFile');
const fileProcessingService = require('../services/fileProcessingService');
const env = require('../config/env');
const path = require('path');
const uploadDir = path.join(__dirname, '../uploads');

const openai = new OpenAI({ apiKey: env.openai.apiKey });

// POST /api/analysis/data
const analyzeData = async (req, res) => {
  try {
    const { fileId, query } = req.body;

    if (!fileId || typeof fileId !== 'string') {
      return res.status(400).json({ success: false, error: 'fileId is required.' });
    }
    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({ success: false, error: 'query is required.' });
    }

    const file = await UploadedFile.findById(fileId);
    if (!file) return res.status(404).json({ success: false, error: 'File not found.' });

    if (file.fileType !== 'xlsx' && file.fileType !== 'csv') {
      return res.status(400).json({ success: false, error: 'File must be XLSX or CSV for analysis.' });
    }

    if (file.processingStatus !== 'processed') {
      return res.status(400).json({ success: false, error: `File is not ready (status: ${file.processingStatus}).` });
    }

    // The file was deleted after processing; we stored the text as chunks in DocumentChunk.
    // For analysis we need the raw structured data — re-read if the original still exists,
    // otherwise fall back to a text-based approach using the stored chunk content.
    const DocumentChunk = require('../models/DocumentChunk');
    const chunks = await DocumentChunk.find({ fileId }).sort({ chunkIndex: 1 }).select('content').lean();
    const rawData = chunks.map((c) => c.content).join('\n');

    if (!rawData.trim()) {
      return res.status(400).json({ success: false, error: 'No data available to analyze.' });
    }

    const systemPrompt = `You are a data analyst. You will receive raw tabular data extracted from a spreadsheet.
Answer the user's question about the data accurately and concisely.
If calculations are needed, show your working.
Data:\n${rawData.slice(0, 12000)}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: query.trim() },
      ],
    });

    const answer = completion.choices[0].message.content;
    res.json({ success: true, answer, filename: file.originalName });
  } catch (err) {
    console.error('[analysisController] analyzeData:', err);
    res.status(500).json({ success: false, error: 'Analysis failed.' });
  }
};

module.exports = { analyzeData };

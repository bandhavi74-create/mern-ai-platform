'use strict';
const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');  // v2.x named export
const mammoth = require('mammoth');
const XLSX = require('xlsx');
const UploadedFile = require('../models/UploadedFile');
const embeddingService = require('./embeddingService');

// ── Text Extraction ───────────────────────────────────────────────────────────

const extractFromPDF = async (filePath) => {
  const buffer = fs.readFileSync(filePath);
  const parser = new PDFParse({ data: buffer });
  const data = await parser.getText();
  return { text: data.text, pageCount: data.total };
};

const extractFromDOCX = async (filePath) => {
  const result = await mammoth.extractRawText({ path: filePath });
  return { text: result.value, pageCount: 1 };
};

const extractFromTXT = (filePath) => {
  const text = fs.readFileSync(filePath, 'utf8');
  return { text, pageCount: 1 };
};

const extractFromXLSX = (filePath) => {
  const workbook = XLSX.readFile(filePath);
  let text = '';
  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    text += `\n--- Sheet: ${sheetName} ---\n`;
    rows.forEach((row) => {
      text += row.join('\t') + '\n';
    });
  });
  return { text, pageCount: workbook.SheetNames.length };
};

const extractText = async (filePath, fileType) => {
  switch (fileType) {
    case 'pdf':  return extractFromPDF(filePath);
    case 'docx': return extractFromDOCX(filePath);
    case 'txt':  return extractFromTXT(filePath);
    case 'xlsx':
    case 'csv':  return extractFromXLSX(filePath);
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }
};

// ── Chunking ──────────────────────────────────────────────────────────────────
// Paragraph-based chunking: split on double newlines, then merge small paragraphs
// Target: 500-1000 tokens (~2-4 chars per token approx)
// Overlap: carry last sentence of previous chunk into next chunk

const estimateTokens = (text) => Math.ceil(text.length / 4);

const chunkText = (text) => {
  const TARGET_MIN = 500;
  const TARGET_MAX = 1000;
  const OVERLAP_CHARS = 200; // ~50 tokens overlap

  // Split on paragraph boundaries (2+ newlines)
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const chunks = [];
  let current = '';

  for (const para of paragraphs) {
    const candidate = current ? current + '\n\n' + para : para;
    const tokens = estimateTokens(candidate);

    if (tokens > TARGET_MAX && current) {
      // Save current chunk, start new one with overlap
      chunks.push(current.trim());
      // Overlap: take last OVERLAP_CHARS characters of previous chunk
      const overlap = current.slice(-OVERLAP_CHARS);
      current = overlap + '\n\n' + para;
    } else {
      current = candidate;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  // If no paragraph splits found, fall back to fixed-size sliding window
  if (chunks.length === 0 && text.length > 0) {
    const CHARS_PER_CHUNK = 3000;
    for (let i = 0; i < text.length; i += CHARS_PER_CHUNK - OVERLAP_CHARS) {
      chunks.push(text.slice(i, i + CHARS_PER_CHUNK).trim());
    }
  }

  return chunks.filter((c) => c.length > 20);
};

// ── Main Processing Pipeline ──────────────────────────────────────────────────

/**
 * processFile — full pipeline: extract → chunk → embed → store
 * Called after file upload. Updates processingStatus on the UploadedFile doc.
 */
const processFile = async (fileId, filePath, fileType) => {
  await UploadedFile.findByIdAndUpdate(fileId, { processingStatus: 'processing' });

  try {
    // 1. Extract text
    const { text, pageCount } = await extractText(filePath, fileType);
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const charCount = text.length;

    // 2. Chunk
    const chunks = chunkText(text);

    if (chunks.length === 0) {
      await UploadedFile.findByIdAndUpdate(fileId, {
        processingStatus: 'failed',
        processingError: 'No extractable text found in the document.',
        metadata: { pageCount, wordCount, charCount },
      });
      return;
    }

    // 3. Generate embeddings and store chunks
    await embeddingService.embedAndStoreChunks(fileId, chunks);

    // 4. Mark as processed
    await UploadedFile.findByIdAndUpdate(fileId, {
      processingStatus: 'processed',
      isVectorized: true,
      chunkCount: chunks.length,
      metadata: { pageCount, wordCount, charCount },
    });

    // 5. Clean up temp file
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error('[FileProcessing] Error processing file:', err.message);
    await UploadedFile.findByIdAndUpdate(fileId, {
      processingStatus: 'failed',
      processingError: err.message,
    });
    // Still clean up temp file on failure
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

/**
 * extractForAnalysis — extract structured data from Excel/CSV for LLM analysis.
 * Returns sheets as JSON (arrays of objects with headers).
 */
const extractForAnalysis = (filePath, fileType) => {
  if (fileType !== 'xlsx' && fileType !== 'csv') {
    throw new Error('extractForAnalysis only supports xlsx/csv files');
  }
  const workbook = XLSX.readFile(filePath);
  const result = {};
  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    result[sheetName] = XLSX.utils.sheet_to_json(sheet);
  });
  return result;
};

module.exports = { processFile, extractText, chunkText, extractForAnalysis };

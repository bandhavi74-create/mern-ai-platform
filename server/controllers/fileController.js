'use strict';
const path = require('path');
const fs = require('fs');
const UploadedFile = require('../models/UploadedFile');
const DocumentChunk = require('../models/DocumentChunk');
const fileProcessingService = require('../services/fileProcessingService');

const ALLOWED_EXTENSIONS = new Set(['pdf', 'docx', 'txt', 'xlsx', 'csv']);
const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
]);

// POST /api/files/upload  (admin only)
const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded.' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, error: 'File type not allowed.' });
    }

    if (req.file.size > 10 * 1024 * 1024) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, error: 'File exceeds 10 MB limit.' });
    }

    const fileType = ext;
    const mimeType = req.file.mimetype;

    if (!ALLOWED_MIME.has(mimeType)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, error: 'MIME type not allowed.' });
    }

    const uploadedFile = await UploadedFile.create({
      userId: req.user._id,
      originalName: req.file.originalname,
      filename: req.file.filename,
      fileType,
      mimeType,
      fileSize: req.file.size,
      processingStatus: 'pending',
    });

    // Trigger processing asynchronously (don't await)
    fileProcessingService.processFile(
      uploadedFile._id.toString(),
      req.file.path,
      fileType
    ).catch((err) => console.error('[fileController] processFile error:', err.message));

    res.status(201).json({ success: true, file: uploadedFile });
  } catch (err) {
    console.error('[fileController] uploadFile error:', err);
    res.status(500).json({ success: false, error: 'Upload failed.' });
  }
};

// GET /api/files/:id/status  (admin only)
const getFileStatus = async (req, res) => {
  try {
    const file = await UploadedFile.findById(req.params.id).select(
      'originalName processingStatus isVectorized chunkCount processingError metadata'
    );
    if (!file) return res.status(404).json({ success: false, error: 'File not found.' });
    res.json({ success: true, file });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to get file status.' });
  }
};

// GET /api/files  (admin only)
const listFiles = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [files, total] = await Promise.all([
      UploadedFile.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      UploadedFile.countDocuments(),
    ]);

    res.json({ success: true, files, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to list files.' });
  }
};

// DELETE /api/files/:id  (admin only)
const deleteFile = async (req, res) => {
  try {
    const file = await UploadedFile.findByIdAndDelete(req.params.id);
    if (!file) return res.status(404).json({ success: false, error: 'File not found.' });

    // Cascade: delete all document chunks
    await DocumentChunk.deleteMany({ fileId: req.params.id });

    res.json({ success: true, message: 'File and associated chunks deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Delete failed.' });
  }
};

module.exports = { uploadFile, getFileStatus, listFiles, deleteFile };

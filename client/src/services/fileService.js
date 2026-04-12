import axiosInstance from '../utils/axiosInstance';

// ── File API (admin-only) ─────────────────────────────────────────────────────

export const uploadFile = (formData, onProgress) =>
  axiosInstance.post('/files/upload', formData, {
    // Clear the default application/json header so axios can set the correct
    // multipart/form-data boundary automatically from the FormData object
    headers: { 'Content-Type': undefined },
    onUploadProgress: onProgress,
  });

export const getFileStatus = (fileId) =>
  axiosInstance.get(`/files/${fileId}/status`);

export const listFiles = (page = 1, limit = 20) =>
  axiosInstance.get('/files', { params: { page, limit } });

export const deleteFile = (fileId) =>
  axiosInstance.delete(`/files/${fileId}`);

// ── Analysis API (admin-only) ─────────────────────────────────────────────────

export const analyzeData = (fileId, query) =>
  axiosInstance.post('/analysis/data', { fileId, query });

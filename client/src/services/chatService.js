import axiosInstance from '../utils/axiosInstance';

// ── Thread API ────────────────────────────────────────────────────────────────

export const createThread = (firstMessage) =>
  axiosInstance.post('/chat/threads', { firstMessage });

export const listThreads = (page = 1, limit = 20) =>
  axiosInstance.get('/chat/threads', { params: { page, limit } });

export const deleteThread = (threadId) =>
  axiosInstance.delete(`/chat/threads/${threadId}`);

export const updateThread = (threadId, title) =>
  axiosInstance.patch(`/chat/threads/${threadId}`, { title });

// ── Message API ───────────────────────────────────────────────────────────────

export const sendMessage = (threadId, content, useRAG = true) =>
  axiosInstance.post(`/chat/threads/${threadId}/messages`, { content, useRAG });

export const getMessages = (threadId, page = 1, limit = 50) =>
  axiosInstance.get(`/chat/threads/${threadId}/messages`, { params: { page, limit } });

export const saveImageMessage = (threadId, { imageId, imageData, imagePrompt, imageSize, imageQuality }) =>
  axiosInstance.post(`/chat/threads/${threadId}/messages/image`, {
    imageId, imageData, imagePrompt, imageSize, imageQuality,
  });

import axiosInstance from '../utils/axiosInstance';

// Generate a new image
const generateImage = async ({ prompt, size, quality, style, threadId, messageId }) => {
  const { data } = await axiosInstance.post('/images/generate', {
    prompt,
    size,
    quality,
    style,
    threadId,
    messageId,
  });
  return data.data.image;
};

// List the authenticated user's images (no base64, for gallery grid)
const getImages = async (params = {}) => {
  const { data } = await axiosInstance.get('/images', { params });
  return data.data; // { images, total, page, limit, totalPages }
};

// List ALL images from every user (gallery page)
const getAllImages = async (params = {}) => {
  const { data } = await axiosInstance.get('/images/all', { params });
  return data.data;
};

// Get a single image with base64 data
const getImage = async (id) => {
  const { data } = await axiosInstance.get(`/images/${id}`);
  return data.data.image;
};

// Trigger browser download
const downloadImage = async (id) => {
  const response = await axiosInstance.get(`/images/${id}/download`, {
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(response.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = `generated-${id}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};

// Delete an image
const deleteImage = async (id) => {
  await axiosInstance.delete(`/images/${id}`);
};

// Toggle isPublic
const togglePublic = async (id) => {
  const { data } = await axiosInstance.put(`/images/${id}/public`);
  return data.data; // { isPublic }
};

// Get generation history / stats for the current user
const getHistory = async () => {
  const { data } = await axiosInstance.get('/images/history');
  return data.data;
};

// Create a DALL-E 2 variation of an existing image
const createVariation = async (id, prompt) => {
  const { data } = await axiosInstance.post(`/images/${id}/variations`, { prompt });
  return data.data.image;
};

export default {
  generateImage,
  getImages,
  getAllImages,
  getImage,
  downloadImage,
  deleteImage,
  togglePublic,
  getHistory,
  createVariation,
};

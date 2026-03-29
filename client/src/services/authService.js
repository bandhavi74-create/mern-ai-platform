import axiosInstance from '../utils/axiosInstance';

const register = (data) =>
  axiosInstance.post('/auth/register', data);

// data = { email, otp }
const verifyEmail = (data) =>
  axiosInstance.post('/auth/verify-email', data);

// data = { email }
const resendOtp = (data) =>
  axiosInstance.post('/auth/resend-otp', data);

const login = (email, password) =>
  axiosInstance.post('/auth/login', { email, password });

const logout = () =>
  axiosInstance.post('/auth/logout');

const forgotPassword = (email) =>
  axiosInstance.post('/auth/forgot-password', { email });

// data = { token, newPassword }
const resetPassword = (data) =>
  axiosInstance.post('/auth/reset-password', data);

const getMe = () =>
  axiosInstance.get('/auth/me');

export default {
  register,
  verifyEmail,
  resendOtp,
  login,
  logout,
  forgotPassword,
  resetPassword,
  getMe,
};

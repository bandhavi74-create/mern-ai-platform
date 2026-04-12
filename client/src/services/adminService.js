import axiosInstance from '../utils/axiosInstance';

// Returns { users, pagination } from server data.data
const getUsers = async (params) => {
  const { data } = await axiosInstance.get('/admin/users', { params });
  return data.data; // { users, pagination }
};

const updateUserRole = async (id, role) => {
  const { data } = await axiosInstance.put(`/admin/users/${id}/role`, { role });
  return data.data.user;
};

const toggleUserActive = async (id) => {
  const { data } = await axiosInstance.put(`/admin/users/${id}/active`);
  return data.data.user;
};

const deleteUser = async (id) => {
  await axiosInstance.delete(`/admin/users/${id}`);
};

// Returns the analytics data object directly
const getAnalytics = async () => {
  const { data } = await axiosInstance.get('/admin/analytics');
  return data.data; // { totalUsers, activeUsers, inactiveUsers, adminCount, ... }
};

const getImageStats = async () => {
  const { data } = await axiosInstance.get('/admin/images/stats');
  return data.data; // { totals, perUser }
};

export default {
  getUsers,
  updateUserRole,
  toggleUserActive,
  deleteUser,
  getAnalytics,
  getImageStats,
};

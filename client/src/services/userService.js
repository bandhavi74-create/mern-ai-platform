import axiosInstance from '../utils/axiosInstance';

const getProfile = async () => {
  const { data } = await axiosInstance.get('/users/profile');
  return data.data; // { user }
};

const updateProfile = async (updates) => {
  const { data } = await axiosInstance.put('/users/profile', updates);
  return data.data; // { user }
};

// data = { currentPassword, newPassword }
const changePassword = async (data) => {
  const { data: res } = await axiosInstance.put('/users/password', data);
  return res;
};

export default { getProfile, updateProfile, changePassword };

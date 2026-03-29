import { useState } from 'react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import { ROLES } from '../../utils/constants';
import useAuth from '../../hooks/useAuth';

/**
 * Inline role dropdown for a user row.
 * Disabled when the row represents the currently logged-in admin.
 */
const RoleManager = ({ userId, currentRole, onRoleChanged }) => {
  const { user: me } = useAuth();
  const [role, setRole] = useState(currentRole);
  const [isSaving, setIsSaving] = useState(false);

  const isSelf = me?._id === userId;

  const handleChange = async (e) => {
    const newRole = e.target.value;
    if (newRole === role) return;
    setIsSaving(true);
    try {
      await adminService.updateUserRole(userId, newRole);
      setRole(newRole);
      toast.success(`Role updated to ${newRole}.`);
      onRoleChanged?.(userId, newRole);
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to update role.';
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <select
      value={role}
      onChange={handleChange}
      disabled={isSelf || isSaving}
      aria-label="User role"
      className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <option value={ROLES.USER}>User</option>
      <option value={ROLES.ADMIN}>Admin</option>
    </select>
  );
};

export default RoleManager;

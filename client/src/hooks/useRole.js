import useAuth from './useAuth';
import { ROLES } from '../utils/constants';

/**
 * Provides role-based boolean helpers derived from the auth context.
 */
const useRole = () => {
  const { user } = useAuth();

  const isAdmin = user?.role === ROLES.ADMIN;
  const isUser = user?.role === ROLES.USER;

  // Mirror the server-side can() method for frontend guards
  const can = (action) => {
    const permissions = {
      admin: [
        'manage_users',
        'view_analytics',
        'upload_files',
        'manage_files',
        'view_admin_dashboard',
      ],
      user: ['view_own_profile', 'edit_own_profile'],
    };
    return (permissions[user?.role] || []).includes(action);
  };

  return { isAdmin, isUser, can };
};

export default useRole;

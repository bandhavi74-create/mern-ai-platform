import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import adminService from '../../services/adminService';
import RoleManager from './RoleManager';
import LoadingSpinner from '../common/LoadingSpinner';
import useAuth from '../../hooks/useAuth';

const LIMIT = 10;

const UserManagement = () => {
  const { user: me } = useAuth();

  const [users, setUsers]         = useState([]);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState(null);
  const [deleting, setDeleting]   = useState(null);
  const [toggling, setToggling]   = useState(null);

  const totalPages = Math.ceil(total / LIMIT);

  const fetchUsers = useCallback(async (p) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getUsers({ page: p, limit: LIMIT });
      setUsers(data.users);
      setTotal(data.pagination.total);
    } catch {
      setError('Failed to load users.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(page); }, [page, fetchUsers]);

  const handleToggleActive = async (userId, isActive) => {
    setToggling(userId);
    try {
      await adminService.toggleUserActive(userId);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isActive: !isActive } : u))
      );
      toast.success(isActive ? 'User deactivated.' : 'User activated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      setToggling(null);
    }
  };

  const handleDelete = async (userId, name) => {
    if (!window.confirm(`Permanently delete ${name}? This cannot be undone.`)) return;
    setDeleting(userId);
    try {
      await adminService.deleteUser(userId);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      setTotal((t) => t - 1);
      toast.success('User deleted.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed.');
    } finally {
      setDeleting(null);
    }
  };

  const handleRoleChanged = (userId, newRole) => {
    setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, role: newRole } : u)));
  };

  if (isLoading && users.length === 0) {
    return <div className="flex justify-center py-10"><LoadingSpinner /></div>;
  }

  if (error) {
    return <p className="text-center text-red-600">{error}</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {total} user{total !== 1 ? 's' : ''}
        </p>
        {isLoading && <LoadingSpinner size="sm" />}
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {['Name', 'Email', 'Provider', 'Role', 'Status', 'Actions'].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => {
              const isSelf = me?._id === u._id;
              return (
                <tr key={u._id} className={isSelf ? 'bg-blue-50' : 'hover:bg-gray-50'}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">
                    {u.firstName} {u.lastName}
                    {isSelf && (
                      <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-700">
                        you
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-600">{u.email}</td>
                  <td className="whitespace-nowrap px-4 py-3 capitalize text-gray-600">
                    {u.authProvider}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <RoleManager
                      userId={u._id}
                      currentRole={u.role}
                      onRoleChanged={handleRoleChanged}
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        u.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleActive(u._id, u.isActive)}
                        disabled={isSelf || toggling === u._id}
                        className="btn-secondary py-1 px-2 text-xs disabled:opacity-40"
                      >
                        {toggling === u._id ? '…' : u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => handleDelete(u._id, `${u.firstName} ${u.lastName}`)}
                        disabled={isSelf || deleting === u._id}
                        className="btn-danger py-1 px-2 text-xs disabled:opacity-40"
                      >
                        {deleting === u._id ? '…' : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button
            onClick={() => setPage((p) => p - 1)}
            disabled={page === 1}
            className="btn-secondary py-1 px-3 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page === totalPages}
            className="btn-secondary py-1 px-3 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default UserManagement;

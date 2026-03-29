import { useEffect, useState } from 'react';
import adminService from '../../services/adminService';
import LoadingSpinner from '../common/LoadingSpinner';

const StatCard = ({ label, value, color = 'blue' }) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    purple: 'bg-purple-50 text-purple-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    red: 'bg-red-50 text-red-700',
  };
  return (
    <div className={`rounded-lg p-5 ${colors[color]}`}>
      <p className="text-sm font-medium opacity-80">{label}</p>
      <p className="mt-1 text-3xl font-bold">
        {value === null || value === undefined ? '—' : value}
      </p>
    </div>
  );
};

const Analytics = () => {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    adminService
      .getAnalytics()
      .then((data) => setStats(data))
      .catch(() => setError('Failed to load analytics.'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <div className="flex justify-center py-10"><LoadingSpinner /></div>;
  if (error)    return <p className="text-center text-red-600">{error}</p>;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      <StatCard label="Total Users"     value={stats.totalUsers}            color="blue"   />
      <StatCard label="Active Users"    value={stats.activeUsers}           color="green"  />
      <StatCard label="Inactive Users"  value={stats.inactiveUsers}         color="red"    />
      <StatCard label="Verified Emails" value={stats.verifiedUsers}         color="blue"   />
      <StatCard label="Admin Accounts"  value={stats.adminCount}            color="purple" />
      <StatCard label="Google OAuth"    value={stats.byProvider?.google}    color="yellow" />
      <StatCard label="Local Auth"      value={stats.byProvider?.local}     color="blue"   />
      <StatCard label="New This Month"  value={stats.newThisMonth}          color="green"  />
    </div>
  );
};

export default Analytics;

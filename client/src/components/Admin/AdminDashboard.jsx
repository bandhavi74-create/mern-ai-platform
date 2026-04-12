import { useState } from 'react';
import Analytics from './Analytics';
import UserManagement from './UserManagement';
import ImageStats from './ImageStats';

const TABS = [
  { id: 'analytics', label: 'Analytics' },
  { id: 'users',     label: 'User Management' },
  { id: 'images',    label: 'Image Stats' },
];

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('analytics');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">Manage users and view platform statistics.</p>
      </div>

      {/* Tab bar */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 pb-3 text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      <div>
        {activeTab === 'analytics' && <Analytics />}
        {activeTab === 'users'     && <UserManagement />}
        {activeTab === 'images'    && <ImageStats />}
      </div>
    </div>
  );
};

export default AdminDashboard;

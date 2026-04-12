import { useState, useEffect } from 'react';
import adminService from '../../services/adminService';
import toast from 'react-hot-toast';

const StatCard = ({ label, value, sub }) => (
  <div className="card flex flex-col gap-1">
    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
    <p className="text-2xl font-bold text-gray-900">{value}</p>
    {sub && <p className="text-xs text-gray-400">{sub}</p>}
  </div>
);

const fmtMs = (ms) => {
  if (!ms) return '0ms';
  return ms > 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
};

const ImageStats = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getImageStats()
      .then(setData)
      .catch(() => toast.error('Failed to load image stats.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-2.5 w-2.5 animate-bounce rounded-full bg-primary-300" style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { totals, perUser } = data;

  return (
    <div className="space-y-6">
      {/* Platform totals */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-gray-700 uppercase tracking-wide">Platform Totals</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Total Images" value={totals.totalImages} />
          <StatCard label="Total Cost" value={`$${(totals.totalCost || 0).toFixed(2)}`} />
          <StatCard label="Avg Gen Time" value={fmtMs(totals.avgGenerationTime)} />
          <StatCard label="Total Downloads" value={totals.totalDownloads} />
          <StatCard label="Total Views" value={totals.totalViews} />
        </div>
      </div>

      {/* Per-user breakdown */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-gray-700 uppercase tracking-wide">Per-User Breakdown</h2>
        {perUser.length === 0 ? (
          <div className="card text-center text-sm text-gray-400 py-8">No image generation activity yet.</div>
        ) : (
          <div className="card overflow-x-auto p-0">
            <table className="min-w-full divide-y divide-gray-100 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {['User', 'Images', 'Total Cost', 'Avg Cost', 'Most Used', 'Last Generated'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {perUser.map((u) => (
                  <tr key={u.userId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-800">{u.email}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{u.imageCount}</td>
                    <td className="px-4 py-3 text-gray-700">${(u.totalCost || 0).toFixed(4)}</td>
                    <td className="px-4 py-3 text-gray-700">${(u.avgCost || 0).toFixed(4)}</td>
                    <td className="px-4 py-3">
                      {u.mostUsedModelQuality ? (
                        <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs text-primary-700">
                          {u.mostUsedModelQuality}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {u.lastGeneratedAt
                        ? new Date(u.lastGeneratedAt).toLocaleDateString()
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageStats;

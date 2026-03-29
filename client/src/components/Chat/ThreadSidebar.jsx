import { useState, useEffect, useCallback } from 'react';
import { createThread, listThreads, deleteThread } from '../../services/chatService';
import toast from 'react-hot-toast';

const ThreadSidebar = ({ activeThreadId, onSelect, onNew, onDeleted, refreshKey }) => {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchThreads = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await listThreads(1, 50);
      setThreads(data.threads || []);
    } catch {
      // silence
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchThreads(); }, [fetchThreads, refreshKey]);

  const handleNew = async () => {
    const title = prompt('Start a new conversation. First message:');
    if (!title?.trim()) return;
    setCreating(true);
    try {
      const { data } = await createThread(title.trim());
      onNew(data.thread._id);
      fetchThreads();
    } catch {
      toast.error('Failed to create conversation.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (e, threadId) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;
    try {
      await deleteThread(threadId);
      onDeleted(threadId);
    } catch {
      toast.error('Failed to delete conversation.');
    }
  };

  const fmtDate = (d) => {
    const date = new Date(d);
    const now = new Date();
    const diffDays = Math.floor((now - date) / 86400000);
    if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString();
  };

  return (
    <div className="flex w-64 flex-col border-r border-gray-200 bg-white">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <span className="text-sm font-semibold text-gray-700">Conversations</span>
        <button
          onClick={handleNew}
          disabled={creating}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-600 text-white transition hover:bg-primary-700 disabled:opacity-60"
          title="New conversation"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <p className="p-4 text-xs text-gray-400">Loading...</p>
        ) : threads.length === 0 ? (
          <p className="p-4 text-xs text-gray-400">No conversations yet.</p>
        ) : (
          threads.map((t) => (
            <button
              key={t._id}
              onClick={() => onSelect(t._id)}
              className={`group flex w-full items-start gap-2 px-4 py-3 text-left transition hover:bg-gray-50 ${
                activeThreadId === t._id ? 'bg-primary-50' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm font-medium ${
                  activeThreadId === t._id ? 'text-primary-700' : 'text-gray-700'
                }`}>
                  {t.title}
                </p>
                <p className="mt-0.5 text-xs text-gray-400">{fmtDate(t.lastMessageAt || t.createdAt)}</p>
              </div>
              <button
                onClick={(e) => handleDelete(e, t._id)}
                className="hidden shrink-0 rounded p-0.5 text-gray-300 hover:text-red-500 group-hover:flex"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export default ThreadSidebar;

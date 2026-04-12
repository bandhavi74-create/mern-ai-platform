import { useState, useEffect, useCallback } from 'react';
import { listThreads, deleteThread } from '../../services/chatService';
import toast from 'react-hot-toast';

const DATE_GROUPS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'thisWeek', label: 'This Week' },
  { key: 'older', label: 'Older' },
];

const groupByDate = (threads) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today - 86_400_000);
  const weekAgo = new Date(today - 6 * 86_400_000);
  const groups = { today: [], yesterday: [], thisWeek: [], older: [] };
  threads.forEach((t) => {
    const d = new Date(t.lastMessageAt || t.createdAt);
    if (d >= today) groups.today.push(t);
    else if (d >= yesterday) groups.yesterday.push(t);
    else if (d >= weekAgo) groups.thisWeek.push(t);
    else groups.older.push(t);
  });
  return groups;
};

/* ── Thread item ──────────────────────────────────────────────── */
const ThreadItem = ({ thread, isActive, onSelect, onDelete, fmtTime }) => (
  <button
    onClick={onSelect}
    className={`group mb-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition-all duration-150 ${
      isActive
        ? 'border border-gray-600/40 bg-gray-700/80 shadow-sm'
        : 'border border-transparent hover:bg-gray-800/70'
    }`}
  >
    <div
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
        isActive
          ? 'bg-gradient-to-br from-primary-500 to-indigo-600'
          : 'bg-gray-800 group-hover:bg-gray-700'
      }`}
    >
      <svg className="h-3.5 w-3.5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
      </svg>
    </div>
    <div className="min-w-0 flex-1">
      <p
        className={`truncate text-xs font-medium leading-snug ${
          isActive ? 'text-white' : 'text-gray-300 group-hover:text-white'
        }`}
        title={thread.title}
      >
        {thread.title}
      </p>
      <div className="mt-0.5 flex items-center gap-2">
        <p className="text-[10px] text-gray-500">{fmtTime(thread.lastMessageAt || thread.createdAt)}</p>
        {thread.messageCount > 0 && (
          <span className="text-[9px] text-gray-600">
            {thread.messageCount} msg{thread.messageCount !== 1 ? 's' : ''}
          </span>
        )}
      </div>
    </div>
    <button
      onClick={(e) => onDelete(e, thread._id)}
      className="hidden shrink-0 rounded-md p-1 text-gray-600 transition hover:bg-red-900/30 hover:text-red-400 group-hover:flex"
      title="Delete conversation"
    >
      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    </button>
  </button>
);

/* ── Main sidebar ─────────────────────────────────────────────── */
const ThreadSidebar = ({ activeThreadId, isNewThread, onSelect, onNewMode, onDeleted, refreshKey }) => {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const fetchThreads = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await listThreads(1, 50);
      setThreads(data.threads || []);
    } catch {
      /* silence */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchThreads(); }, [fetchThreads, refreshKey]);

  const handleDelete = async (e, threadId) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;
    try {
      await deleteThread(threadId);
      onDeleted(threadId);
      fetchThreads();
    } catch {
      toast.error('Failed to delete conversation.');
    }
  };

  const fmtTime = (d) => {
    const date = new Date(d);
    const now = new Date();
    const diffDays = Math.floor((now - date) / 86_400_000);
    if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'short' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const filtered = search
    ? threads.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()))
    : threads;
  const grouped = groupByDate(filtered);
  const totalVisible = filtered.length + (isNewThread ? 1 : 0);

  return (
    <div className="flex w-72 shrink-0 flex-col border-r border-gray-800 bg-gray-900">
      {/* ── Header ── */}
      <div className="border-b border-gray-700/50 px-4 pb-3 pt-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-indigo-600 shadow-lg">
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <span className="text-sm font-semibold tracking-wide text-white">Conversations</span>
          </div>
          <button
            onClick={onNewMode}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-700/80 text-gray-300 transition hover:bg-primary-600 hover:text-white"
            title="New conversation"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <svg className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations…"
            className="w-full rounded-lg bg-gray-800 py-1.5 pl-8 pr-8 text-xs text-gray-200 placeholder-gray-500 outline-none transition focus:bg-gray-750 focus:ring-1 focus:ring-primary-500/60"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1.5 rounded p-0.5 text-gray-500 hover:text-gray-300"
            >
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* ── Thread list ── */}
      <div className="flex-1 overflow-y-auto py-2 scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent">
        {/* In-progress new thread indicator */}
        {isNewThread && (
          <div className="px-2 pb-1">
            <div className="flex items-center gap-2.5 rounded-lg border border-primary-700/40 bg-primary-900/30 px-2.5 py-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-600/80">
                <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-primary-300">New conversation</p>
                <p className="text-[10px] text-primary-500/70">Send your first message</p>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col gap-1.5 px-2 pt-1">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-gray-800/60" />
            ))}
          </div>
        ) : totalVisible === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 pt-10 text-center">
            {search ? (
              <>
                <svg className="mb-2 h-8 w-8 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <p className="text-xs text-gray-500">No conversations match</p>
                <button onClick={() => setSearch('')} className="mt-1.5 text-xs text-primary-400 hover:text-primary-300">
                  Clear search
                </button>
              </>
            ) : (
              <>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-800">
                  <svg className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                </div>
                <p className="text-xs text-gray-500">No conversations yet.</p>
                <button
                  onClick={onNewMode}
                  className="mt-2 rounded-lg bg-primary-600/20 px-3 py-1.5 text-xs font-medium text-primary-400 transition hover:bg-primary-600/30"
                >
                  Start chatting →
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="px-2">
            {DATE_GROUPS.map(({ key, label }) => {
              const grp = grouped[key];
              if (!grp.length) return null;
              return (
                <div key={key} className="mb-3">
                  <p className="mb-1 px-1 text-[9px] font-bold uppercase tracking-widest text-gray-600">
                    {label}
                  </p>
                  {grp.map((t) => (
                    <ThreadItem
                      key={t._id}
                      thread={t}
                      isActive={activeThreadId === t._id}
                      onSelect={() => onSelect(t._id, t.title)}
                      onDelete={handleDelete}
                      fmtTime={fmtTime}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <div className="border-t border-gray-700/50 px-4 py-2.5">
        <p className="text-center text-[10px] text-gray-600">
          {threads.length} conversation{threads.length !== 1 ? 's' : ''}
        </p>
      </div>
    </div>
  );
};

export default ThreadSidebar;

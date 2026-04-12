import { useState, useCallback } from 'react';
import ThreadSidebar from './ThreadSidebar';
import ChatWindow from './ChatWindow';

const FEATURES = [
  { icon: '🧠', title: 'GPT-3.5 Turbo', desc: 'Fast, accurate responses' },
  { icon: '📄', title: 'Document RAG', desc: 'Answers from your files' },
  { icon: '💬', title: 'Multi-turn Chat', desc: 'Context-aware dialogues' },
  { icon: '🔒', title: 'Secure & Private', desc: 'Your data stays yours' },
];

const ChatLayout = () => {
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [activeThreadTitle, setActiveThreadTitle] = useState('');
  const [isNewThread, setIsNewThread] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleThreadSelect = useCallback((threadId, title = '') => {
    setActiveThreadId(threadId);
    setActiveThreadTitle(title);
    setIsNewThread(false);
  }, []);

  const handleNewMode = useCallback(() => {
    setActiveThreadId(null);
    setActiveThreadTitle('');
    setIsNewThread(true);
  }, []);

  const handleFirstCreate = useCallback((threadId, title = '') => {
    setIsNewThread(false);
    setActiveThreadId(threadId);
    setActiveThreadTitle(title);
    setRefreshKey((k) => k + 1);
  }, []);

  const handleThreadDeleted = useCallback((deletedId) => {
    setRefreshKey((k) => k + 1);
    if (activeThreadId === deletedId) {
      setActiveThreadId(null);
      setActiveThreadTitle('');
      setIsNewThread(false);
    }
  }, [activeThreadId]);

  const showChat = activeThreadId || isNewThread;

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      <ThreadSidebar
        activeThreadId={activeThreadId}
        isNewThread={isNewThread}
        onSelect={handleThreadSelect}
        onNewMode={handleNewMode}
        onDeleted={handleThreadDeleted}
        refreshKey={refreshKey}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        {showChat ? (
          <ChatWindow
            threadId={activeThreadId}
            threadTitle={activeThreadTitle}
            isNewThread={isNewThread}
            onFirstCreate={handleFirstCreate}
          />
        ) : (
          /* Enterprise-level empty state */
          <div className="flex flex-1 items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/60">
            <div className="mx-auto max-w-lg px-6 text-center">
              {/* Hero icon */}
              <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-primary-500 to-indigo-600 shadow-2xl shadow-primary-500/30 ring-4 ring-white/50">
                <svg className="h-12 w-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-gray-900">AI Assistant</h2>
              <p className="mt-3 text-sm leading-relaxed text-gray-500 max-w-sm mx-auto">
                Your intelligent workspace companion — ask questions, analyze documents, and get instant answers.
              </p>

              {/* Feature cards */}
              <div className="mt-8 grid grid-cols-2 gap-3 text-left">
                {FEATURES.map((f) => (
                  <div
                    key={f.title}
                    className="rounded-xl bg-white/80 p-4 shadow-sm ring-1 ring-black/5 backdrop-blur-sm transition hover:shadow-md hover:ring-primary-200/50"
                  >
                    <span className="text-xl">{f.icon}</span>
                    <p className="mt-2 text-xs font-semibold text-gray-800">{f.title}</p>
                    <p className="mt-0.5 text-[11px] text-gray-400">{f.desc}</p>
                  </div>
                ))}
              </div>

              {/* CTA */}
              <button
                onClick={handleNewMode}
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-500/30 transition-all hover:shadow-xl hover:from-primary-700 hover:to-indigo-700 hover:scale-[1.02] active:scale-100"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Start new conversation
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatLayout;

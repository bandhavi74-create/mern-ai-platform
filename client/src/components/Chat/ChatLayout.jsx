import { useState, useCallback } from 'react';
import ThreadSidebar from './ThreadSidebar';
import ChatWindow from './ChatWindow';

const ChatLayout = () => {
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleThreadSelect = useCallback((threadId) => {
    setActiveThreadId(threadId);
  }, []);

  const handleNewThread = useCallback((threadId) => {
    setActiveThreadId(threadId);
    setRefreshKey((k) => k + 1);
  }, []);

  const handleThreadDeleted = useCallback((deletedId) => {
    setRefreshKey((k) => k + 1);
    if (activeThreadId === deletedId) setActiveThreadId(null);
  }, [activeThreadId]);

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      <ThreadSidebar
        activeThreadId={activeThreadId}
        onSelect={handleThreadSelect}
        onNew={handleNewThread}
        onDeleted={handleThreadDeleted}
        refreshKey={refreshKey}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        {activeThreadId ? (
          <ChatWindow threadId={activeThreadId} />
        ) : (
          <div className="flex flex-1 items-center justify-center text-gray-400">
            <div className="text-center">
              <svg className="mx-auto mb-3 h-12 w-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              <p className="text-sm font-medium">Select a conversation or start a new one</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatLayout;

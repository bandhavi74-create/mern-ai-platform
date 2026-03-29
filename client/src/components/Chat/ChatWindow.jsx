import { useState, useEffect, useRef, useCallback } from 'react';
import { getMessages, sendMessage } from '../../services/chatService';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import toast from 'react-hot-toast';

const ChatWindow = ({ threadId }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [useRAG, setUseRAG] = useState(true);
  const bottomRef = useRef(null);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getMessages(threadId, 1, 100);
      setMessages(data.messages || []);
    } catch {
      toast.error('Failed to load messages.');
    } finally {
      setLoading(false);
    }
  }, [threadId]);

  useEffect(() => {
    setMessages([]);
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = async (content) => {
    if (!content.trim()) return;
    setSending(true);

    // Optimistic user message
    const tempUserMsg = { _id: `tmp-${Date.now()}`, role: 'user', content, createdAt: new Date() };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const { data } = await sendMessage(threadId, content, useRAG);
      // Replace temp + add assistant
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== tempUserMsg._id),
        { ...tempUserMsg, _id: tempUserMsg._id + '-confirmed' },
        data.message,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== tempUserMsg._id));
      toast.error(err.response?.data?.error || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* RAG toggle */}
      <div className="flex items-center justify-end border-b border-gray-100 bg-white px-4 py-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-500">
          <input
            type="checkbox"
            checked={useRAG}
            onChange={(e) => setUseRAG(e.target.checked)}
            className="h-3.5 w-3.5 accent-primary-600"
          />
          Use document context (RAG)
        </label>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {loading ? (
          <p className="text-center text-sm text-gray-400">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="text-center text-sm text-gray-400">No messages yet. Start the conversation!</p>
        ) : (
          messages.map((msg) => <MessageBubble key={msg._id} message={msg} />)
        )}
        {sending && (
          <div className="flex justify-start py-2">
            <div className="rounded-2xl rounded-tl-sm bg-gray-100 px-4 py-3">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <ChatInput onSend={handleSend} disabled={sending} />
    </div>
  );
};

export default ChatWindow;

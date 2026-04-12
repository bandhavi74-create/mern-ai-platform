import { useState, useEffect, useRef, useCallback } from 'react';
import { getMessages, sendMessage, createThread, updateThread, saveImageMessage } from '../../services/chatService';
import imageService from '../../services/imageService';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import FileAttachment from './FileAttachment';
import toast from 'react-hot-toast';

// Detect natural-language image generation requests
// Matches if BOTH a generation verb AND an image noun appear anywhere in the message
const GENERATE_VERB_RE = /\b(?:generate|create|make|draw|produce|render|show)\b/i;
const IMAGE_NOUN_RE    = /\b(?:image|picture|photo|photograph|illustration|drawing|artwork|painting)\b/i;

const extractImagePrompt = (txt) => {
  if (!GENERATE_VERB_RE.test(txt) || !IMAGE_NOUN_RE.test(txt)) return null;

  // Strip polite preamble, the verb, articles, and the image noun to get the subject
  const prompt = txt
    .replace(/\b(?:can\s+you|could\s+you|please|will\s+you|i\s+want\s+(?:you\s+to\s+)?|i\s+(?:need|want)\s+(?:an?\s+|the\s+)?)\b/gi, '')
    .replace(GENERATE_VERB_RE, '')
    .replace(/\bme\b/gi, '')
    .replace(IMAGE_NOUN_RE, '')
    .replace(/\bof\b/gi, '')
    .replace(/\b(?:a|an|the)\b/gi, '')
    .replace(/[?!.]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();

  return prompt || txt.trim();
};

const ChatWindow = ({ threadId, threadTitle, isNewThread, onFirstCreate }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [useRAG, setUseRAG] = useState(true);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [showImagePanel, setShowImagePanel] = useState(false);
  const bottomRef = useRef(null);
  const justCreatedRef = useRef(false);
  const titleInputRef = useRef(null);

  /* ── Fetch messages ── */
  const fetchMessages = useCallback(async (tid) => {
    if (!tid) return;
    setLoading(true);
    try {
      const { data } = await getMessages(tid, 1, 100);
      setMessages(data.messages || []);
    } catch {
      toast.error('Failed to load messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (justCreatedRef.current) {
      justCreatedRef.current = false;
      return;
    }
    setMessages([]);
    fetchMessages(threadId);
  }, [threadId, fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  /* ── Inline title edit ── */
  const startEditTitle = () => {
    if (!threadId) return;
    setTitleDraft(threadTitle || '');
    setEditingTitle(true);
    setTimeout(() => titleInputRef.current?.select(), 50);
  };

  const commitTitle = async () => {
    setEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (!trimmed || trimmed === threadTitle || !threadId) return;
    try {
      await updateThread(threadId, trimmed);
      onFirstCreate?.(threadId, trimmed);   // reuse callback to bubble updated title up
    } catch {
      toast.error('Failed to rename conversation.');
    }
  };

  /* ── Send / create ── */
  const handleSend = async (content) => {
    if (!content.trim() || sending) return;

    // Natural-language image request → show user msg, create thread if needed, then generate
    const imagePrompt = extractImagePrompt(content);
    if (imagePrompt) {
      setSending(true);

      // 1. Ensure thread exists
      let targetId = threadId;
      if (!targetId) {
        try {
          const { data } = await createThread(content);
          targetId = data.thread._id;
          const titlePreview = content.trim().split(/\s+/).slice(0, 7).join(' ');
          justCreatedRef.current = true;
          onFirstCreate?.(targetId, titlePreview);
        } catch {
          toast.error('Failed to create conversation.');
          setSending(false);
          return;
        }
      }

      // 2. Show user message in the UI immediately
      const tempUserMsg = { _id: `tmp-${Date.now()}`, role: 'user', content, createdAt: new Date() };
      setMessages((prev) => [...prev, tempUserMsg]);

      // 3. Generate image
      const toastId = toast.loading('Generating image…');
      try {
        const image = await imageService.generateImage({
          prompt: imagePrompt,
          size: '1024x1024',
          quality: 'low',
          threadId: targetId,
        });
        toast.success('Image generated!', { id: toastId });
        // Persist user message + image message to DB (best effort)
        sendMessage(targetId, content, false).catch(() => {});
        saveImageMessage(targetId, {
          imageId: image._id,
          imageData: image.imageData,
          imagePrompt: image.prompt,
          imageSize: image.size,
          imageQuality: image.quality,
        }).catch(() => {});
        handleImageGenerated(image);
      } catch (err) {
        const msg = err.response?.data?.error || 'Failed to generate image.';
        toast.error(msg, { id: toastId });
        setMessages((prev) => prev.filter((m) => m._id !== tempUserMsg._id));
      } finally {
        setSending(false);
      }
      return;
    }

    let targetId = threadId;

    if (!targetId) {
      // new thread — create it first using the message as the title
      setSending(true);
      try {
        const { data } = await createThread(content);
        targetId = data.thread._id;
        const titlePreview = content.trim().split(/\s+/).slice(0, 7).join(' ');
        justCreatedRef.current = true;
        onFirstCreate?.(targetId, titlePreview);
      } catch {
        toast.error('Failed to create conversation.');
        setSending(false);
        return;
      }
    } else {
      setSending(true);
    }

    const tempMsg = { _id: `tmp-${Date.now()}`, role: 'user', content, createdAt: new Date() };
    setMessages((prev) => [...prev, tempMsg]);

    try {
      const { data } = await sendMessage(targetId, content, useRAG);
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== tempMsg._id),
        { ...tempMsg, _id: tempMsg._id + '-ok' },
        data.message,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== tempMsg._id));
      toast.error(err.response?.data?.error || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  /* ── Image generated inside chat ── */
  const handleImageGenerated = async (image) => {
    // Build an image message to display inline in the thread
    const imageMsg = {
      _id: `img-${image._id}`,
      role: 'assistant',
      content: `Generated: ${image.prompt}`,
      createdAt: new Date(),
      metadata: {
        type: 'image',
        imageId: image._id,
        imageData: image.imageData,
        imagePrompt: image.prompt,
        imageSize: image.size,
        imageQuality: image.quality,
      },
    };
    setMessages((prev) => [...prev, imageMsg]);
  };

  const displayTitle = threadTitle || (isNewThread ? 'New Conversation' : 'AI Assistant');

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-gray-50">
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-gray-200 bg-white px-5 py-3 shadow-sm">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* AI avatar */}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-indigo-600 shadow-sm">
            <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M5 14.5l-.75.75m15.3-.45-.75-.75M5 14.5V19a2.25 2.25 0 002.25 2.25h9.5A2.25 2.25 0 0019 19v-4.5" />
            </svg>
          </div>

          {/* Title — click to rename */}
          <div className="min-w-0 flex-1">
            {editingTitle ? (
              <input
                ref={titleInputRef}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => { if (e.key === 'Enter') commitTitle(); if (e.key === 'Escape') setEditingTitle(false); }}
                className="w-full rounded-md border border-primary-300 bg-primary-50 px-2 py-0.5 text-sm font-semibold text-gray-800 outline-none focus:ring-2 focus:ring-primary-300"
                maxLength={80}
              />
            ) : (
              <button
                onClick={startEditTitle}
                disabled={!threadId}
                className="group flex items-center gap-1.5 text-left disabled:cursor-default"
                title={threadId ? 'Click to rename' : undefined}
              >
                <p className="truncate text-sm font-semibold text-gray-800 max-w-xs">{displayTitle}</p>
                {threadId && (
                  <svg className="h-3 w-3 shrink-0 text-gray-300 opacity-0 transition group-hover:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
                  </svg>
                )}
              </button>
            )}
            <div className="mt-0.5 flex items-center gap-3">
              <span className="flex items-center gap-1 text-[10px] text-gray-400">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-400" />
                GPT-3.5 Turbo
              </span>
              {useRAG && (
                <span className="flex items-center gap-1 text-[10px] text-gray-400">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-blue-400" />
                  RAG active
                </span>
              )}
              {messages.length > 0 && (
                <span className="text-[10px] text-gray-300">
                  {messages.length} message{messages.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* RAG toggle */}
        <label className="flex cursor-pointer select-none items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 transition hover:bg-gray-200">
          <span className="text-xs font-medium text-gray-600">Documents</span>
          <div className="relative">
            <input type="checkbox" checked={useRAG} onChange={(e) => setUseRAG(e.target.checked)} className="sr-only" />
            <div className={`h-4 w-8 rounded-full transition-colors duration-200 ${useRAG ? 'bg-primary-600' : 'bg-gray-300'}`} />
            <div className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform duration-200 ${useRAG ? 'translate-x-4' : 'translate-x-0'}`} />
          </div>
        </label>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto space-y-1 px-4 py-6">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-2.5 w-2.5 animate-bounce rounded-full bg-primary-300" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
            <p className="text-xs text-gray-400">Loading messages…</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center pb-16 text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-100 to-indigo-100 shadow-sm">
              <svg className="h-8 w-8 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-700">Start the conversation</p>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-gray-400">
              Ask anything — analysis, writing, code, Q&A. Upload documents to unlock context-aware answers.
            </p>
          </div>
        ) : (
          messages.map((msg) => <MessageBubble key={msg._id} message={msg} />)
        )}

        {/* Typing indicator */}
        {sending && (
          <div className="flex items-end gap-2 px-2 py-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-indigo-600 shadow-sm">
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5" />
              </svg>
            </div>
            <div className="rounded-2xl rounded-bl-sm border border-gray-100 bg-white px-5 py-3.5 shadow-sm">
              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-300" style={{ animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {showImagePanel && (
        <FileAttachment
          onImageGenerated={handleImageGenerated}
          onClose={() => setShowImagePanel(false)}
        />
      )}
      <ChatInput
        onSend={handleSend}
        disabled={sending}
        onOpenImagePanel={() => setShowImagePanel((v) => !v)}
      />
    </div>
  );
};

export default ChatWindow;

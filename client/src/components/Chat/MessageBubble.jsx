import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import imageService from '../../services/imageService';

const CodeBlock = ({ node, inline, className, children, ...props }) => {
  const match = /language-(\w+)/.exec(className || '');
  if (!inline && match) {
    return (
      <SyntaxHighlighter style={oneDark} language={match[1]} PreTag="div" {...props}>
        {String(children).replace(/\n$/, '')}
      </SyntaxHighlighter>
    );
  }
  return (
    <code className="rounded bg-gray-100 px-1.5 py-0.5 text-sm font-mono text-rose-600" {...props}>
      {children}
    </code>
  );
};

const SourceList = ({ sources }) => {
  const [open, setOpen] = useState(false);
  if (!sources?.length) return null;
  return (
    <div className="mt-3 border-t border-gray-100 pt-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-xs font-medium text-primary-600 hover:text-primary-800 transition-colors"
      >
        <svg className={`h-3 w-3 transition-transform ${open ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
        {sources.length} source{sources.length > 1 ? 's' : ''}
      </button>
      {open && (
        <ul className="mt-2 space-y-1 pl-1">
          {sources.map((s, i) => (
            <li key={i} className="flex items-start gap-2 rounded-md bg-gray-50 px-2 py-1.5 text-xs text-gray-600">
              <svg className="mt-0.5 h-3 w-3 shrink-0 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span className="font-medium text-gray-700">{s.filename}</span>
              {s.pageNum > 1 && <span className="text-gray-400">p.{s.pageNum}</span>}
              {s.score != null && (
                <span className="ml-auto shrink-0 rounded-full bg-primary-50 px-1.5 py-0.5 text-[10px] text-primary-600">
                  {(s.score * 100).toFixed(0)}%
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const MessageBubble = ({ message }) => {
  const isUser = message.role === 'user';
  const isImageMessage = message.metadata?.type === 'image';
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const fmtTime = (d) =>
    new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownload = async () => {
    if (!message.metadata?.imageId) return;
    setDownloading(true);
    try {
      await imageService.downloadImage(message.metadata.imageId);
    } catch {
      // silent — user will see no toast here intentionally
    } finally {
      setDownloading(false);
    }
  };

  if (isUser) {
    return (
      <div className="flex items-end justify-end gap-2 px-2 py-1">
        <div className="flex max-w-[72%] flex-col items-end">
          <div className="rounded-2xl rounded-br-sm bg-gradient-to-br from-primary-600 to-indigo-600 px-4 py-3 shadow-md">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-white">{message.content}</p>
          </div>
          <p className="mt-1 text-[10px] text-gray-400">{fmtTime(message.createdAt)}</p>
        </div>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gray-600 to-gray-800 text-xs font-bold text-white shadow-sm">
          U
        </div>
      </div>
    );
  }

  // ── Image message bubble ────────────────────────────────────────────────────
  if (isImageMessage) {
    const { imageData, imagePrompt, imageSize, imageQuality } = message.metadata;
    return (
      <div className="group flex items-end gap-2 px-2 py-1">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 shadow-sm">
          <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <div className="flex max-w-[72%] flex-col">
          <div className="rounded-2xl rounded-bl-sm bg-white border border-gray-100 shadow-sm overflow-hidden">
            {imageData ? (
              <img
                src={imageData}
                alt={imagePrompt || 'Generated image'}
                className="max-w-full rounded-t-2xl object-contain"
                style={{ maxHeight: '400px' }}
              />
            ) : (
              <div className="flex h-32 items-center justify-center bg-gray-100 text-gray-400 text-xs">
                Image unavailable
              </div>
            )}
            <div className="px-3 py-2">
              <p className="text-xs text-gray-600 line-clamp-2">{imagePrompt}</p>
              <div className="mt-1.5 flex items-center gap-2">
                {imageSize && (
                  <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">{imageSize}</span>
                )}
                {imageQuality && (
                  <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">{imageQuality}</span>
                )}
                {message.metadata.imageId && (
                  <button
                    onClick={handleDownload}
                    disabled={downloading}
                    className="ml-auto flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                  >
                    <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    {downloading ? '…' : 'Download'}
                  </button>
                )}
              </div>
            </div>
          </div>
          <p className="mt-1 text-[10px] text-gray-400">{fmtTime(message.createdAt)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-end gap-2 px-2 py-1">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-indigo-600 shadow-sm">
        <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M5 14.5l-.75.75m15.3-.45-.75-.75" />
        </svg>
      </div>
      <div className="flex max-w-[72%] flex-col">
        <div className="relative rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-sm border border-gray-100">
          {/* Copy button */}
          <button
            onClick={handleCopy}
            title={copied ? 'Copied!' : 'Copy response'}
            className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-md text-gray-300 opacity-0 transition-all hover:bg-gray-100 hover:text-gray-600 group-hover:opacity-100"
          >
            {copied ? (
              <svg className="h-3.5 w-3.5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            )}
          </button>
          <div className="prose prose-sm max-w-none pr-5 text-gray-800 leading-relaxed">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code: CodeBlock,
                table: ({ children }) => (
                  <div className="overflow-x-auto my-3">
                    <table className="min-w-full border-collapse border border-gray-200 text-sm">
                      {children}
                    </table>
                  </div>
                ),
                thead: ({ children }) => (
                  <thead className="bg-gray-100">{children}</thead>
                ),
                th: ({ children }) => (
                  <th className="border border-gray-200 px-3 py-2 text-left font-semibold text-gray-700">
                    {children}
                  </th>
                ),
                td: ({ children }) => (
                  <td className="border border-gray-200 px-3 py-2 text-gray-700">
                    {children}
                  </td>
                ),
                tr: ({ children }) => (
                  <tr className="even:bg-gray-50">{children}</tr>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
          <SourceList sources={message.sources} />
        </div>
        <p className="mt-1 text-[10px] text-gray-400">{fmtTime(message.createdAt)}</p>
      </div>
    </div>
  );
};

export default MessageBubble;

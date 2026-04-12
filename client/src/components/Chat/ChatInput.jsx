import { useState, useRef } from 'react';

const ChatInput = ({ onSend, disabled, onOpenImagePanel }) => {
  const [value, setValue] = useState('');
  const textareaRef = useRef(null);

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    // If user typed /generate, open the image panel instead of sending
    if (trimmed.toLowerCase().startsWith('/generate')) {
      onOpenImagePanel?.();
      setValue('');
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
      return;
    }
    onSend(trimmed);
    setValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const handleInput = (e) => {
    setValue(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
  };

  const hasText = value.trim().length > 0;
  const isGenerateCommand = value.trim().toLowerCase().startsWith('/generate');

  return (
    <div className="border-t border-gray-100 bg-white px-4 pt-3 pb-4 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
      <div
        className={`flex items-end gap-3 rounded-2xl border bg-white px-4 py-3 shadow-sm transition-all duration-200 ${
          hasText
            ? 'border-primary-400 ring-2 ring-primary-100'
            : 'border-gray-200 focus-within:border-primary-400 focus-within:ring-2 focus-within:ring-primary-100'
        }`}
      >
        {/* Image generation trigger button */}
        <button
          type="button"
          onClick={onOpenImagePanel}
          disabled={disabled}
          className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 opacity-80 transition hover:opacity-100 disabled:opacity-40"
          title="Generate image (or type /generate)"
        >
          <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything… (or type /generate for images)"
          disabled={disabled}
          className="flex-1 resize-none bg-transparent text-sm leading-relaxed text-gray-800 placeholder-gray-400 outline-none disabled:opacity-50"
          style={{ minHeight: '36px' }}
        />

        {/* character hint */}
        {value.length > 0 && (
          <span className="mb-0.5 shrink-0 text-[10px] text-gray-300">{value.length}</span>
        )}

        {/* send / generate button */}
        <button
          onClick={submit}
          disabled={!hasText || disabled}
          className={`mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
            hasText && !disabled
              ? isGenerateCommand
                ? 'bg-gradient-to-br from-amber-500 to-orange-500 shadow-md hover:shadow-lg scale-100'
                : 'bg-gradient-to-br from-primary-600 to-indigo-600 shadow-md hover:shadow-lg hover:from-primary-700 hover:to-indigo-700 scale-100'
              : 'bg-gray-100 opacity-50'
          }`}
        >
          {isGenerateCommand ? (
            <svg
              className="h-4 w-4 text-white"
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          ) : (
            <svg
              className={`h-4 w-4 transition-transform duration-150 ${hasText && !disabled ? 'text-white -rotate-45' : 'text-gray-400'}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
            </svg>
          )}
        </button>
      </div>

      <p className="mt-2 text-center text-[10px] text-gray-400 tracking-wide">
        AI may make mistakes · Always verify important information
      </p>
    </div>
  );
};

export default ChatInput;


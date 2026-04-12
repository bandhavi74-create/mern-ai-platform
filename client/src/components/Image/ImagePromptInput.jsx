import { useState, useRef } from 'react';

const SIZES = ['1024x1024', '1536x1024', '1024x1536', 'auto'];
const QUALITIES = ['low', 'medium', 'high'];

const QUALITY_COST = { low: '$0.011', medium: '$0.042', high: '$0.167' };

const ImagePromptInput = ({ onGenerate, generating }) => {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState('1024x1024');
  const [quality, setQuality] = useState('low');
  const textareaRef = useRef(null);

  const canGenerate = prompt.trim().length > 0 && !generating;

  const handleSubmit = () => {
    if (!canGenerate) return;
    onGenerate({ prompt: prompt.trim(), size, quality });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Called by parent when a suggestion is selected
  ImagePromptInput.setPrompt = (text) => {
    setPrompt(text);
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  return (
    <div className="space-y-4">
      {/* Prompt textarea */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-sm font-medium text-gray-700">Describe your image</label>
          <span className={`text-xs ${prompt.length > 3800 ? 'text-red-500' : 'text-gray-400'}`}>
            {prompt.length}/4000
          </span>
        </div>
        <textarea
          ref={textareaRef}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="A majestic dragon soaring over a misty mountain range at dawn, digital art style…"
          disabled={generating}
          maxLength={4000}
          rows={4}
          className="w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 placeholder-gray-400 shadow-sm outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100 disabled:opacity-50"
        />
        <p className="mt-1 text-[10px] text-gray-400">Ctrl+Enter to generate · Model: gpt-image-1</p>
      </div>

      {/* Options row */}
      <div className="flex flex-wrap gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Size</label>
          <select
            value={size}
            onChange={(e) => setSize(e.target.value)}
            disabled={generating}
            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700 shadow-sm outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 disabled:opacity-50"
          >
            {SIZES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Quality</label>
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            disabled={generating}
            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700 shadow-sm outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 disabled:opacity-50"
          >
            {QUALITIES.map((q) => (
              <option key={q} value={q}>{q} ({QUALITY_COST[q]})</option>
            ))}
          </select>
        </div>

        {/* Generate button */}
        <div className="ml-auto flex items-end">
          <button
            onClick={handleSubmit}
            disabled={!canGenerate}
            className={`flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-md transition-all duration-200 ${
              canGenerate
                ? 'bg-gradient-to-br from-primary-600 to-indigo-600 text-white hover:shadow-lg hover:from-primary-700 hover:to-indigo-700'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            {generating ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Generating…
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Generate
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImagePromptInput;

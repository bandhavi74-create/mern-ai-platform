import { useState } from 'react';
import imageService from '../../services/imageService';
import toast from 'react-hot-toast';

const SIZES = ['1024x1024', '1536x1024', '1024x1536', 'auto'];
const QUALITIES = ['low', 'medium', 'high'];

// Inline image generation panel rendered inside ChatWindow
const FileAttachment = ({ onImageGenerated, onClose }) => {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState('1024x1024');
  const [quality, setQuality] = useState('low');
  const [generating, setGenerating] = useState(false);

  const canGenerate = prompt.trim().length > 0 && !generating;

  const handleGenerate = async () => {
    if (!canGenerate) return;
    setGenerating(true);
    const toastId = toast.loading('Generating image…');
    try {
      const image = await imageService.generateImage({
        prompt: prompt.trim(),
        size,
        quality,
      });
      toast.success('Image generated!', { id: toastId });
      onImageGenerated?.(image);
      onClose?.();
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to generate image.';
      toast.error(msg, { id: toastId });
    } finally {
      setGenerating(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleGenerate();
    }
    if (e.key === 'Escape') onClose?.();
  };

  return (
    <div className="border-t border-amber-100 bg-amber-50 px-4 py-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <svg className="h-4 w-4 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="text-xs font-semibold text-amber-800">Generate Image · gpt-image-1</span>
        </div>
        <button
          onClick={onClose}
          className="flex h-6 w-6 items-center justify-center rounded-md text-amber-500 hover:bg-amber-100 hover:text-amber-800"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <textarea
        autoFocus
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Describe the image you want to generate… (Ctrl+Enter to generate)"
        disabled={generating}
        maxLength={4000}
        rows={2}
        className="w-full resize-none rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 disabled:opacity-50"
      />

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select
          value={size}
          onChange={(e) => setSize(e.target.value)}
          disabled={generating}
          className="rounded-lg border border-amber-200 bg-white px-2 py-1 text-xs text-gray-600 outline-none focus:border-amber-400 disabled:opacity-50"
        >
          {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={quality}
          onChange={(e) => setQuality(e.target.value)}
          disabled={generating}
          className="rounded-lg border border-amber-200 bg-white px-2 py-1 text-xs text-gray-600 outline-none focus:border-amber-400 disabled:opacity-50"
        >
          {QUALITIES.map((q) => <option key={q} value={q}>{q}</option>)}
        </select>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-[10px] text-amber-600">{prompt.length}/4000</span>
          <button
            onClick={handleGenerate}
            disabled={!canGenerate}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
              canGenerate
                ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-sm'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {generating ? (
              <>
                <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Generating…
              </>
            ) : (
              'Generate'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FileAttachment;

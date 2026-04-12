import { useState, useRef } from 'react';
import ImagePromptInput from '../components/Image/ImagePromptInput';
import ImageGallery from '../components/Image/ImageGallery';
import PromptSuggestions from '../components/Image/PromptSuggestions';
import PromptHistory from '../components/Image/PromptHistory';
import imageService from '../services/imageService';
import toast from 'react-hot-toast';

const ImageGalleryPage = () => {
  const [generating, setGenerating] = useState(false);
  const [recentImages, setRecentImages] = useState([]);
  const [galleryRefreshKey, setGalleryRefreshKey] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const promptInputRef = useRef(null);

  const handleGenerate = async ({ prompt, size, quality, style }) => {
    setGenerating(true);
    const toastId = toast.loading('Generating image…');
    try {
      const image = await imageService.generateImage({ prompt, size, quality, style });
      setRecentImages((prev) => [image, ...prev.slice(0, 4)]);
      setGalleryRefreshKey((k) => k + 1);
      toast.success('Image generated!', { id: toastId });
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to generate image.';
      toast.error(msg, { id: toastId });
    } finally {
      setGenerating(false);
    }
  };

  const handleSuggestionSelect = (prompt) => {
    // Use the static setter we attached to ImagePromptInput
    ImagePromptInput.setPrompt?.(prompt);
    setShowSuggestions(false);
  };

  const handleHistorySelect = (prompt) => {
    ImagePromptInput.setPrompt?.(prompt);
    setShowHistory(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Image Gallery</h1>
          <p className="mt-1 text-sm text-gray-500">Generate stunning images with DALL-E 3</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setShowSuggestions((v) => !v); setShowHistory(false); }}
            className={`btn-secondary text-xs px-3 py-1.5 ${showSuggestions ? 'ring-2 ring-primary-200' : ''}`}
          >
            💡 Suggestions
          </button>
          <button
            onClick={() => { setShowHistory((v) => !v); setShowSuggestions(false); }}
            className={`btn-secondary text-xs px-3 py-1.5 ${showHistory ? 'ring-2 ring-primary-200' : ''}`}
          >
            🕒 Recent
          </button>
        </div>
      </div>

      {/* Prompt input card */}
      <div className="card">
        <ImagePromptInput onGenerate={handleGenerate} generating={generating} />
      </div>

      {/* Suggestions panel */}
      {showSuggestions && (
        <div className="card">
          <PromptSuggestions onSelect={handleSuggestionSelect} />
        </div>
      )}

      {/* History panel */}
      {showHistory && recentImages.length > 0 && (
        <div className="card">
          <PromptHistory history={recentImages} onSelect={handleHistorySelect} />
        </div>
      )}

      {/* Just generated preview */}
      {recentImages.length > 0 && (
        <div>
          <p className="mb-3 text-sm font-semibold text-gray-700">Just generated</p>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {recentImages.map((img) => (
              <div key={img._id} className="shrink-0 w-40 overflow-hidden rounded-xl border border-gray-100 shadow-sm">
                {img.imageData && (
                  <img
                    src={img.imageData}
                    alt={img.prompt}
                    className="h-40 w-40 object-cover"
                  />
                )}
                <div className="p-2">
                  <p className="line-clamp-1 text-[10px] text-gray-500">{img.prompt}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Gallery */}
      <div>
        <p className="mb-4 text-sm font-semibold text-gray-700">Your gallery</p>
        <ImageGallery refreshKey={galleryRefreshKey} />
      </div>
    </div>
  );
};

export default ImageGalleryPage;

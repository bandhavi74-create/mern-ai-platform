import { useState } from 'react';
import imageService from '../../services/imageService';
import toast from 'react-hot-toast';

const GeneratedImage = ({ image, onClose, onDelete, onVariation }) => {
  const [downloading, setDownloading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [isPublic, setIsPublic] = useState(image.isPublic);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await imageService.downloadImage(image._id);
    } catch {
      toast.error('Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this image permanently?')) return;
    try {
      await imageService.deleteImage(image._id);
      onDelete?.(image._id);
      onClose?.();
      toast.success('Image deleted.');
    } catch {
      toast.error('Failed to delete image.');
    }
  };

  const handleVariation = async () => {
    setCreating(true);
    try {
      const variation = await imageService.createVariation(image._id);
      onVariation?.(variation);
      toast.success('Variation created!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create variation.');
    } finally {
      setCreating(false);
    }
  };

  const handleTogglePublic = async () => {
    setToggling(true);
    try {
      const result = await imageService.togglePublic(image._id);
      setIsPublic(result.isPublic);
      toast.success(result.isPublic ? 'Image set to public.' : 'Image set to private.');
    } catch {
      toast.error('Failed to update visibility.');
    } finally {
      setToggling(false);
    }
  };

  const fmtMs = (ms) => ms > 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
          <h3 className="truncate text-sm font-semibold text-gray-800 max-w-md">{image.prompt}</h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Image */}
          <div className="flex flex-1 items-center justify-center bg-gray-50 p-4">
            {image.imageData ? (
              <img
                src={image.imageData}
                alt={image.prompt}
                className="max-h-full max-w-full rounded-xl object-contain shadow-md"
              />
            ) : (
              <div className="flex h-64 w-64 items-center justify-center rounded-xl bg-gray-200 text-gray-400">
                No image data
              </div>
            )}
          </div>

          {/* Side panel */}
          <div className="w-64 shrink-0 overflow-y-auto border-l border-gray-100 p-4 space-y-4">
            {/* Metadata */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Details</p>
              <div className="space-y-1.5">
                {[
                  ['Model', image.model || 'gpt-image-1'],
                  ['Size', image.size || '1024x1024'],
                  ['Quality', image.quality || 'low'],
                  ['Cost', `$${(image.cost || 0).toFixed(4)}`],
                  ['Time', fmtMs(image.generationTime || 0)],
                  ['Views', image.views || 0],
                  ['Downloads', image.downloads || 0],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">{label}</span>
                    <span className="text-xs font-medium text-gray-700">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Revised prompt */}
            {image.revisedPrompt && image.revisedPrompt !== image.prompt && (
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">Revised prompt</p>
                <p className="text-xs text-gray-600 leading-relaxed">{image.revisedPrompt}</p>
              </div>
            )}

            {/* Actions */}
            <div className="space-y-2 pt-2">
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="btn-primary w-full text-xs py-2"
              >
                {downloading ? 'Downloading…' : 'Download PNG'}
              </button>
              <button
                onClick={handleVariation}
                disabled={creating}
                className="btn-secondary w-full text-xs py-2"
              >
                {creating ? 'Creating…' : 'Create Variation'}
              </button>
              <button
                onClick={handleTogglePublic}
                disabled={toggling}
                className="btn-secondary w-full text-xs py-2"
              >
                {isPublic ? 'Set Private' : 'Set Public'}
              </button>
              <button
                onClick={handleDelete}
                className="btn-danger w-full text-xs py-2"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneratedImage;

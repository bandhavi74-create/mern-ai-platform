import { useState, useEffect } from 'react';
import imageService from '../../services/imageService';
import toast from 'react-hot-toast';

const ImageCard = ({ image, onDelete, onView, onTogglePublic }) => {
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [thumbSrc, setThumbSrc] = useState(image.imageData || null);
  const [thumbLoading, setThumbLoading] = useState(!image.imageData);

  // Lazy-fetch full base64 if the list response omitted imageData
  useEffect(() => {
    if (image.imageData) return;
    let cancelled = false;
    setThumbLoading(true);
    imageService.getImage(image._id)
      .then((full) => { if (!cancelled) setThumbSrc(full.imageData || null); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setThumbLoading(false); });
    return () => { cancelled = true; };
  }, [image._id, image.imageData]);

  const handleDownload = async (e) => {
    e.stopPropagation();
    setDownloading(true);
    try {
      await imageService.downloadImage(image._id);
    } catch {
      toast.error('Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this image?')) return;
    setDeleting(true);
    try {
      await imageService.deleteImage(image._id);
      onDelete?.(image._id);
      toast.success('Image deleted.');
    } catch {
      toast.error('Failed to delete image.');
      setDeleting(false);
    }
  };

  const handleTogglePublic = async (e) => {
    e.stopPropagation();
    setToggling(true);
    try {
      const result = await imageService.togglePublic(image._id);
      onTogglePublic?.(image._id, result.isPublic);
      toast.success(result.isPublic ? 'Image set to public.' : 'Image set to private.');
    } catch {
      toast.error('Failed to update visibility.');
    } finally {
      setToggling(false);
    }
  };

  return (
    <div
      className="group relative cursor-pointer overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md"
      onClick={() => onView?.(image)}
    >
      {/* Image thumbnail */}
      <div className="aspect-square w-full overflow-hidden bg-gray-100">
        {thumbSrc ? (
          <img
            src={thumbSrc}
            alt={image.prompt}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-300">
            {thumbLoading ? (
              <svg className="h-8 w-8 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            ) : (
              <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            )}
          </div>
        )}
      </div>

      {/* Hover overlay with actions */}
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        <div className="p-3">
          {/* Quick actions */}
          <div className="mb-2 flex items-center justify-end gap-2">
            <button
              onClick={handleTogglePublic}
              disabled={toggling}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/40"
              title={image.isPublic ? 'Set private' : 'Set public'}
            >
              {image.isPublic ? (
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              )}
            </button>
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/40"
              title="Download"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-500/70 text-white backdrop-blur-sm transition hover:bg-red-600"
              title="Delete"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom info bar */}
      <div className="px-3 py-2">
        <p className="line-clamp-1 text-xs text-gray-700">{image.prompt}</p>
        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
          <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500">{image.size || '1024x1024'}</span>
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${image.quality === 'hd' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500'}`}>
            {image.quality || 'standard'}
          </span>
          {image.isPublic && (
            <span className="rounded-full bg-green-100 px-1.5 py-0.5 text-[10px] text-green-700">public</span>
          )}
          <span className="ml-auto flex items-center gap-1 text-[10px] text-gray-400">
            <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            {image.downloads || 0}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ImageCard;

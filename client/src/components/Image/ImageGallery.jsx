import { useState, useEffect, useCallback } from 'react';
import imageService from '../../services/imageService';
import ImageCard from './ImageCard';
import GeneratedImage from './GeneratedImage';
import toast from 'react-hot-toast';

const ImageGallery = ({ refreshKey }) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [filterQuality, setFilterQuality] = useState('');
  const [filterSize, setFilterSize] = useState('');
  const [sortDesc, setSortDesc] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  const fetchImages = useCallback(async (pageNum = 1) => {
    setLoading(true);
    try {
      const result = await imageService.getAllImages({ page: pageNum, limit: 20 });
      setImages(result.images || []);
      setTotalPages(result.totalPages || 1);
      setPage(pageNum);
    } catch {
      toast.error('Failed to load images.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchImages(1);
  }, [fetchImages, refreshKey]);

  // Client-side filtering and sorting
  const filtered = images
    .filter((img) => {
      const matchSearch = !search || img.prompt.toLowerCase().includes(search.toLowerCase());
      const matchQuality = !filterQuality || img.quality === filterQuality;
      const matchSize = !filterSize || img.size === filterSize;
      return matchSearch && matchQuality && matchSize;
    })
    .sort((a, b) => {
      const da = new Date(a.createdAt).getTime();
      const db = new Date(b.createdAt).getTime();
      return sortDesc ? db - da : da - db;
    });

  const handleView = async (img) => {
    setViewLoading(true);
    try {
      // Fetch full image with base64 data
      const full = await imageService.getImage(img._id);
      setSelectedImage(full);
    } catch {
      toast.error('Failed to load image.');
    } finally {
      setViewLoading(false);
    }
  };

  const handleDelete = (id) => {
    setImages((prev) => prev.filter((img) => img._id !== id));
  };

  const handleTogglePublic = (id, isPublic) => {
    setImages((prev) =>
      prev.map((img) => (img._id === id ? { ...img, isPublic } : img))
    );
    if (selectedImage?._id === id) {
      setSelectedImage((prev) => prev && { ...prev, isPublic });
    }
  };

  const handleVariation = (newImage) => {
    setImages((prev) => [newImage, ...prev]);
    setSelectedImage(newImage);
  };

  return (
    <div className="space-y-5">
      {/* Filters bar */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Search prompts…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input w-48 text-sm py-1.5"
        />
        <select
          value={filterQuality}
          onChange={(e) => setFilterQuality(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700 shadow-sm outline-none focus:border-primary-400"
        >
          <option value="">All qualities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <select
          value={filterSize}
          onChange={(e) => setFilterSize(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700 shadow-sm outline-none focus:border-primary-400"
        >
          <option value="">All sizes</option>
          <option value="1024x1024">1024×1024</option>
          <option value="1536x1024">1536×1024</option>
          <option value="1024x1536">1024×1536</option>
          <option value="auto">Auto</option>
        </select>
        <button
          onClick={() => setSortDesc((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-600 shadow-sm hover:bg-gray-50"
        >
          {sortDesc ? 'Newest first' : 'Oldest first'}
          <svg className={`h-3 w-3 transition-transform ${sortDesc ? '' : 'rotate-180'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <span className="ml-auto text-xs text-gray-400">{filtered.length} image{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-2xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center text-gray-400">
          <svg className="mb-3 h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-sm font-medium">No images yet</p>
          <p className="mt-1 text-xs">Generate your first image above!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((img) => (
            <ImageCard
              key={img._id}
              image={img}
              onDelete={handleDelete}
              onView={handleView}
              onTogglePublic={handleTogglePublic}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => fetchImages(page - 1)}
            disabled={page <= 1}
            className="btn-secondary text-xs px-3 py-1 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
          <button
            onClick={() => fetchImages(page + 1)}
            disabled={page >= totalPages}
            className="btn-secondary text-xs px-3 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* Full image modal */}
      {viewLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="flex flex-col items-center gap-3 text-white">
            <svg className="h-8 w-8 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            <p className="text-sm">Loading image…</p>
          </div>
        </div>
      )}
      {selectedImage && !viewLoading && (
        <GeneratedImage
          image={selectedImage}
          onClose={() => setSelectedImage(null)}
          onDelete={handleDelete}
          onVariation={handleVariation}
        />
      )}
    </div>
  );
};

export default ImageGallery;

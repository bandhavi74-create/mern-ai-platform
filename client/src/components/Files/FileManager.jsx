import { useState, useEffect, useCallback } from 'react';
import { listFiles, deleteFile, analyzeData } from '../../services/fileService';
import FileUpload from './FileUpload';
import toast from 'react-hot-toast';

const STATUS_BADGE = {
  pending:    'bg-gray-100 text-gray-500',
  processing: 'bg-blue-100 text-blue-700',
  processed:  'bg-green-100 text-green-700',
  failed:     'bg-red-100 text-red-600',
};

const FileManager = () => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [analysisFileId, setAnalysisFileId] = useState(null);
  const [query, setQuery] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analysing, setAnalysing] = useState(false);

  const fetchFiles = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await listFiles(1, 50);
      setFiles(data.files || []);
    } catch {
      toast.error('Failed to fetch files.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFiles(); }, [fetchFiles]);

  const handleDelete = async (fileId, name) => {
    if (!window.confirm(`Delete "${name}"? This will also remove its vector chunks.`)) return;
    try {
      await deleteFile(fileId);
      toast.success('File deleted.');
      fetchFiles();
    } catch {
      toast.error('Failed to delete file.');
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!analysisFileId || !query.trim()) return;
    setAnalysing(true);
    setAnalysisResult(null);
    try {
      const { data } = await analyzeData(analysisFileId, query.trim());
      setAnalysisResult(data.answer);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Analysis failed.');
    } finally {
      setAnalysing(false);
    }
  };

  const fmtSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-xl font-bold text-gray-900">File Manager</h1>
        <p className="mt-1 text-sm text-gray-500">Upload documents to the AI knowledge base (admin only).</p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Upload Files</h2>
        <FileUpload onUploaded={fetchFiles} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Uploaded Files</h2>
        {loading ? (
          <p className="text-sm text-gray-400">Loading...</p>
        ) : files.length === 0 ? (
          <p className="text-sm text-gray-400">No files uploaded yet.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {['Name', 'Type', 'Size', 'Status', 'Chunks', 'Actions'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {files.map((f) => (
                  <tr key={f._id} className="hover:bg-gray-50">
                    <td className="max-w-xs truncate px-4 py-3 text-sm text-gray-800">{f.originalName}</td>
                    <td className="px-4 py-3 text-xs font-medium uppercase text-gray-500">{f.fileType}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{fmtSize(f.fileSize)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[f.processingStatus] || STATUS_BADGE.pending}`}>
                        {f.processingStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{f.chunkCount ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {(f.fileType === 'xlsx' || f.fileType === 'csv') && f.processingStatus === 'processed' && (
                          <button
                            onClick={() => setAnalysisFileId(f._id)}
                            className="text-xs text-primary-600 hover:text-primary-800"
                          >
                            Analyze
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(f._id, f.originalName)}
                          className="text-xs text-red-500 hover:text-red-700"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {analysisFileId && (
        <section className="rounded-xl border border-primary-100 bg-primary-50 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-primary-800">
              Analyze: {files.find((f) => f._id === analysisFileId)?.originalName}
            </h2>
            <button onClick={() => { setAnalysisFileId(null); setAnalysisResult(null); }} className="text-xs text-gray-400 hover:text-gray-600">
              Close
            </button>
          </div>
          <form onSubmit={handleAnalyze} className="mt-4 flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a question about the data..."
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-200"
            />
            <button
              type="submit"
              disabled={analysing || !query.trim()}
              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
            >
              {analysing ? 'Analysing...' : 'Ask'}
            </button>
          </form>
          {analysisResult && (
            <div className="mt-4 rounded-lg bg-white p-4 text-sm text-gray-700 whitespace-pre-wrap">
              {analysisResult}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default FileManager;

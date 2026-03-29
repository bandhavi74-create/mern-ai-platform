import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { uploadFile, getFileStatus } from '../../services/fileService';
import toast from 'react-hot-toast';

const ACCEPTED = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'text/csv': ['.csv'],
};

const StatusBadge = ({ status }) => {
  const map = {
    pending:    'bg-gray-100 text-gray-600',
    processing: 'bg-blue-100 text-blue-700',
    processed:  'bg-green-100 text-green-700',
    failed:     'bg-red-100 text-red-600',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${map[status] || map.pending}`}>
      {status}
    </span>
  );
};

const FileUpload = ({ onUploaded }) => {
  const [uploads, setUploads] = useState([]);

  const pollStatus = useCallback((fileId, index) => {
    const poll = async () => {
      try {
        const { data } = await getFileStatus(fileId);
        const s = data.file.processingStatus;
        setUploads((prev) =>
          prev.map((u, i) => (i === index ? { ...u, status: s } : u))
        );
        if (s === 'processing' || s === 'pending') {
          setTimeout(poll, 3000);
        } else if (s === 'processed') {
          onUploaded?.();
        }
      } catch {
        // stop polling silently
      }
    };
    setTimeout(poll, 2000);
  }, [onUploaded]);

  const onDrop = useCallback(async (acceptedFiles) => {
    for (const file of acceptedFiles) {
      const newEntry = { name: file.name, progress: 0, fileId: null, status: 'pending' };
      let index;
      setUploads((prev) => {
        index = prev.length;
        return [...prev, newEntry];
      });

      const formData = new FormData();
      formData.append('file', file);

      try {
        const { data } = await uploadFile(formData, (evt) => {
          const pct = Math.round((evt.loaded * 100) / evt.total);
          setUploads((prev) =>
            prev.map((u, i) => (i === index ? { ...u, progress: pct } : u))
          );
        });
        const fileId = data.file._id;
        setUploads((prev) =>
          prev.map((u, i) => (i === index ? { ...u, fileId, status: 'processing', progress: 100 } : u))
        );
        pollStatus(fileId, index);
        toast.success(`${file.name} uploaded. Processing...`);
      } catch (err) {
        setUploads((prev) =>
          prev.map((u, i) => (i === index ? { ...u, status: 'failed' } : u))
        );
        toast.error(err.response?.data?.error || `Failed to upload ${file.name}`);
      }
    }
  }, [pollStatus]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxSize: 10 * 1024 * 1024,
    multiple: true,
  });

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition ${
          isDragActive ? 'border-primary-500 bg-primary-50' : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
        }`}
      >
        <input {...getInputProps()} />
        <svg className="mx-auto mb-3 h-10 w-10 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <p className="text-sm text-gray-500">
          {isDragActive ? 'Drop files here...' : 'Drag & drop files here, or click to select'}
        </p>
        <p className="mt-1 text-xs text-gray-400">PDF, DOCX, TXT, XLSX, CSV — max 10 MB each</p>
      </div>

      {uploads.length > 0 && (
        <ul className="space-y-2">
          {uploads.map((u, i) => (
            <li key={i} className="rounded-lg border border-gray-100 bg-white px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="truncate text-sm text-gray-700">{u.name}</span>
                <StatusBadge status={u.status} />
              </div>
              {u.progress > 0 && u.progress < 100 && (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-primary-500 transition-all" style={{ width: `${u.progress}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default FileUpload;

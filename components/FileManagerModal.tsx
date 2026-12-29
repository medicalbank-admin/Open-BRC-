'use client';

import React, { useState } from 'react';
import { Download, Trash2, Upload, X } from 'lucide-react';
import { createMockChecksum } from '@/lib/api';
import { formatFileSize } from '@/lib/citations';
import { ObrcRecord, RecordFile } from '@/lib/types';
import { useApp } from './AppContext';

interface FileManagerModalProps {
  record: ObrcRecord;
  onClose: () => void;
}

export function FileManagerModal({ record, onClose }: FileManagerModalProps) {
  const { updateFiles, showNotice } = useApp();
  const [label, setLabel] = useState('Full document PDF');
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) {
      setError('File exceeds 50 MB limit.');
      return;
    }

    const newFile: RecordFile = {
      id: `file-${Date.now()}`,
      filename: f.name,
      sizeBytes: f.size,
      mimeType: f.type || 'application/octet-stream',
      label: label.trim() || f.name,
      checksumSha256: createMockChecksum(`${f.name}:${f.size}:${Date.now()}`),
      uploadedAt: new Date().toISOString().slice(0, 10),
      version: record.version,
    };

    if (replaceId) {
      const next = record.files.map((item) => (item.id === replaceId ? newFile : item));
      updateFiles(record.obrcId, next, `Replaced file with ${newFile.filename} on ${record.obrcId}.`);
      setReplaceId(null);
      showNotice(`Replaced file with ${newFile.filename}.`);
    } else {
      updateFiles(
        record.obrcId,
        [...record.files, newFile],
        `Uploaded ${newFile.filename} to ${record.obrcId}.`
      );
      showNotice(`Added file ${newFile.filename}.`);
    }
    e.target.value = '';
  };

  const handleRemove = (fileId: string, filename: string) => {
    const next = record.files.filter((f) => f.id !== fileId);
    updateFiles(record.obrcId, next, `Removed file ${filename} from ${record.obrcId}.`);
    showNotice(`Removed ${filename}.`);
  };

  const handleDownloadMock = (filename: string) => {
    const blob = new Blob(
      [`OBRC Mock File Download\nRecord: ${record.obrcId}\nFilename: ${filename}\n`],
      { type: 'text/plain;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="files-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[780px] max-h-[88vh] overflow-y-auto bg-white border-2 border-[#244B73]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 bg-[#F7F8FA] border-b border-[#D7DBE0]">
          <h2 id="files-modal-title" className="text-[16px] font-bold text-[#1A1A1A]">
            Manage Files — {record.obrcId}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close file manager"
            className="p-1 text-[#1A1A1A] hover:bg-[#E8EEF5] border border-transparent hover:border-[#244B73] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="border border-dashed border-[#8C959F] bg-[#F7F8FA] p-3.5 space-y-2">
            <div className="text-[13px] font-bold flex items-center gap-1.5">
              <Upload className="w-4 h-4" aria-hidden="true" />
              {replaceId ? 'Select replacement file' : 'Upload new file'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label htmlFor="fm-label" className="block text-[12px] mb-0.5">
                  File label / description
                </label>
                <input
                  id="fm-label"
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="obrc-input w-full text-[13px]"
                />
              </div>
              <div>
                <label htmlFor="fm-input" className="block text-[12px] mb-0.5">
                  Choose file (max 50 MB)
                </label>
                <input
                  id="fm-input"
                  type="file"
                  onChange={handleUpload}
                  className="text-[12px] block w-full"
                />
              </div>
            </div>
            {replaceId && (
              <button
                type="button"
                onClick={() => setReplaceId(null)}
                className="text-[12px] text-[#1A5FB4] underline cursor-pointer"
              >
                Cancel replacement
              </button>
            )}
            {error && (
              <p role="alert" className="text-[12px] text-[#8B1E1E]">
                {error}
              </p>
            )}
          </div>

          {record.files.length === 0 ? (
            <p className="text-[13px] text-[#555555]">No files attached to this record.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="obrc-table text-[12px]">
                <thead>
                  <tr>
                    <th>Filename / Label</th>
                    <th>Size</th>
                    <th>Type</th>
                    <th>SHA-256 Checksum</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {record.files.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <div className="font-semibold">{f.filename}</div>
                        <div className="text-[#555555]">{f.label}</div>
                      </td>
                      <td className="tabular-nums whitespace-nowrap">
                        {formatFileSize(f.sizeBytes)}
                      </td>
                      <td className="whitespace-nowrap">{f.mimeType}</td>
                      <td>
                        <code className="text-[11px]">{f.checksumSha256.slice(0, 14)}…</code>
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDownloadMock(f.filename)}
                            className="obrc-btn obrc-btn-sm"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            DL
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplaceId(f.id)}
                            className="obrc-btn obrc-btn-sm"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemove(f.id, f.filename)}
                            aria-label={`Remove ${f.filename}`}
                            className="obrc-btn obrc-btn-danger obrc-btn-sm"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

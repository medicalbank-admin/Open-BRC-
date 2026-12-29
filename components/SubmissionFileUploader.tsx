'use client';

import React, { useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { formatFileSize } from '@/lib/citations';
import {
  FILE_CATEGORY_META,
  SubmissionFile,
  SubmissionFileCategory,
} from '@/lib/types';

interface SubmissionFileUploaderProps {
  submissionId: string;
  manuscriptId: string;
  category: SubmissionFileCategory;
  files: SubmissionFile[];
  onChangeFiles: (next: SubmissionFile[]) => void;
  extraContent?: React.ReactNode;
  note?: string;
}

export function SubmissionFileUploader({
  submissionId,
  manuscriptId,
  category,
  files,
  onChangeFiles,
  extraContent,
  note,
}: SubmissionFileUploaderProps) {
  const meta = FILE_CATEGORY_META[category];
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replaceId, setReplaceId] = useState<string | null>(null);

  const categoryFiles = files.filter((f) => f.category === category);

  const processFiles = async (incoming: File[]) => {
    setError(null);
    if (incoming.length === 0) return;

    if (!manuscriptId) { setError('Your secure draft is still being prepared. Please wait and try again.'); return; }
    const accepted: SubmissionFile[] = [];
    for (const f of incoming) {
      const lower = f.name.toLowerCase();
      const validExt = meta.allowedExtensions.some((ext) => lower.endsWith(ext));
      if (!validExt) {
        setError(
          `File "${f.name}" has an unsupported format. Allowed: ${meta.allowedExtensions.join(', ')}.`
        );
        continue;
      }
      if (f.size > meta.maxMb * 1024 * 1024) {
        setError(`File "${f.name}" exceeds the ${meta.maxMb} MB maximum size limit.`);
        continue;
      }
      const ext = lower.slice(lower.lastIndexOf('.'));
      const form = new FormData();
      form.append('file', f);
      form.append('manuscriptId', manuscriptId);
      form.append('category', category);
      try {
        const response = await fetch('/api/manuscripts/upload', { method: 'POST', body: form });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || 'Upload failed.');
        const row = payload.file;
        accepted.push({
          id: row.id,
          submissionId,
          category,
          filename: row.original_filename,
          originalFilename: row.original_filename,
          mimeType: row.mime_type || f.type || 'application/octet-stream',
          sizeBytes: Number(row.size_bytes || f.size),
          uploadStatus: 'uploaded',
          checksum: row.sha256 || '',
          uploadedAt: String(row.created_at || new Date().toISOString()).slice(0, 10),
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : `Upload failed for ${f.name}.`);
      }
    }

    if (accepted.length === 0) return;

    if (replaceId) {
      const replacement = accepted[0];
      onChangeFiles(files.map((item) => (item.id === replaceId ? replacement : item)));
      setReplaceId(null);
    } else if (!meta.multiple) {
      const others = files.filter((item) => item.category !== category);
      onChangeFiles([...others, accepted[0]]);
    } else {
      onChangeFiles([...files, ...accepted]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    processFiles(Array.from(e.dataTransfer.files || []));
  };

  const inputId = `upload-${category}`;

  return (
    <div className="border border-[#D7DBE0] bg-white p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <label htmlFor={inputId} className="text-[14px] font-bold text-[#1A1A1A]">
            {meta.label}{' '}
            {meta.required ? (
              <span className="text-[#8B1E1E] text-[12px]">(Required)</span>
            ) : (
              <span className="text-[#555555] text-[12px] font-normal">(Optional)</span>
            )}
          </label>
          <p className="text-[12px] text-[#555555]">{meta.description}</p>
        </div>
        <span className="text-[11px] text-[#555555] tabular-nums">
          Max {meta.maxMb} MB · {meta.allowedExtensions.join(', ')}
        </span>
      </div>

      {extraContent}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`border border-dashed p-3 text-[13px] ${
          dragging
            ? 'border-[#244B73] bg-[#E8EEF5]'
            : 'border-[#8C959F] bg-[#F7F8FA]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#1A1A1A]">
            <Upload className="w-4 h-4 text-[#244B73] shrink-0" aria-hidden="true" />
            <span>
              {replaceId
                ? 'Drop or choose a replacement file'
                : meta.multiple
                ? 'Drag and drop file(s) here, or select from disk'
                : 'Drag and drop file here, or select from disk'}
            </span>
          </div>
          <input
            id={inputId}
            type="file"
            accept={meta.accept}
            multiple={meta.multiple && !replaceId}
            onChange={(e) => {
              processFiles(Array.from(e.target.files || []));
              e.target.value = '';
            }}
            className="text-[12px]"
          />
        </div>
        {replaceId && (
          <button
            type="button"
            onClick={() => setReplaceId(null)}
            className="mt-1.5 text-[12px] text-[#1A5FB4] underline cursor-pointer"
          >
            Cancel replacement
          </button>
        )}
      </div>

      {note && <p className="text-[12px] text-[#555555]">{note}</p>}

      {error && (
        <p role="alert" className="text-[12px] text-[#8B1E1E] font-semibold">
          {error}
        </p>
      )}

      {categoryFiles.length > 0 && (
        <div className="overflow-x-auto">
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th>Original Filename</th>
                <th>Size</th>
                <th>Type</th>
                <th>Status</th>
                <th className="w-[140px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {categoryFiles.map((f) => (
                <tr key={f.id}>
                  <td>
                    <div className="font-semibold text-[#1A1A1A]">{f.originalFilename}</div>
                    <div className="text-[11px] text-[#555555]">
                      SHA-256: <code>{f.checksum.slice(0, 14)}…</code>
                    </div>
                  </td>
                  <td className="tabular-nums whitespace-nowrap">
                    {formatFileSize(f.sizeBytes)}
                  </td>
                  <td className="whitespace-nowrap">{f.mimeType || 'document'}</td>
                  <td className="uppercase font-semibold text-[#1E4629] whitespace-nowrap">
                    {f.uploadStatus}
                  </td>
                  <td className="whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReplaceId(f.id)}
                        className="obrc-btn obrc-btn-sm"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${f.originalFilename}`}
                        onClick={async () => {
                          try {
                            const response = await fetch('/api/manuscripts/files/' + encodeURIComponent(f.id), { method: 'DELETE' });
                            const payload = await response.json();
                            if (!response.ok) throw new Error(payload.error || 'Could not remove stored file.');
                            onChangeFiles(files.filter((item) => item.id !== f.id));
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Could not remove stored file.');
                          }
                        }}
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
  );
}

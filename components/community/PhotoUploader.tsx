'use client';

import React, { useRef, useState } from 'react';

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

interface PhotoUploaderProps {
  id: string;
  label: string;
  photoUrl?: string;
  photoAlt?: string;
  onChangePhoto: (dataUrl: string | undefined) => void;
  onChangeAlt?: (alt: string) => void;
  showAltInput?: boolean;
  helperText?: string;
}

export function PhotoUploader({
  id,
  label,
  photoUrl,
  photoAlt = '',
  onChangePhoto,
  onChangeAlt,
  showAltInput = true,
  helperText = 'JPG or PNG image, maximum 2 MB. Square preview shown.',
}: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Invalid file format. Upload a JPG or PNG image only.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    if (file.size > MAX_BYTES) {
      setError('File exceeds the 2 MB maximum size limit.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangePhoto(reader.result);
      }
    };
    reader.onerror = () => {
      setError('Unable to read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = () => {
    setError(null);
    onChangePhoto(undefined);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-[13px] font-bold text-[#1A1A1A]">
        {label}
      </label>
      <p className="text-[12px] text-[#555555]">{helperText}</p>

      <div className="flex flex-wrap items-start gap-4">
        <div className="w-[112px] h-[112px] border border-[#D7DBE0] bg-[#F7F8FA] flex items-center justify-center shrink-0 overflow-hidden">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt={photoAlt || 'Uploaded profile photo preview'}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[11px] uppercase tracking-[0.04em] text-[#555555] text-center px-2">
              No photo
            </span>
          )}
        </div>

        <div className="flex-1 min-w-[220px] space-y-2">
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            className="block w-full text-[13px] border border-[#D7DBE0] bg-white p-1.5"
          />

          {photoUrl && (
            <button
              type="button"
              onClick={handleRemove}
              className="obrc-btn obrc-btn-danger obrc-btn-sm"
            >
              Remove photo
            </button>
          )}

          {showAltInput && onChangeAlt && (
            <div>
              <label htmlFor={`${id}-alt`} className="block text-[12px] font-semibold mb-1">
                Photo alt text (for public display)
              </label>
              <input
                id={`${id}-alt`}
                type="text"
                value={photoAlt}
                onChange={(e) => onChangeAlt(e.target.value)}
                placeholder="e.g., Portrait of Dr. Jane Doe"
                className="obrc-input w-full"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-[12px] text-[#8B1E1E] font-semibold">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

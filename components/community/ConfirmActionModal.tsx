'use client';

import React, { useEffect } from 'react';

interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  requireNote?: boolean;
  noteLabel?: string;
  noteValue?: string;
  onChangeNote?: (val: string) => void;
  noteError?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmActionModal({
  open,
  title,
  message,
  confirmLabel,
  danger = false,
  requireNote = false,
  noteLabel = 'Decision note (visible to applicant)',
  noteValue = '',
  onChangeNote,
  noteError,
  onConfirm,
  onCancel,
}: ConfirmActionModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-[480px] border-2 border-[#244B73] bg-white p-5 space-y-4">
        <h2 id="confirm-modal-title" className="text-[18px] font-bold text-[#1A1A1A]">
          {title}
        </h2>
        <p className="text-[14px] text-[#1A1A1A]">{message}</p>

        {requireNote && onChangeNote && (
          <div>
            <label htmlFor="confirm-modal-note" className="block text-[13px] font-bold mb-1">
              {noteLabel} <span className="text-[#8B1E1E]">*</span>
            </label>
            <textarea
              id="confirm-modal-note"
              rows={3}
              value={noteValue}
              onChange={(e) => onChangeNote(e.target.value)}
              className="obrc-textarea w-full"
            />
            {noteError && (
              <p role="alert" className="mt-1 text-[12px] font-semibold text-[#8B1E1E]">
                {noteError}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#D7DBE0]">
          <button type="button" onClick={onCancel} className="obrc-btn">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={danger ? 'obrc-btn obrc-btn-danger font-bold' : 'obrc-btn obrc-btn-primary'}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

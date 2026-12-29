'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { ObrcRecord } from '@/lib/types';
import {
  generateApaCitation,
  generateBibTeX,
  generatePlainCitation,
  generateRIS,
} from '@/lib/citations';

type FormatKey = 'plain' | 'apa' | 'bibtex' | 'ris';

interface CiteModalProps {
  record: ObrcRecord;
  open: boolean;
  onClose: () => void;
}

export function CiteModal({ record, open, onClose }: CiteModalProps) {
  const [format, setFormat] = useState<FormatKey>('plain');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleClose = () => {
    setCopied(false);
    onClose();
  };

  if (!open) return null;

  const contentMap: Record<FormatKey, string> = {
    plain: generatePlainCitation(record),
    apa: generateApaCitation(record),
    bibtex: generateBibTeX(record),
    ris: generateRIS(record),
  };

  const currentText = contentMap[format];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const ext = format === 'bibtex' ? 'bib' : format === 'ris' ? 'ris' : 'txt';
    const blob = new Blob([currentText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${record.obrcId}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cite-modal-title"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[640px] bg-white border-2 border-[#244B73]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 bg-[#F7F8FA] border-b border-[#D7DBE0]">
          <h2 id="cite-modal-title" className="text-[16px] font-bold text-[#1A1A1A]">
            Cite — {record.obrcId}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close citation dialog"
            className="p-1 text-[#1A1A1A] hover:bg-[#E8EEF5] border border-transparent hover:border-[#244B73] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4">
          <div
            role="tablist"
            aria-label="Citation format"
            className="flex flex-wrap border-b border-[#D7DBE0] mb-3"
          >
            {(
              [
                { key: 'plain', label: 'Plain' },
                { key: 'apa', label: 'APA' },
                { key: 'bibtex', label: 'BibTeX' },
                { key: 'ris', label: 'RIS' },
              ] as { key: FormatKey; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={format === tab.key}
                onClick={() => {
                  setFormat(tab.key);
                  setCopied(false);
                }}
                className={`px-3.5 py-1.5 text-[13px] font-semibold border border-b-0 mr-1 cursor-pointer ${
                  format === tab.key
                    ? 'bg-white border-[#244B73] text-[#1A1A1A] -mb-px pb-[7px]'
                    : 'bg-[#F7F8FA] border-[#D7DBE0] text-[#1A5FB4] hover:bg-[#E8EEF5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <pre className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 text-[12px] leading-[1.5] whitespace-pre-wrap break-words font-mono text-[#1A1A1A] max-h-[260px] overflow-auto">
            {currentText}
          </pre>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="obrc-btn obrc-btn-primary"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy citation
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="obrc-btn"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download .{format === 'bibtex' ? 'bib' : format === 'ris' ? 'ris' : 'txt'}
              </button>
            </div>
            <button type="button" onClick={handleClose} className="obrc-btn">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

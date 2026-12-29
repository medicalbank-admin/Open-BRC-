'use client';

import React from 'react';
import Link from 'next/link';

interface ApplicationFormWrapperProps {
  title: string;
  subtitle: string;
  phase: 'edit' | 'review' | 'submitted';
  draftId?: string;
  error?: string | null;
  children: React.ReactNode;
}

export function ApplicationFormWrapper({
  title,
  subtitle,
  phase,
  draftId,
  error,
  children,
}: ApplicationFormWrapperProps) {
  const steps = [
    { key: 'edit', label: '1. Application Details' },
    { key: 'review', label: '2. Review Before Submit' },
    { key: 'submitted', label: '3. Confirmation' },
  ] as const;

  return (
    <div className="obrc-container py-6 max-w-[920px]">
      <div className="border-b border-[#D7DBE0] pb-3 mb-4">
        <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] leading-tight">
          {title}
        </h1>
        <p className="text-[14px] text-[#555555] mt-1 max-w-[74ch]">{subtitle}</p>
        {draftId && phase !== 'submitted' && (
          <p className="text-[12px] text-[#555555] mt-1">
            Working reference: <code className="text-[#1A1A1A]">{draftId}</code>
          </p>
        )}
      </div>

      <ol
        aria-label="Application progress"
        className="grid grid-cols-1 sm:grid-cols-3 border border-[#D7DBE0] mb-5 text-[12px]"
      >
        {steps.map((step) => {
          const active = step.key === phase;
          return (
            <li
              key={step.key}
              aria-current={active ? 'step' : undefined}
              className={`px-3 py-2 border-b sm:border-b-0 sm:border-r last:border-r-0 last:border-b-0 border-[#D7DBE0] ${
                active
                  ? 'bg-[#244B73] text-white font-bold'
                  : 'bg-[#F7F8FA] text-[#555555]'
              }`}
            >
              {step.label}
            </li>
          );
        })}
      </ol>

      {error && (
        <div
          role="alert"
          className="border border-[#8B1E1E] bg-[#FBEAEA] px-3.5 py-2.5 mb-4 text-[13px] text-[#7A1C1C]"
        >
          <strong>Please correct the following:</strong> {error}
        </div>
      )}

      {children}
    </div>
  );
}

export function AuthorSignInRequiredNotice({ message }: { message: string }) {
  return (
    <div className="obrc-container py-8 max-w-[680px]">
      <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-3">Author Sign In Required</h1>
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[14px] space-y-3">
        <p>{message}</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/login" className="obrc-btn obrc-btn-primary">
            Author sign in
          </Link>
          <Link href="/signup" className="obrc-btn">
            Author registration
          </Link>
        </div>
      </div>
    </div>
  );
}

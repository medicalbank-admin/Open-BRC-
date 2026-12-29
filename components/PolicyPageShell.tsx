import React from 'react';
import { EditorialNavRail } from './EditorialNavRail';

interface PolicyPageShellProps {
  title: string;
  lastUpdated?: string;
  children: React.ReactNode;
}

export function PolicyPageShell({
  title,
  lastUpdated = '2026-12-29',
  children,
}: PolicyPageShellProps) {
  return (
    <div className="obrc-container">
      <div className="obrc-two-col">
        <EditorialNavRail />
        <div className="obrc-main-col">
          <div className="obrc-prose">
            <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] leading-tight mb-1">
              {title}
            </h1>
            <p className="text-[12px] text-[#555555] pb-3 mb-4 border-b border-[#D7DBE0]">
              Last updated: {lastUpdated}
            </p>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

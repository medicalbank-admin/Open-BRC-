import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'OBRC',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

import type { Metadata } from 'next';
import React from 'react';
import './globals.css';
import { AppProvider } from '@/components/AppContext';
import { PublicChrome } from '@/components/PublicChrome';

export const metadata: Metadata = {
  icons: { icon: '/IMG_7220.jpeg', apple: '/IMG_7220.jpeg' },
  title: 'OBRC — Open BioMedical Research Circle',
  description:
    'OBRC is a repository platform for research manuscripts. It archives and displays manuscript records; it does not operate a journal and does not provide peer review.',
  openGraph: {
    title: 'OBRC — Open BioMedical Research Circle',
    description:
      'OBRC is a repository platform for research manuscripts. It archives and displays manuscript records; it does not operate a journal and does not provide peer review.',
    type: 'website',
    siteName: 'OBRC',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OBRC — Open BioMedical Research Circle',
    description:
      'OBRC is a repository platform for research manuscripts. It archives and displays manuscript records; it does not operate a journal and does not provide peer review.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className="min-h-screen flex flex-col bg-white text-[#1A1A1A]">
        <a href="#main-content" className="obrc-skip-link">
          Skip to main content
        </a>
        <AppProvider>
          <PublicChrome>{children}</PublicChrome>
        </AppProvider>
      </body>
    </html>
  );
}

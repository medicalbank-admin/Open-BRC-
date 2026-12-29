import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import './globals.css';
import { AppProvider } from '@/components/AppContext';
import { Header } from '@/components/Header';
import { SearchStrip } from '@/components/SearchStrip';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'OBRC — Open BioMedical Research Circle',
  description:
    'Open BioMedical Research Circle (OBRC) editorial research repository, protocol registry, and biomedical manuscript publishing platform.',
  openGraph: {
    title: 'OBRC — Open BioMedical Research Circle',
    description:
      'Open BioMedical Research Circle (OBRC) editorial research repository, protocol registry, and biomedical manuscript publishing platform.',
    type: 'website',
    siteName: 'OBRC',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OBRC — Open BioMedical Research Circle',
    description:
      'Open BioMedical Research Circle (OBRC) editorial research repository, protocol registry, and biomedical manuscript publishing platform.',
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
          <Header />
          <Suspense
            fallback={
              <div className="bg-[#F7F8FA] border-b border-[#D7DBE0] h-[61px]" />
            }
          >
            <SearchStrip />
          </Suspense>
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}

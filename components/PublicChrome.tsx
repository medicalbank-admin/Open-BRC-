'use client';

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { useApp } from './AppContext';
import { Header } from './Header';
import { SearchStrip } from './SearchStrip';
import { Footer } from './Footer';

export function PublicChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { staffUser, hydrated } = useApp();

  const isStaffAccess = pathname === '/staff/access';
  const isStaffArea = pathname?.startsWith('/staff/') && pathname !== '/staff/access';

  // Never show public author chrome inside /staff/access or when viewing Staff Console as staff.
  // If a guest/author hits an unknown /staff/* route without a staff session, show standard
  // public chrome around the plain 404 page so it looks identical to any missing URL.
  const hidePublicChrome = isStaffAccess || (isStaffArea && (!hydrated || Boolean(staffUser)));

  if (hidePublicChrome) {
    return <main id="main-content" className="flex-1">{children}</main>;
  }

  return (
    <>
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
    </>
  );
}

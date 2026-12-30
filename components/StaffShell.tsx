'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from './AppContext';

export function StaffPlainNotFound() {
  return (
    <div className="obrc-container py-12 max-w-[72ch]">
      <h1 className="text-[26px] font-bold text-[#1A1A1A] mb-2">
        404 — Page not found
      </h1>
      <p className="text-[14px] text-[#555555] mb-5">
        The requested OBRC page or record path does not exist or may have been moved.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/" className="obrc-btn">
          Return to homepage
        </Link>
        <Link href="/records" className="obrc-btn">
          Search repository records
        </Link>
      </div>
    </div>
  );
}

export function StaffShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { staffUser, staffRole, hydrated, staffLogout } = useApp();

  if (!hydrated) {
    return <div className="obrc-container py-10 text-[14px] text-[#555555]">Loading…</div>;
  }

  // If guest or author opens any /staff/* route without a staff session,
  // render a plain 404 — do not redirect to staff login or reveal a staff area exists.
  if (!staffUser || !staffRole) {
    return <StaffPlainNotFound />;
  }

  const navItems = [
    { href: '/staff/learning', label: 'Learning Circle', active: pathname === '/staff/learning' },
    {
      href: '/staff/console',
      label: 'Overview',
      active: pathname === '/staff/console',
    },
    {
      href: '/staff/submissions',
      label: 'Submissions',
      active: pathname === '/staff/submissions' || pathname?.startsWith('/staff/submissions/'),
    },
    {
      href: '/staff/records',
      label: 'Records',
      active: pathname === '/staff/records',
    },
    {
      href: '/staff/membership-applications',
      label: 'Membership Apps',
      active:
        pathname === '/staff/membership-applications' ||
        pathname?.startsWith('/staff/membership-applications/'),
    },
    {
      href: '/staff/ambassador-applications',
      label: 'Ambassador Apps',
      active:
        pathname === '/staff/ambassador-applications' ||
        pathname?.startsWith('/staff/ambassador-applications/'),
    },
    {
      href: '/staff/ambassadors',
      label: 'Ambassador Wall',
      active: pathname === '/staff/ambassadors',
    },
    {
      href: '/staff/advisors',
      label: 'Advisors & Presidents',
      active: pathname === '/staff/advisors',
    },
    {
      href: '/staff/audit-log',
      label: 'Audit Log',
      active: pathname === '/staff/audit-log',
    },
  ];

  const handleLogout = () => {
    staffLogout();
    router.push('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1A1A1A]">
      <header className="bg-white border-b-2 border-[#244B73]">
        <div className="obrc-container flex flex-wrap items-center justify-between min-h-[60px] py-2 gap-4">
          <Link
            href="/staff/console"
            className="flex items-center gap-3 no-underline text-[#1A1A1A]"
          >
            <div
              className="flex items-center justify-center bg-[#1A1A1A] text-white font-bold tracking-[0.06em] h-[36px] w-[36px] text-[13px] shrink-0"
              aria-hidden="true"
            >
              OB
            </div>
            <div className="leading-tight">
              <div className="text-[18px] font-bold text-[#1A1A1A]">
                OBRC Staff Console
              </div>
              <div className="text-[11px] text-[#555555] uppercase tracking-[0.04em]">
                Internal Repository Curation
              </div>
            </div>
          </Link>

          <nav aria-label="Staff navigation" className="flex flex-wrap items-center gap-4 text-[13px]">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap hover:underline ${
                  item.active
                    ? 'font-bold text-[#1A1A1A] underline underline-offset-4'
                    : 'text-[#1A5FB4]'
                }`}
              >
                {item.label}
              </Link>
            ))}

            <div className="pl-3 border-l border-[#D7DBE0] flex items-center gap-3">
              <span className="text-[12px] text-[#555555] whitespace-nowrap">
                <strong className="text-[#1A1A1A]">{staffUser.name}</strong> ({staffRole})
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="obrc-btn obrc-btn-sm"
              >
                Log out
              </button>
            </div>
          </nav>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-t border-[#D7DBE0] bg-[#F7F8FA] py-3 text-[12px] text-[#555555]">
        <div className="obrc-container flex flex-wrap justify-between gap-2">
          <span>OBRC Internal Staff Console — Repository Deposit Review &amp; Curation</span>
          <span>Restricted session</span>
        </div>
      </footer>
    </div>
  );
}

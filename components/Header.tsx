'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useApp } from './AppContext';

export function Header() {
  const pathname = usePathname();
  const { user, logout } = useApp();
  const [accountOpen, setAccountOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const communityRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
      if (communityRef.current && !communityRef.current.contains(e.target as Node)) {
        setCommunityOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setAccountOpen(false);
        setCommunityOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const closeMenus = () => {
    setMobileOpen(false);
    setAccountOpen(false);
    setCommunityOpen(false);
  };

  // Public navigation: author-facing repository links only (zero staff/admin/editor links)
  const links = [
    { href: '/search', label: 'Search', active: pathname === '/search' },
    { href: '/learning', label: 'Learning Circle', active: pathname?.startsWith('/learning') || false },
    {
      href: '/records',
      label: 'Records',
      active: pathname === '/records' || pathname?.startsWith('/records/'),
    },
    {
      href: '/register-protocol',
      label: 'Register a Protocol',
      active: pathname === '/register-protocol',
    },
    {
      href: '/submit-manuscript',
      label: 'Submit Manuscript',
      active: pathname === '/submit-manuscript',
    },
    { href: '/about', label: 'About', active: pathname === '/about' },
  ];

  return (
    <header className="bg-white border-b border-[#D7DBE0]">
      <div className="obrc-container flex items-center justify-between min-h-[76px] md:min-h-[104px] py-2 gap-3">
        <Link
          href="/"
          onClick={closeMenus}
          className="relative flex items-center shrink-0 w-[205px] h-[64px] md:w-[290px] md:h-[88px] no-underline"
          aria-label="Open BioMedical Research Circle Home"
        >
          <Image
            src="/IMG_7220.jpeg"
            alt="Open BioMedical Research Circle official logo"
            width={580}
            height={176}
            priority
            sizes="(max-width: 768px) 205px, 290px"
            className="h-full w-full object-contain object-left"
          />
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-4 xl:gap-5 text-[13px] xl:text-[14px]"
        >
          {links.slice(0, 4).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeMenus}
              className={`whitespace-nowrap text-[#1A5FB4] hover:underline ${
                item.active ? 'font-bold text-[#1A1A1A] underline underline-offset-4' : 'font-normal'
              }`}
            >
              {item.label}
            </Link>
          ))}

          {/* Plain Community dropdown (Membership, Ambassadors, Advisors) */}
          <div className="relative" ref={communityRef}>
            <button
              type="button"
              onClick={() => {
                setCommunityOpen((o) => !o);
                setAccountOpen(false);
              }}
              aria-expanded={communityOpen}
              aria-haspopup="menu"
              className={`inline-flex items-center gap-1 whitespace-nowrap cursor-pointer hover:underline ${
                pathname?.startsWith('/membership') ||
                pathname?.startsWith('/ambassadors') ||
                pathname?.startsWith('/advisors')
                  ? 'font-bold text-[#1A1A1A] underline underline-offset-4'
                  : 'text-[#1A5FB4] font-normal'
              }`}
            >
              <span>Community</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {communityOpen && (
              <div
                role="menu"
                aria-label="Community navigation menu"
                className="absolute right-0 mt-1 w-[240px] bg-white border border-[#244B73] z-40 py-1 text-[13px]"
              >
                <Link
                  href="/membership"
                  onClick={closeMenus}
                  role="menuitem"
                  className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                >
                  Membership
                </Link>
                <Link
                  href="/ambassadors"
                  onClick={closeMenus}
                  role="menuitem"
                  className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                >
                  Ambassadors
                </Link>
                <Link
                  href="/advisors"
                  onClick={closeMenus}
                  role="menuitem"
                  className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                >
                  Honorary Advisors and Presidents
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/about"
            onClick={closeMenus}
            className={`whitespace-nowrap text-[#1A5FB4] hover:underline ${
              pathname === '/about' ? 'font-bold text-[#1A1A1A] underline underline-offset-4' : 'font-normal'
            }`}
          >
            About
          </Link>

          {/* Author account menu / Author sign in */}
          <div className="relative pl-3 border-l border-[#D7DBE0]" ref={menuRef}>
            {user ? (
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#244B73] border border-[#244B73] bg-white px-2.5 py-1.5 hover:bg-[#E8EEF5] cursor-pointer whitespace-nowrap"
              >
                <span>Author account</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <Link href="/login" className="obrc-btn whitespace-nowrap">
                Author sign in
              </Link>
            )}

            {user && accountOpen && (
              <div
                role="menu"
                aria-label="Author account menu"
                className="absolute right-0 mt-1 w-[230px] bg-white border border-[#244B73] z-40 py-1 text-[13px]"
              >
                <div className="px-3 py-2 border-b border-[#D7DBE0] bg-[#F7F8FA]">
                  <div className="font-bold text-[#1A1A1A]">{user.name}</div>
                  <div className="text-[12px] text-[#555555] truncate">{user.email}</div>
                </div>
                <Link
                  href="/learning/my-learning"
                  onClick={closeMenus}
                  role="menuitem"
                  className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                >
                  My Learning
                </Link>
                <Link
                  href="/account"
                  onClick={closeMenus}
                  role="menuitem"
                  className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                >
                  Profile
                </Link>
                <Link
                  href="/submissions"
                  onClick={closeMenus}
                  role="menuitem"
                  className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                >
                  My Submissions
                </Link>
                <Link
                  href="/account#my-protocols-heading"
                  onClick={closeMenus}
                  role="menuitem"
                  className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                >
                  My Protocols
                </Link>
                <Link
                  href="/account?tab=applications"
                  prefetch={false}
                  onClick={closeMenus}
                  role="menuitem"
                  className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                >
                  My Applications
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    logout();
                    setAccountOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 text-[#8B1E1E] hover:bg-[#FBEAEA] cursor-pointer border-t border-[#D7DBE0] mt-1"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="lg:hidden inline-flex items-center justify-center border border-[#244B73] bg-white text-[#244B73] p-2 hover:bg-[#E8EEF5] cursor-pointer"
          aria-expanded={mobileOpen}
          aria-controls="mobile-primary-nav"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((o) => !o)}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile stacked menu */}
      {mobileOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#D7DBE0] bg-[#FFFFFF]"
        >
          <div className="obrc-container py-3 flex flex-col gap-2 text-[14px]">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenus}
                className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/learning"
              onClick={closeMenus}
              className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
            >
              Learning Circle
            </Link>
            <Link
              href="/membership"
              onClick={closeMenus}
              className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
            >
              Membership
            </Link>
            <Link
              href="/ambassadors"
              onClick={closeMenus}
              className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
            >
              Ambassadors
            </Link>
            <Link
              href="/advisors"
              onClick={closeMenus}
              className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
            >
              Honorary Advisors and Presidents
            </Link>
            {user ? (
              <>
                <Link
                  href="/learning/my-learning"
                  onClick={closeMenus}
                  className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
                >
                  My Learning
                </Link>
                <Link
                  href="/account"
                  onClick={closeMenus}
                  className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
                >
                  Profile ({user.name})
                </Link>
                <Link
                  href="/submissions"
                  onClick={closeMenus}
                  className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
                >
                  My Submissions
                </Link>
                <Link
                  href="/account#my-protocols-heading"
                  onClick={closeMenus}
                  className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
                >
                  My Protocols
                </Link>
                <Link
                  href="/account?tab=applications"
                  prefetch={false}
                  onClick={closeMenus}
                  className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
                >
                  My Applications
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="text-left py-1 text-[#8B1E1E] cursor-pointer"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link href="/login" onClick={closeMenus} className="obrc-btn obrc-btn-primary">
                  Author sign in
                </Link>
                <Link href="/signup" onClick={closeMenus} className="obrc-btn">
                  Author registration
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

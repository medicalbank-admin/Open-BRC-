'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useApp } from './AppContext';
import { UserRole } from '@/lib/types';

export function Header() {
  const pathname = usePathname();
  const { user, role, setPreviewRole, logout } = useApp();
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setAccountOpen(false);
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
  };

  // Ensure unique keys & distinct links for Search vs Records
  const links = [
    { href: '/search', label: 'Search', active: pathname === '/search' },
    { href: '/records', label: 'Records', active: pathname === '/records' || pathname?.startsWith('/records/') },
    { href: '/register-protocol', label: 'Register a Protocol', active: pathname === '/register-protocol' },
    { href: '/about', label: 'About', active: pathname === '/about' },
  ];

  const isStaff = role === 'admin' || role === 'editor';

  const handleRoleSwitch = (nextRole: UserRole) => {
    setPreviewRole(nextRole);
    setAccountOpen(false);
  };

  return (
    <header className="bg-white border-b border-[#D7DBE0]">
      <div className="obrc-container flex items-center justify-between min-h-[56px] md:min-h-[76px] py-2 gap-4">
        {/* Large high-contrast OBRC Logo (min 56px desktop, 40px mobile, >=12px clear space) */}
        <Link
          href="/"
          onClick={closeMenus}
          className="flex items-center gap-3 shrink-0 no-underline text-[#1A1A1A] min-h-[40px] md:min-h-[56px] pr-3"
          aria-label="OBRC — Open BioMedical Research Circle Home"
        >
          <div
            className="flex items-center justify-center bg-[#244B73] text-white font-bold tracking-[0.06em] border border-[#1B3A5A] h-[40px] w-[40px] md:h-[56px] md:w-[56px] text-[15px] md:text-[20px] shrink-0"
            aria-hidden="true"
          >
            OB
          </div>
          <div className="flex flex-col justify-center leading-tight">
            <span className="font-bold text-[26px] md:text-[32px] tracking-[0.02em] leading-none text-[#1A1A1A]">
              OBRC
            </span>
            <span className="text-[11px] md:text-[12px] text-[#555555] leading-tight mt-[2px] whitespace-nowrap">
              Open BioMedical Research Circle
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 text-[14px]"
        >
          {links.map((item) => (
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

          {isStaff && (
            <Link
              href="/admin"
              onClick={closeMenus}
              className={`whitespace-nowrap text-[#1A5FB4] hover:underline ${
                pathname === '/admin'
                  ? 'font-bold text-[#1A1A1A] underline underline-offset-4'
                  : 'font-semibold'
              }`}
            >
              Admin
            </Link>
          )}

          {/* Account & Demo Role Switcher */}
          <div className="relative pl-3 border-l border-[#D7DBE0]" ref={menuRef}>
            {user ? (
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#244B73] border border-[#244B73] bg-white px-2.5 py-1.5 hover:bg-[#E8EEF5] cursor-pointer whitespace-nowrap"
              >
                <span>{user.name}</span>
                <span className="text-[11px] uppercase font-normal text-[#555555]">
                  ({role})
                </span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="obrc-btn"
                >
                  Log in
                </Link>
                <button
                  type="button"
                  onClick={() => setAccountOpen((o) => !o)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-1 text-[12px] text-[#555555] border border-[#D7DBE0] bg-[#F7F8FA] px-2 py-1.5 hover:bg-[#E8EEF5] hover:text-[#1A1A1A] cursor-pointer whitespace-nowrap"
                >
                  <span>Preview role</span>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {accountOpen && (
              <div
                role="menu"
                aria-label="Account and role preview menu"
                className="absolute right-0 mt-1 w-[240px] bg-white border border-[#244B73] z-40 py-1 text-[13px]"
              >
                {user && (
                  <>
                    <div className="px-3 py-2 border-b border-[#D7DBE0] bg-[#F7F8FA]">
                      <div className="font-bold text-[#1A1A1A]">{user.name}</div>
                      <div className="text-[12px] text-[#555555] truncate">{user.email}</div>
                    </div>
                    <Link
                      href="/account"
                      role="menuitem"
                      className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                    >
                      My Account &amp; Protocols
                    </Link>
                    {isStaff && (
                      <Link
                        href="/admin"
                        role="menuitem"
                        className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                      >
                        Admin / Editorial Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        logout();
                        setAccountOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-[#8B1E1E] hover:bg-[#FBEAEA] cursor-pointer border-b border-[#D7DBE0]"
                    >
                      Log out
                    </button>
                  </>
                )}

                <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#555555] bg-[#F7F8FA] border-b border-[#D7DBE0]">
                  Preview as (Demo Switcher)
                </div>
                {(['guest', 'user', 'editor', 'admin'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="menuitem"
                    onClick={() => handleRoleSwitch(r)}
                    className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-[#E8EEF5] cursor-pointer ${
                      role === r ? 'font-bold text-[#1A1A1A] bg-[#F7F8FA]' : 'text-[#1A5FB4]'
                    }`}
                  >
                    <span className="capitalize">
                      {r === 'guest'
                        ? 'Guest (signed out)'
                        : r === 'user'
                        ? 'User (researcher)'
                        : r === 'editor'
                        ? 'Editor (staff)'
                        : 'Admin (editorial lead)'}
                    </span>
                    {role === r && <span className="text-[11px] uppercase">[active]</span>}
                  </button>
                ))}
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
                className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
              >
                {item.label}
              </Link>
            ))}
            {isStaff && (
              <Link
                href="/admin"
                className="py-1 text-[#1A5FB4] font-semibold hover:underline border-b border-[#EFEFEF]"
              >
                Admin / Editorial Dashboard
              </Link>
            )}
            {user ? (
              <>
                <Link
                  href="/account"
                  className="py-1 text-[#1A5FB4] hover:underline border-b border-[#EFEFEF]"
                >
                  My Account ({user.name})
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="text-left py-1 text-[#8B1E1E] cursor-pointer border-b border-[#EFEFEF]"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-1 pb-2 border-b border-[#D7DBE0]">
                <Link href="/login" className="obrc-btn">
                  Log in
                </Link>
                <Link href="/signup" className="obrc-btn">
                  Sign up
                </Link>
              </div>
            )}

            <div className="pt-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#555555] mb-1">
                Preview as (Demo Switcher):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['guest', 'user', 'editor', 'admin'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleSwitch(r)}
                    className={`border px-2 py-1 text-[12px] capitalize cursor-pointer ${
                      role === r
                        ? 'bg-[#244B73] text-white border-[#244B73] font-bold'
                        : 'bg-white text-[#244B73] border-[#244B73]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

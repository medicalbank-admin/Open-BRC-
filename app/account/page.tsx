'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/AppContext';
import { StateBadge, StatusBadge } from '@/components/StateBadge';

export default function AccountPage() {
  const { user, role, records, logout, setPreviewRole } = useApp();

  const myProtocols = useMemo(() => {
    if (!user) return [];
    return records
      .filter(
        (r) =>
          r.state === 'protocol' &&
          (r.submittedByUserId === user.id ||
            r.authors.some((a) => a.email && a.email.toLowerCase() === user.email.toLowerCase()))
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [records, user]);

  if (!user) {
    return (
      <div className="obrc-container py-8 max-w-[640px]">
        <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Account</h1>
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[14px] space-y-3">
          <p>You are currently browsing as a Guest. Sign in to view your registered protocols and saved drafts.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/login" className="obrc-btn obrc-btn-primary">
              Log in
            </Link>
            <Link href="/signup" className="obrc-btn">
              Sign up
            </Link>
            <button
              type="button"
              onClick={() => setPreviewRole('user')}
              className="obrc-btn"
            >
              Preview as Demo User
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="obrc-container py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#D7DBE0] pb-3 mb-5">
        <div>
          <h1 className="text-[24px] font-bold text-[#1A1A1A]">Account</h1>
          <p className="text-[13px] text-[#555555]">
            Signed in as <strong>{user.name}</strong> ({user.email}) — role:{' '}
            <strong className="uppercase">{role}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/register-protocol" className="obrc-btn obrc-btn-primary">
            Register a Protocol
          </Link>
          {(role === 'editor' || role === 'admin') && (
            <Link href="/admin" className="obrc-btn">
              Admin Dashboard
            </Link>
          )}
          <button type="button" onClick={logout} className="obrc-btn">
            Log out
          </button>
        </div>
      </div>

      <section aria-labelledby="profile-heading" className="mb-6">
        <h2
          id="profile-heading"
          className="text-[18px] font-bold text-[#1A1A1A] mb-2"
        >
          Profile summary
        </h2>
        <table className="obrc-table max-w-[680px]">
          <tbody>
            <tr>
              <th className="w-[180px]">Name</th>
              <td>{user.name}</td>
            </tr>
            <tr>
              <th>Email</th>
              <td>{user.email}</td>
            </tr>
            <tr>
              <th>Role</th>
              <td className="uppercase font-semibold">{role}</td>
            </tr>
            <tr>
              <th>Affiliation</th>
              <td>{user.affiliation || 'Not specified'}</td>
            </tr>
            {user.orcid && (
              <tr>
                <th>ORCID</th>
                <td className="tabular-nums">{user.orcid}</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="my-protocols-heading">
        <h2
          id="my-protocols-heading"
          className="text-[18px] font-bold text-[#1A1A1A] mb-2"
        >
          My registered protocols ({myProtocols.length})
        </h2>
        {myProtocols.length === 0 ? (
          <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px]">
            <p className="mb-3">
              You have not registered any protocols yet under this account.
            </p>
            <Link href="/register-protocol" className="obrc-btn">
              Start a protocol registration
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="obrc-table">
              <thead>
                <tr>
                  <th className="w-[120px]">OBRC ID</th>
                  <th>Title</th>
                  <th className="w-[150px]">State</th>
                  <th className="w-[120px]">Status</th>
                  <th className="w-[110px]">Updated</th>
                  <th className="w-[150px]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {myProtocols.map((p) => (
                  <tr key={p.obrcId}>
                    <td className="font-semibold tabular-nums">{p.obrcId}</td>
                    <td>
                      <Link
                        href={`/records/${encodeURIComponent(p.obrcId)}`}
                        className="obrc-link font-semibold"
                      >
                        {p.title}
                      </Link>
                    </td>
                    <td>
                      <StateBadge state={p.state} />
                    </td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="tabular-nums whitespace-nowrap">{p.updatedAt}</td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/records/${encodeURIComponent(p.obrcId)}`}
                          className="obrc-link text-[12px]"
                        >
                          View
                        </Link>
                        {p.status === 'draft' && (
                          <Link
                            href={`/register-protocol?edit=${encodeURIComponent(p.obrcId)}`}
                            className="obrc-link text-[12px] font-semibold"
                          >
                            Edit draft
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

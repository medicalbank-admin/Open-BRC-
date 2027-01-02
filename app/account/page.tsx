'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getMyApplications } from '@/lib/community-api';
import { useApp } from '@/components/AppContext';
import { StateBadge, StatusBadge } from '@/components/StateBadge';
import { ApplicationStatusBadge } from '@/components/community/ApplicationStatusBadge';

function AccountContent() {
  const {
    user,
    records,
    membershipApplications,
    ambassadorApplications,
    ambassadors,
    withdrawMyCommunityApplication,
    logout,
    showNotice,
  } = useApp();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'applications' ? 'applications' : 'overview';
  const [activeTab, setActiveTab] = useState<'overview' | 'applications'>(initialTab);
  const [backendMembershipApps, setBackendMembershipApps] = useState<any[]>([]);
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [membershipError, setMembershipError] = useState('');
  const [membershipBusy, setMembershipBusy] = useState('');

  const loadMembershipApps = async () => {
    setMembershipLoading(true);
    setMembershipError('');
    try {
      const response = await fetch('/api/membership/applications', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load membership applications.');
      setBackendMembershipApps(Array.isArray(result.applications) ? result.applications : []);
    } catch (error) {
      setMembershipError(error instanceof Error ? error.message : 'Unable to load membership applications.');
    } finally { setMembershipLoading(false); }
  };

  useEffect(() => { if (user?.id) void loadMembershipApps(); }, [user?.id]);

  const withdrawBackendMembership = async (applicationId: string) => {
    setMembershipBusy(applicationId);
    setMembershipError('');
    try {
      const response = await fetch('/api/membership/applications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ applicationId }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to withdraw application.');
      await loadMembershipApps();
      showNotice('Membership application withdrawn.');
    } catch (error) {
      setMembershipError(error instanceof Error ? error.message : 'Unable to withdraw application.');
    } finally { setMembershipBusy(''); }
  };

  const downloadMembershipDocument = async (applicationId: string, index: number) => {
    setMembershipError('');
    try {
      const response = await fetch(`/api/membership/applications/${applicationId}/documents?index=${index}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to download document.');
      window.open(result.url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      setMembershipError(error instanceof Error ? error.message : 'Unable to download document.');
    }
  };

  const myProtocols = useMemo(() => {
    if (!user) return [];
    return records
      .filter(
        (r) =>
          r.state === 'protocol' &&
          (r.submittedByUserId === user.id ||
            r.authors.some(
              (a) => a.email && a.email.toLowerCase() === user.email.toLowerCase()
            ))
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [records, user]);

  const myApplications = useMemo(() => {
    if (!user) return [];
    return getMyApplications(membershipApplications, ambassadorApplications, user.id);
  }, [membershipApplications, ambassadorApplications, user]);

  if (!user) {
    return (
      <div className="obrc-container py-8 max-w-[640px]">
        <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Author Account</h1>
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[14px] space-y-3">
          <p>
            Sign in with an author account to view your profile, manuscript submissions,
            registered protocols, and community applications.
          </p>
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

  return (
    <div className="obrc-container py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#D7DBE0] pb-3 mb-4">
        <div>
          <h1 className="text-[24px] font-bold text-[#1A1A1A]">Author Account</h1>
          <p className="text-[13px] text-[#555555]">
            Signed in as <strong>{user.name}</strong> ({user.email})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/research" className="obrc-btn obrc-btn-primary">Research Collaboration</Link>
          <Link href="/submit-manuscript" className="obrc-btn obrc-btn-primary">
            Submit Manuscript
          </Link>
          <Link href="/submissions" className="obrc-btn">
            My Submissions
          </Link>
          <Link href="/register-protocol" className="obrc-btn">
            Register a Protocol
          </Link>
          <button type="button" onClick={logout} className="obrc-btn">
            Log out
          </button>
        </div>
      </div>

      {/* Plain tabs */}
      <div
        role="tablist"
        aria-label="Author account sections"
        className="flex flex-wrap border-b border-[#D7DBE0] mb-5 text-[13px]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 border border-b-0 mr-1 cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-white border-[#244B73] font-bold text-[#1A1A1A]'
              : 'bg-[#F7F8FA] border-[#D7DBE0] text-[#1A5FB4] hover:underline'
          }`}
        >
          Profile &amp; My Protocols ({myProtocols.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'applications'}
          onClick={() => setActiveTab('applications')}
          className={`px-4 py-2 border border-b-0 mr-1 cursor-pointer ${
            activeTab === 'applications'
              ? 'bg-white border-[#244B73] font-bold text-[#1A1A1A]'
              : 'bg-[#F7F8FA] border-[#D7DBE0] text-[#1A5FB4] hover:underline'
          }`}
        >
          My Applications ({myApplications.length})
        </button>
      </div>

      {activeTab === 'overview' && (
        <>
          <section aria-labelledby="profile-heading" className="mb-6">
            <h2
              id="profile-heading"
              className="text-[18px] font-bold text-[#1A1A1A] mb-2"
            >
              Profile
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
                  <th>Account type</th>
                  <td>Author</td>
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
              My Protocols ({myProtocols.length})
            </h2>
            {myProtocols.length === 0 ? (
              <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px]">
                <p className="mb-3">
                  You have not registered any protocols yet under this author account.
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
                                prefetch={false}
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
        </>
      )}

      {activeTab === 'applications' && (
        <section aria-labelledby="my-applications-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="my-applications-heading"
              className="text-[18px] font-bold text-[#1A1A1A]"
            >
              My Applications ({myApplications.filter((app) => app.type !== 'membership').length + backendMembershipApps.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              <Link href="/membership/apply" className="obrc-btn obrc-btn-sm">
                Apply for Membership
              </Link>
              <Link href="/ambassadors/apply" className="obrc-btn obrc-btn-sm">
                Apply to become an Ambassador
              </Link>
            </div>
          </div>

          {membershipError && <p role="alert" className="border border-[#8B1E1E] bg-[#FBEAEA] p-2 text-[12px] text-[#7A1C1C]">{membershipError}</p>}
          {membershipLoading && <p className="text-[12px] text-[#555555]">Loading membership applications…</p>}
          {backendMembershipApps.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[15px] font-bold">Membership Applications</h3>
              {backendMembershipApps.map((app) => (
                <article key={app.id} className="border border-[#D7DBE0] bg-white p-3 space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong className="text-[13px]">{app.application_data?.category?.replaceAll('_', ' ') || 'Membership'} · {app.id}</strong>
                    <span className="text-[12px] font-bold uppercase">{app.status}</span>
                  </div>
                  <p className="text-[12px] text-[#555555]">Submitted: {new Date(app.created_at).toLocaleDateString()} · Updated: {new Date(app.updated_at).toLocaleDateString()}</p>
                  {app.status === 'approved' && Array.isArray(app.approval_documents) && app.approval_documents.length > 0 && (
                    <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 space-y-2">
                      <h4 className="text-[13px] font-bold">Documents from OBRC</h4>
                      {app.approval_documents.map((doc: any, index: number) => (
                        <button key={doc.path || index} type="button"
                          onClick={() => void downloadMembershipDocument(app.id, index)}
                          className="block text-[12px] obrc-link underline">
                          Download {doc.name || `Document ${index + 1}`}
                        </button>
                      ))}
                    </div>
                  )}
                  {app.membership_code && <p className="text-[13px] font-semibold">Membership ID: {app.membership_code} · Valid until {app.membership_expires_at || '—'}</p>}
                  {app.review_notes?.map((note: any) => <p key={note.id} className="border-l-2 border-[#244B73] pl-2 text-[12px]"><strong>OBRC update:</strong> {note.text} <span className="text-[#666]">({new Date(note.at).toLocaleString()})</span></p>)}
                  {app.status_history?.map((entry: any) => <p key={entry.id} className="text-[11px] text-[#666]">{entry.status} · {entry.note} · {new Date(entry.at).toLocaleString()}</p>)}
                  {['draft', 'pending'].includes(app.status) && (
                    <div className="flex flex-wrap gap-2">
                      {app.status === 'draft' && <Link href={`/membership/apply?draft=${encodeURIComponent(app.id)}`} className="obrc-link text-[12px] font-semibold">Continue draft</Link>}
                      <button type="button" disabled={!!membershipBusy} onClick={() => void withdrawBackendMembership(app.id)} className="text-[12px] text-[#8B1E1E] underline disabled:opacity-50">{membershipBusy === app.id ? 'Withdrawing…' : 'Withdraw application'}</button>
                    </div>
                  )}
                </article>
              ))}
            </section>
          )}

          {myApplications.filter((app) => app.type !== 'membership').length === 0 && backendMembershipApps.length === 0 ? (
            <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px] space-y-2">
              <p>You have not started any Membership or Ambassador applications yet.</p>
              <p className="text-[#555555]">
                Applications are reviewed by OBRC administrators and do not affect
                manuscript or protocol decisions.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="obrc-table text-[13px]">
                <thead>
                  <tr>
                    <th className="w-[165px]">Application ID</th>
                    <th className="w-[120px]">Type</th>
                    <th className="w-[115px]">Submitted</th>
                    <th>Status</th>
                    <th className="w-[115px]">Last updated</th>
                    <th className="w-[210px]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {myApplications.filter((app) => app.type !== 'membership').map((app) => {
                    const canWithdraw = [
                      'Draft',
                      'Submitted',
                      'Under Review',
                      'Additional Information Requested',
                    ].includes(app.status);
                    return (
                      <tr key={app.id}>
                        <td className="font-semibold tabular-nums whitespace-nowrap">
                          <Link
                            href={`/account/applications/${encodeURIComponent(app.applicationId)}`}
                            className="obrc-link"
                          >
                            {app.applicationId}
                          </Link>
                        </td>
                        <td>Ambassador</td>
                        <td className="tabular-nums whitespace-nowrap">
                          {app.submittedAt || '—'}
                        </td>
                        <td>
                          <ApplicationStatusBadge status={app.status} />
                          {app.type === 'ambassador' &&
                            app.status === 'Approved' && (() => {
                              const amb = ambassadors.find(
                                (item) => item.ambassadorId === app.applicationId
                              );
                              if (amb?.published) {
                                return (
                                  <div className="text-[11px] mt-0.5">
                                    <Link
                                      href={`/ambassadors/${encodeURIComponent(amb.slug)}`}
                                      className="obrc-link"
                                    >
                                      Listed on Wall
                                    </Link>
                                  </div>
                                );
                              }
                              return (
                                <div className="text-[11px] text-[#555555] mt-0.5">
                                  Pending publication
                                </div>
                              );
                            })()}
                        </td>
                        <td className="tabular-nums whitespace-nowrap">{app.updatedAt}</td>
                        <td className="whitespace-nowrap">
                          <div className="flex flex-wrap items-center gap-2 text-[12px]">
                            <Link
                              href={`/account/applications/${encodeURIComponent(app.applicationId)}`}
                              className="obrc-link"
                            >
                              View
                            </Link>
                            {app.status === 'Draft' && (
                              <Link
                                href={`/ambassadors/apply?draft=${encodeURIComponent(app.applicationId)}`}
                                prefetch={false}
                                className="obrc-link font-semibold"
                              >
                                Continue draft
                              </Link>
                            )}
                            {canWithdraw && (
                              <button
                                type="button"
                                onClick={() => {
                                  withdrawMyCommunityApplication(app.applicationId);
                                  showNotice(`Withdrew ${app.applicationId}.`);
                                }}
                                className="text-[#8B1E1E] hover:underline cursor-pointer"
                              >
                                Withdraw
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="obrc-container py-8 text-[14px] text-[#555555]">
          Loading author account…
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}

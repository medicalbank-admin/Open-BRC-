'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  staffListAmbassadorApplications,
  staffListMembershipApplications,
} from '@/lib/community-api';
import {
  APPLICATION_STATUSES,
  Advisor,
  AdvisorPublicLink,
  AdvisorRoleType,
  Ambassador,
  ApplicationStatus,
} from '@/lib/types';
import { useApp } from '@/components/AppContext';
import { StaffPlainNotFound } from '@/components/StaffShell';
import {
  AdminAmbassadorTable,
  AdminMembershipTable,
} from './AdminApplicationTable';
import { RoleStatusBadge } from './ApplicationStatusBadge';
import { PhotoUploader } from './PhotoUploader';

type StaffCommunityTab =
  | 'overview'
  | 'membership_apps'
  | 'ambassador_apps'
  | 'ambassadors'
  | 'advisors';

export function StaffCommunityConsole() {
  const {
    staffUser,
    staffRole,
    hydrated,
    members,
    ambassadors,
    advisors,
    membershipApplications,
    ambassadorApplications,
    staffUpdateCommunityAppStatus,
    staffApproveAmbassadorApp,
    staffSavePublishedAmbassador,
    staffUnpublishAmbassadorProfile,
    staffRemoveAmbassadorProfile,
    staffAddAdvisor,
    staffEditAdvisor,
    staffPublishAdvisorEntry,
    staffUnpublishAdvisorEntry,
    staffRemoveAdvisorEntry,
    staffMoveAdvisorOrder,
    showNotice,
  } = useApp();

  const [tab, setTab] = useState<StaffCommunityTab>('overview');
  const [memStatusFilter, setMemStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [memQuery, setMemQuery] = useState('');
  const [ambStatusFilter, setAmbStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [ambQuery, setAmbQuery] = useState('');

  // Ambassador edit state
  const [editingAmbId, setEditingAmbId] = useState<string | null>(null);
  const [ambDraft, setAmbDraft] = useState<Partial<Ambassador>>({});
  const [ambLangText, setAmbLangText] = useState('');
  const [ambFocusText, setAmbFocusText] = useState('');

  // Advisor / President create/edit state
  const [editingAdvisorId, setEditingAdvisorId] = useState<string | null>(null);
  const [advFormOpen, setAdvFormOpen] = useState(false);
  const [advFullName, setAdvFullName] = useState('');
  const [advRoleType, setAdvRoleType] = useState<AdvisorRoleType>('honorary_advisor');
  const [advInstitution, setAdvInstitution] = useState('');
  const [advDepartment, setAdvDepartment] = useState('');
  const [advCountry, setAdvCountry] = useState('');
  const [advTermStart, setAdvTermStart] = useState(new Date().toISOString().slice(0, 10));
  const [advTermEnd, setAdvTermEnd] = useState('');
  const [advBio, setAdvBio] = useState('');
  const [advStatement, setAdvStatement] = useState('');
  const [advPhotoUrl, setAdvPhotoUrl] = useState<string | undefined>(undefined);
  const [advPhotoAlt, setAdvPhotoAlt] = useState('');
  const [advLinksText, setAdvLinksText] = useState('');
  const [advPublished, setAdvPublished] = useState(false);
  const [advError, setAdvError] = useState<string | null>(null);

  const memQueue = useMemo(() => {
    if (!staffUser || !staffRole) return [];
    return staffListMembershipApplications(
      membershipApplications,
      { status: memStatusFilter, q: memQuery },
      staffUser
    );
  }, [membershipApplications, memStatusFilter, memQuery, staffUser, staffRole]);

  const ambQueue = useMemo(() => {
    if (!staffUser || !staffRole) return [];
    return staffListAmbassadorApplications(
      ambassadorApplications,
      { status: ambStatusFilter, q: ambQuery },
      staffUser
    );
  }, [ambassadorApplications, ambStatusFilter, ambQuery, staffUser, staffRole]);

  if (!hydrated) {
    return <div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>;
  }

  if (!staffUser || !staffRole) {
    return <StaffPlainNotFound />;
  }

  const pendingMemCount = membershipApplications.filter((a) =>
    ['Submitted', 'Under Review', 'Additional Information Requested'].includes(a.status)
  ).length;
  const pendingAmbCount = ambassadorApplications.filter((a) =>
    ['Submitted', 'Under Review', 'Additional Information Requested'].includes(a.status)
  ).length;
  const publishedAmbCount = ambassadors.filter((a) => a.published).length;
  const advisorCount = advisors.filter((a) => a.roleType === 'honorary_advisor').length;
  const presidentCount = advisors.filter((a) => a.roleType === 'president').length;

  const openAmbEditor = (a: Ambassador) => {
    setEditingAmbId(a.id);
    setAmbDraft({ ...a });
    setAmbLangText(a.languages.join(', '));
    setAmbFocusText(a.focusAreas.join(', '));
  };

  const handleSaveAmbassador = (publishFlag: boolean) => {
    if (!editingAmbId) return;
    staffSavePublishedAmbassador(editingAmbId, {
      ...ambDraft,
      languages: ambLangText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      focusAreas: ambFocusText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      published: publishFlag,
    });
    showNotice(publishFlag ? 'Ambassador profile saved and published.' : 'Ambassador profile updated.');
    setEditingAmbId(null);
  };

  const resetAdvisorForm = () => {
    setEditingAdvisorId(null);
    setAdvFullName('');
    setAdvRoleType('honorary_advisor');
    setAdvInstitution('');
    setAdvDepartment('');
    setAdvCountry('');
    setAdvTermStart(new Date().toISOString().slice(0, 10));
    setAdvTermEnd('');
    setAdvBio('');
    setAdvStatement('');
    setAdvPhotoUrl(undefined);
    setAdvPhotoAlt('');
    setAdvLinksText('');
    setAdvPublished(false);
    setAdvError(null);
  };

  const openAdvisorEdit = (a: Advisor) => {
    setEditingAdvisorId(a.id);
    setAdvFullName(a.fullName);
    setAdvRoleType(a.roleType);
    setAdvInstitution(a.institution);
    setAdvDepartment(a.department || '');
    setAdvCountry(a.country);
    setAdvTermStart(a.termStart);
    setAdvTermEnd(a.termEnd || '');
    setAdvBio(a.bio);
    setAdvStatement(a.statement);
    setAdvPhotoUrl(a.photoUrl);
    setAdvPhotoAlt(a.photoAlt || '');
    setAdvLinksText(a.publicLinks.map((l) => `${l.label}|${l.url}`).join('\n'));
    setAdvPublished(a.published);
    setAdvError(null);
    setAdvFormOpen(true);
  };

  const handleSaveAdvisor = (e: React.FormEvent) => {
    e.preventDefault();
    setAdvError(null);
    if (!advFullName.trim() || !advInstitution.trim() || !advCountry.trim() || !advTermStart.trim()) {
      setAdvError('Full name, institution, country, and term start date are required.');
      return;
    }
    const publicLinks: AdvisorPublicLink[] = advLinksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [labelPart, urlPart] = line.split('|');
        if (urlPart) return { label: labelPart.trim(), url: urlPart.trim() };
        return { label: labelPart.trim(), url: labelPart.trim() };
      });

    const payload = {
      fullName: advFullName.trim(),
      roleType: advRoleType,
      institution: advInstitution.trim(),
      department: advDepartment.trim() || undefined,
      country: advCountry.trim(),
      termStart: advTermStart.trim(),
      termEnd: advTermEnd.trim() || undefined,
      bio: advBio.trim(),
      statement: advStatement.trim(),
      photoUrl: advPhotoUrl,
      photoAlt: advPhotoAlt.trim() || undefined,
      publicLinks,
      published: advPublished,
    };

    if (editingAdvisorId) {
      staffEditAdvisor(editingAdvisorId, payload);
      showNotice(`Updated ${payload.fullName}.`);
    } else {
      staffAddAdvisor(payload);
      showNotice(`Created ${payload.fullName}.`);
    }
    setAdvFormOpen(false);
    resetAdvisorForm();
  };

  const sortedAdvisors = [...advisors].sort((a, b) => {
    if (a.roleType !== b.roleType) return a.roleType === 'president' ? -1 : 1;
    return a.order - b.order || a.fullName.localeCompare(b.fullName);
  });

  return (
    <div className="obrc-container py-6 space-y-5">
      <div className="border-b border-[#D7DBE0] pb-3">
        <h1 className="text-[24px] font-bold text-[#1A1A1A]">
          Community Management
        </h1>
        <p className="text-[13px] text-[#555555]">
          Staff-only portal for Membership applications, Ambassador appointments and
          wall publishing, and Honorary Advisors &amp; Presidents listings.
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Community management sections"
        className="flex flex-wrap border-b border-[#D7DBE0] text-[13px]"
      >
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'membership_apps', label: `Membership Queue (${memQueue.length})` },
            { id: 'ambassador_apps', label: `Ambassador Queue (${ambQueue.length})` },
            { id: 'ambassadors', label: `Ambassadors (${ambassadors.length})` },
            { id: 'advisors', label: `Advisors & Presidents (${advisors.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 border border-b-0 mr-1 cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-white border-[#244B73] font-bold text-[#1A1A1A]'
                : 'bg-[#F7F8FA] border-[#D7DBE0] text-[#1A5FB4] hover:underline'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <table className="obrc-table max-w-[680px] text-[13px]">
            <thead>
              <tr>
                <th>Community metric</th>
                <th className="w-[100px] text-right">Count</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Approved members</td>
                <td className="text-right font-bold tabular-nums">{members.length}</td>
              </tr>
              <tr>
                <td>Pending membership applications</td>
                <td className="text-right font-bold tabular-nums">{pendingMemCount}</td>
              </tr>
              <tr>
                <td>Appointed ambassadors (published / total)</td>
                <td className="text-right font-bold tabular-nums">
                  {publishedAmbCount} / {ambassadors.length}
                </td>
              </tr>
              <tr>
                <td>Pending ambassador applications</td>
                <td className="text-right font-bold tabular-nums">{pendingAmbCount}</td>
              </tr>
              <tr>
                <td>Presidents</td>
                <td className="text-right font-bold tabular-nums">{presidentCount}</td>
              </tr>
              <tr>
                <td>Honorary Advisors</td>
                <td className="text-right font-bold tabular-nums">{advisorCount}</td>
              </tr>
            </tbody>
          </table>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('membership_apps')}
              className="obrc-btn"
            >
              Open Membership Queue
            </button>
            <button
              type="button"
              onClick={() => setTab('ambassador_apps')}
              className="obrc-btn"
            >
              Open Ambassador Queue
            </button>
            <button
              type="button"
              onClick={() => {
                resetAdvisorForm();
                setAdvFormOpen(true);
                setTab('advisors');
              }}
              className="obrc-btn obrc-btn-primary"
            >
              Add Advisor or President
            </button>
          </div>
        </div>
      )}

      {/* MEMBERSHIP APPLICATIONS */}
      {tab === 'membership_apps' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3 border border-[#D7DBE0] bg-[#F7F8FA] p-3 text-[12px]">
            <div>
              <label htmlFor="st-mem-q" className="block font-bold mb-1">
                Search
              </label>
              <input
                id="st-mem-q"
                type="search"
                value={memQuery}
                onChange={(e) => setMemQuery(e.target.value)}
                placeholder="ID, name, institution, country"
                className="obrc-input h-[32px] w-[240px]"
              />
            </div>
            <div>
              <label htmlFor="st-mem-status" className="block font-bold mb-1">
                Status
              </label>
              <select
                id="st-mem-status"
                value={memStatusFilter}
                onChange={(e) =>
                  setMemStatusFilter(e.target.value as 'all' | ApplicationStatus)
                }
                className="obrc-select h-[32px]"
              >
                <option value="all">All statuses</option>
                {APPLICATION_STATUSES.filter((s) => s !== 'Draft').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <AdminMembershipTable
            applications={memQueue}
            onQuickStatus={(id, status) => {
              staffUpdateCommunityAppStatus(id, status, '', true);
              showNotice(`Membership application ${id} set to ${status}.`);
            }}
          />
        </div>
      )}

      {/* AMBASSADOR APPLICATIONS */}
      {tab === 'ambassador_apps' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3 border border-[#D7DBE0] bg-[#F7F8FA] p-3 text-[12px]">
            <div>
              <label htmlFor="st-amb-q" className="block font-bold mb-1">
                Search
              </label>
              <input
                id="st-amb-q"
                type="search"
                value={ambQuery}
                onChange={(e) => setAmbQuery(e.target.value)}
                placeholder="ID, name, institution, region"
                className="obrc-input h-[32px] w-[240px]"
              />
            </div>
            <div>
              <label htmlFor="st-amb-status" className="block font-bold mb-1">
                Status
              </label>
              <select
                id="st-amb-status"
                value={ambStatusFilter}
                onChange={(e) =>
                  setAmbStatusFilter(e.target.value as 'all' | ApplicationStatus)
                }
                className="obrc-select h-[32px]"
              >
                <option value="all">All statuses</option>
                {APPLICATION_STATUSES.filter((s) => s !== 'Draft').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <AdminAmbassadorTable
            applications={ambQueue}
            onQuickStatus={(id, status) => {
              if (status === 'Approved') {
                const res = staffApproveAmbassadorApp(id, '');
                showNotice(
                  `Approved ${id}. Draft profile "${res.ambassador.displayName}" created (unpublished).`
                );
              } else {
                staffUpdateCommunityAppStatus(id, status, '', true);
                showNotice(`Ambassador application ${id} set to ${status}.`);
              }
            }}
            onApproveAmbassador={(id) => {
              const res = staffApproveAmbassadorApp(id, 'Approved for Ambassador Wall draft.');
              showNotice(
                `Approved ${res.ambassador.displayName}. Edit and publish under the Ambassadors tab.`
              );
              setTab('ambassadors');
            }}
          />
        </div>
      )}

      {/* AMBASSADORS MANAGEMENT */}
      {tab === 'ambassadors' && (
        <div className="space-y-4">
          {ambassadors.length === 0 ? (
            <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px] text-[#555555]">
              No approved ambassadors yet. Approve an application from the Ambassador Queue
              to create an Ambassador profile.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="obrc-table text-[12px]">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>ID</th>
                    <th>Institution / Country</th>
                    <th>Wall Status</th>
                    <th>Role Status</th>
                    <th className="w-[260px]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {ambassadors.map((a) => (
                    <tr key={a.id}>
                      <td className="font-bold">
                        {a.published ? (
                          <Link
                            href={`/ambassadors/${encodeURIComponent(a.slug)}`}
                            className="obrc-link"
                          >
                            {a.displayName}
                          </Link>
                        ) : (
                          a.displayName
                        )}
                      </td>
                      <td className="tabular-nums whitespace-nowrap">{a.ambassadorId}</td>
                      <td>
                        {a.institution} · {a.country}
                      </td>
                      <td>
                        <RoleStatusBadge
                          label={a.published ? 'Published' : 'Unpublished'}
                          active={a.published}
                        />
                      </td>
                      <td>
                        <RoleStatusBadge
                          label={a.active ? 'Active' : 'Inactive'}
                          active={a.active}
                        />
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => openAmbEditor(a)}
                            className="obrc-btn obrc-btn-sm"
                          >
                            Edit
                          </button>
                          {a.published ? (
                            <button
                              type="button"
                              onClick={() => {
                                staffUnpublishAmbassadorProfile(a.id);
                                showNotice(`Unpublished ${a.displayName}.`);
                              }}
                              className="obrc-btn obrc-btn-sm"
                            >
                              Unpublish
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                staffSavePublishedAmbassador(a.id, { published: true });
                                showNotice(`Published ${a.displayName} to Ambassador Wall.`);
                              }}
                              className="obrc-btn obrc-btn-primary obrc-btn-sm"
                            >
                              Publish
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              staffRemoveAmbassadorProfile(a.id);
                              showNotice(`Removed ${a.displayName}.`);
                            }}
                            className="obrc-btn obrc-btn-danger obrc-btn-sm"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {editingAmbId && (
            <div className="border border-[#244B73] bg-[#F7F8FA] p-4 space-y-3 max-w-[820px]">
              <h2 className="text-[16px] font-bold">Edit Ambassador public profile</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
                <div>
                  <label htmlFor="ed-amb-name" className="block font-bold mb-1">
                    Display name
                  </label>
                  <input
                    id="ed-amb-name"
                    type="text"
                    value={ambDraft.displayName || ''}
                    onChange={(e) =>
                      setAmbDraft((d) => ({ ...d, displayName: e.target.value }))
                    }
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div>
                  <label htmlFor="ed-amb-title" className="block font-bold mb-1">
                    Public title
                  </label>
                  <input
                    id="ed-amb-title"
                    type="text"
                    value={ambDraft.title || ''}
                    onChange={(e) => setAmbDraft((d) => ({ ...d, title: e.target.value }))}
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div>
                  <label htmlFor="ed-amb-inst" className="block font-bold mb-1">
                    Institution
                  </label>
                  <input
                    id="ed-amb-inst"
                    type="text"
                    value={ambDraft.institution || ''}
                    onChange={(e) =>
                      setAmbDraft((d) => ({ ...d, institution: e.target.value }))
                    }
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div>
                  <label htmlFor="ed-amb-country" className="block font-bold mb-1">
                    Country
                  </label>
                  <input
                    id="ed-amb-country"
                    type="text"
                    value={ambDraft.country || ''}
                    onChange={(e) =>
                      setAmbDraft((d) => ({ ...d, country: e.target.value }))
                    }
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div>
                  <label htmlFor="ed-amb-email" className="block font-bold mb-1">
                    Public contact email (optional)
                  </label>
                  <input
                    id="ed-amb-email"
                    type="email"
                    value={ambDraft.publicEmail || ''}
                    onChange={(e) =>
                      setAmbDraft((d) => ({ ...d, publicEmail: e.target.value }))
                    }
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div>
                  <label htmlFor="ed-amb-focus" className="block font-bold mb-1">
                    Focus areas (comma-separated)
                  </label>
                  <input
                    id="ed-amb-focus"
                    type="text"
                    value={ambFocusText}
                    onChange={(e) => setAmbFocusText(e.target.value)}
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div>
                  <label htmlFor="ed-amb-langs" className="block font-bold mb-1">
                    Languages (comma-separated)
                  </label>
                  <input
                    id="ed-amb-langs"
                    type="text"
                    value={ambLangText}
                    onChange={(e) => setAmbLangText(e.target.value)}
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(ambDraft.active)}
                      onChange={(e) =>
                        setAmbDraft((d) => ({ ...d, active: e.target.checked }))
                      }
                    />
                    <span>Active Ambassador</span>
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="ed-amb-bio" className="block text-[13px] font-bold mb-1">
                  Public biography
                </label>
                <textarea
                  id="ed-amb-bio"
                  rows={3}
                  value={ambDraft.bio || ''}
                  onChange={(e) => setAmbDraft((d) => ({ ...d, bio: e.target.value }))}
                  className="obrc-textarea w-full"
                />
              </div>

              <PhotoUploader
                id="ed-amb-photo"
                label="Ambassador photo"
                photoUrl={ambDraft.photoUrl}
                photoAlt={ambDraft.photoAlt || ''}
                onChangePhoto={(url) => setAmbDraft((d) => ({ ...d, photoUrl: url }))}
                onChangeAlt={(alt) => setAmbDraft((d) => ({ ...d, photoAlt: alt }))}
              />

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleSaveAmbassador(true)}
                  className="obrc-btn obrc-btn-primary"
                >
                  Save &amp; publish to wall
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveAmbassador(Boolean(ambDraft.published))}
                  className="obrc-btn"
                >
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditingAmbId(null)}
                  className="obrc-btn"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ADVISORS & PRESIDENTS */}
      {tab === 'advisors' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] text-[#555555]">
              Staff create and manage Honorary Advisors and Presidents directly. There is
              no public application form for these roles.
            </p>
            <button
              type="button"
              onClick={() => {
                resetAdvisorForm();
                setAdvFormOpen(true);
              }}
              className="obrc-btn obrc-btn-primary"
            >
              Create Advisor or President
            </button>
          </div>

          {sortedAdvisors.length === 0 ? (
            <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px] text-[#555555]">
              No Honorary Advisors or Presidents created yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="obrc-table text-[12px]">
                <thead>
                  <tr>
                    <th className="w-[70px]">Order</th>
                    <th>Full name</th>
                    <th>Role</th>
                    <th>Institution / Country</th>
                    <th>Term</th>
                    <th>Status</th>
                    <th className="w-[260px]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedAdvisors.map((person) => (
                    <tr key={person.id}>
                      <td className="whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <span className="tabular-nums font-semibold mr-1">{person.order}</span>
                          <button
                            type="button"
                            onClick={() => staffMoveAdvisorOrder(person.id, 'up')}
                            aria-label={`Move ${person.fullName} up`}
                            className="border border-[#D7DBE0] px-1 text-[11px] bg-white hover:bg-[#F7F8FA] cursor-pointer"
                          >
                            &uarr;
                          </button>
                          <button
                            type="button"
                            onClick={() => staffMoveAdvisorOrder(person.id, 'down')}
                            aria-label={`Move ${person.fullName} down`}
                            className="border border-[#D7DBE0] px-1 text-[11px] bg-white hover:bg-[#F7F8FA] cursor-pointer"
                          >
                            &darr;
                          </button>
                        </div>
                      </td>
                      <td className="font-bold">
                        {person.published ? (
                          <Link
                            href={`/advisors/${encodeURIComponent(person.slug)}`}
                            className="obrc-link"
                          >
                            {person.fullName}
                          </Link>
                        ) : (
                          person.fullName
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        {person.roleType === 'president' ? 'President' : 'Honorary Advisor'}
                      </td>
                      <td>
                        {person.institution} · {person.country}
                      </td>
                      <td className="tabular-nums whitespace-nowrap">
                        {person.termStart}
                        {person.termEnd ? ` – ${person.termEnd}` : ''}
                      </td>
                      <td>
                        <RoleStatusBadge
                          label={person.published ? 'Published' : 'Draft'}
                          active={person.published}
                        />
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => openAdvisorEdit(person)}
                            className="obrc-btn obrc-btn-sm"
                          >
                            Edit
                          </button>
                          {person.published ? (
                            <button
                              type="button"
                              onClick={() => {
                                staffUnpublishAdvisorEntry(person.id);
                                showNotice(`Unpublished ${person.fullName}.`);
                              }}
                              className="obrc-btn obrc-btn-sm"
                            >
                              Unpublish
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                staffPublishAdvisorEntry(person.id);
                                showNotice(`Published ${person.fullName}.`);
                              }}
                              className="obrc-btn obrc-btn-primary obrc-btn-sm"
                            >
                              Publish
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              staffRemoveAdvisorEntry(person.id);
                              showNotice(`Removed ${person.fullName}.`);
                            }}
                            className="obrc-btn obrc-btn-danger obrc-btn-sm"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {advFormOpen && (
            <form
              onSubmit={handleSaveAdvisor}
              className="border border-[#244B73] bg-[#F7F8FA] p-4 space-y-3 max-w-[820px]"
            >
              <h2 className="text-[16px] font-bold">
                {editingAdvisorId
                  ? 'Edit Advisor or President'
                  : 'Create Honorary Advisor or President'}
              </h2>
              {advError && (
                <div
                  role="alert"
                  className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
                >
                  {advError}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
                <div>
                  <label htmlFor="adv-name" className="block font-bold mb-1">
                    Full name <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <input
                    id="adv-name"
                    type="text"
                    value={advFullName}
                    onChange={(e) => setAdvFullName(e.target.value)}
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div>
                  <label htmlFor="adv-role" className="block font-bold mb-1">
                    Title / role <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <select
                    id="adv-role"
                    value={advRoleType}
                    onChange={(e) => setAdvRoleType(e.target.value as AdvisorRoleType)}
                    className="obrc-select w-full h-[36px]"
                  >
                    <option value="president">President</option>
                    <option value="honorary_advisor">Honorary Advisor</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="adv-inst" className="block font-bold mb-1">
                    Institution <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <input
                    id="adv-inst"
                    type="text"
                    value={advInstitution}
                    onChange={(e) => setAdvInstitution(e.target.value)}
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div>
                  <label htmlFor="adv-dept" className="block font-bold mb-1">
                    Department (optional)
                  </label>
                  <input
                    id="adv-dept"
                    type="text"
                    value={advDepartment}
                    onChange={(e) => setAdvDepartment(e.target.value)}
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div>
                  <label htmlFor="adv-country" className="block font-bold mb-1">
                    Country <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <input
                    id="adv-country"
                    type="text"
                    value={advCountry}
                    onChange={(e) => setAdvCountry(e.target.value)}
                    className="obrc-input w-full h-[36px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="adv-start" className="block font-bold mb-1">
                      Term start <span className="text-[#8B1E1E]">*</span>
                    </label>
                    <input
                      id="adv-start"
                      type="date"
                      value={advTermStart}
                      onChange={(e) => setAdvTermStart(e.target.value)}
                      className="obrc-input w-full h-[36px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="adv-end" className="block font-bold mb-1">
                      Term end
                    </label>
                    <input
                      id="adv-end"
                      type="date"
                      value={advTermEnd}
                      onChange={(e) => setAdvTermEnd(e.target.value)}
                      className="obrc-input w-full h-[36px]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="adv-bio" className="block text-[13px] font-bold mb-1">
                  Biography
                </label>
                <textarea
                  id="adv-bio"
                  rows={3}
                  value={advBio}
                  onChange={(e) => setAdvBio(e.target.value)}
                  className="obrc-textarea w-full"
                />
              </div>

              <div>
                <label htmlFor="adv-stmt" className="block text-[13px] font-bold mb-1">
                  Statement of role
                </label>
                <textarea
                  id="adv-stmt"
                  rows={2}
                  value={advStatement}
                  onChange={(e) => setAdvStatement(e.target.value)}
                  className="obrc-textarea w-full"
                />
              </div>

              <div>
                <label htmlFor="adv-links" className="block text-[13px] font-bold mb-1">
                  Public links (optional, one per line: <code>Label|https://...</code>)
                </label>
                <textarea
                  id="adv-links"
                  rows={2}
                  value={advLinksText}
                  onChange={(e) => setAdvLinksText(e.target.value)}
                  className="obrc-textarea w-full text-[12px]"
                />
              </div>

              <PhotoUploader
                id="adv-photo"
                label="Profile photo (optional)"
                photoUrl={advPhotoUrl}
                photoAlt={advPhotoAlt}
                onChangePhoto={setAdvPhotoUrl}
                onChangeAlt={setAdvPhotoAlt}
              />

              <label className="flex items-center gap-2 text-[13px] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={advPublished}
                  onChange={(e) => setAdvPublished(e.target.checked)}
                />
                <span>Publish on public Honorary Advisors and Presidents page</span>
              </label>

              <div className="flex flex-wrap gap-2 pt-2">
                <button type="submit" className="obrc-btn obrc-btn-primary">
                  {editingAdvisorId ? 'Save entry' : 'Create entry'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdvFormOpen(false);
                    resetAdvisorForm();
                  }}
                  className="obrc-btn"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

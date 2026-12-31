'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  slugify,
  staffListAmbassadorsAdmin,
  validateAmbassadorForPublish,
} from '@/lib/community-api';
import { Ambassador } from '@/lib/types';
import { useApp } from '@/components/AppContext';
import { StaffPlainNotFound } from '@/components/StaffShell';
import { PhotoUploader } from './PhotoUploader';
import { ConfirmActionModal } from './ConfirmActionModal';

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface AmbFormState {
  id: string;
  displayName: string;
  slug: string;
  title: string;
  ambassadorType: 'student' | 'research' | 'regional' | 'institutional';
  institution: string;
  department: string;
  position: string;
  country: string;
  region: string;
  languages: string;
  focusAreas: string;
  publicEmail: string;
  orcid: string;
  profileUrl: string;
  bio: string;
  activities: string;
  appointedAt: string;
  termEnd: string;
  photoUrl?: string;
  photoAlt: string;
  useInitialsFallback: boolean;
  active: boolean;
  published: boolean;
}

function toFormState(a: Ambassador): AmbFormState {
  return {
    id: a.id,
    displayName: a.displayName,
    slug: a.slug,
    title: a.title || 'OBRC Ambassador',
    ambassadorType: a.ambassadorType || 'research',
    institution: a.institution,
    department: a.department || '',
    position: a.position || '',
    country: a.country,
    region: a.region || '',
    languages: a.languages.join(', '),
    focusAreas: a.focusAreas.join(', '),
    publicEmail: a.publicEmail || '',
    orcid: a.orcid || '',
    profileUrl: a.profileUrl || '',
    bio: a.bio,
    activities: a.activities,
    appointedAt: a.appointedAt,
    termEnd: a.termEnd || '',
    photoUrl: a.photoUrl,
    photoAlt: a.photoAlt || '',
    useInitialsFallback: Boolean(a.useInitialsFallback),
    active: a.active,
    published: a.published,
  };
}

export function StaffAmbassadorWallManager() {
  const {
    staffUser,
    staffRole,
    hydrated,
    ambassadors,
    showNotice,
  } = useApp();

  const searchParams = useSearchParams();
  const rawPub = searchParams.get('published') || 'all';
  const rawActive = searchParams.get('active') || 'all';
  const initialEditId = searchParams.get('edit') || '';

  const [publishedFilter, setPublishedFilter] = useState<'all' | 'published' | 'unpublished'>(
    rawPub === 'published' || rawPub === 'unpublished' ? rawPub : 'all'
  );
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>(
    rawActive === 'active' || rawActive === 'inactive' ? rawActive : 'all'
  );
  const [countryFilter, setCountryFilter] = useState('all');
  const [q, setQ] = useState('');

  const [editing, setEditing] = useState<AmbFormState | null>(() => {
    if (!initialEditId) return null;
    const match = ambassadors.find((a) => a.id === initialEditId || a.ambassadorId === initialEditId);
    return match ? toFormState(match) : null;
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [confirmState, setConfirmState] = useState<{
    type: 'unpublish' | 'remove';
    amb: Ambassador;
  } | null>(null);

  const countries = useMemo(
    () => Array.from(new Set(ambassadors.map((a) => a.country))).sort(),
    [ambassadors]
  );

  const rows = useMemo(() => {
    if (!staffUser || !staffRole) return [];
    return staffListAmbassadorsAdmin(
      ambassadors,
      { published: publishedFilter, active: activeFilter, country: countryFilter, q },
      staffUser
    );
  }, [ambassadors, publishedFilter, activeFilter, countryFilter, q, staffUser, staffRole]);

  // Support late hydration when arriving with ?edit=<id>
  const editFromQuery =
    !editing && initialEditId
      ? ambassadors.find((a) => a.id === initialEditId || a.ambassadorId === initialEditId)
      : undefined;

  if (!hydrated) {
    return <div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>;
  }
  if (!staffUser || !staffRole) {
    return <StaffPlainNotFound />;
  }

  const openEditor = (a: Ambassador) => {
    setFormError(null);
    setEditing(toFormState(a));
  };

  const saveForm = async (publishAfterSave: boolean) => {
    if (!editing) return;
    setFormError(null);
    const target = ambassadors.find((x) => x.id === editing.id);
    if (!target) { setFormError('Ambassador record not found.'); return; }
    const merged: Ambassador = {
      ...target, displayName: editing.displayName.trim(), slug: slugify(editing.slug || editing.displayName),
      title: editing.title.trim() || 'OBRC Ambassador', ambassadorType: editing.ambassadorType, institution: editing.institution.trim(),
      department: editing.department.trim() || undefined, position: editing.position.trim() || undefined,
      country: editing.country.trim(), region: editing.region.trim() || undefined,
      languages: editing.languages.split(',').map(s=>s.trim()).filter(Boolean),
      focusAreas: editing.focusAreas.split(',').map(s=>s.trim()).filter(Boolean),
      publicEmail: editing.publicEmail.trim() || undefined, orcid: editing.orcid.trim() || undefined,
      profileUrl: editing.profileUrl.trim() || undefined, bio: editing.bio.trim(),
      activities: editing.activities.trim(), appointedAt: editing.appointedAt,
      termEnd: editing.termEnd || undefined, photoUrl: editing.photoUrl,
      photoAlt: editing.photoAlt.trim() || undefined, useInitialsFallback: editing.useInitialsFallback,
      active: editing.active, published: publishAfterSave || target.published,
    };
    if (merged.published) {
      const issue = validateAmbassadorForPublish(merged);
      if (issue) { setFormError(issue); return; }
    }
    try {
      const response = await fetch('/api/staff/ambassadors', {
        method:'PATCH', headers:{'Content-Type':'application/json'},
        body:JSON.stringify(merged),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to save profile.');
      showNotice(publishAfterSave && !target.published
        ? `Saved and published "${merged.displayName}" to the Ambassador Wall.`
        : `Saved ambassador profile "${merged.displayName}".`);
      window.location.reload();
    } catch(err) { setFormError(err instanceof Error ? err.message : 'Unable to save ambassador profile.'); }
  };

  const updateProfile = async (a: Ambassador, updates: Partial<Ambassador>, message: string) => {
    const merged = { ...a, ...updates };
    const response = await fetch('/api/staff/ambassadors', {
      method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(merged),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || 'Unable to update profile.');
    showNotice(message);
    window.location.reload();
  };

  const handlePublishQuick = async (a: Ambassador) => {
    setActionError(null);
    try {
      const issue = validateAmbassadorForPublish(a);
      if (issue) throw new Error(issue);
      await updateProfile(a, { published:true }, `Published "${a.displayName}" to the Ambassador Wall.`);
    } catch(err) { setActionError(err instanceof Error ? err.message : 'Unable to publish ambassador.'); }
  };

  const handleToggleActive = async (a: Ambassador) => {
    setActionError(null);
    try {
      await updateProfile(a, { active:!a.active }, `${a.active?'Deactivated':'Activated'} "${a.displayName}".`);
    } catch(err) { setActionError(err instanceof Error ? err.message : 'Unable to update status.'); }
  };

  const handleConfirm = async () => {
    if (!confirmState) return;
    setActionError(null);
    try {
      if (confirmState.type === 'unpublish') {
        await updateProfile(confirmState.amb, { published:false }, `Unpublished "${confirmState.amb.displayName}" from the Ambassador Wall.`);
      } else {
        const response = await fetch('/api/staff/ambassadors', {
          method:'DELETE', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({id:confirmState.amb.id}),
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || 'Unable to remove profile.');
        showNotice(`Removed "${confirmState.amb.displayName}" from the wall. Application history retained.`);
        window.location.reload();
      }
      setConfirmState(null);
    } catch(err) {
      setActionError(err instanceof Error ? err.message : 'Action failed.');
      setConfirmState(null);
    }
  };

  return (
    <div className="obrc-container py-6 space-y-5">
      <div className="border-b border-[#D7DBE0] pb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-[24px] font-bold text-[#1A1A1A]">
            Ambassador Wall Management
          </h1>
          <p className="text-[13px] text-[#555555]">
            Edit approved Ambassador profiles, verify photo or initials fallback approval,
            and explicitly publish entries to the public <code>/ambassadors</code> wall.
          </p>
        </div>
        <Link href="/staff/ambassador-applications" className="obrc-btn obrc-btn-sm">
          View Ambassador Applications
        </Link>
      </div>

      {editFromQuery && !editing && (
        <div className="border border-[#2B5C8F] bg-[#F7F8FA] p-3 text-[13px] flex flex-wrap items-center justify-between gap-2">
          <span>
            Ready to edit draft profile <strong>{editFromQuery.displayName}</strong> (
            <code>{editFromQuery.ambassadorId}</code>).
          </span>
          <button
            type="button"
            onClick={() => openEditor(editFromQuery)}
            className="obrc-btn obrc-btn-primary obrc-btn-sm"
          >
            Open Editor
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
        >
          {actionError}
        </div>
      )}

      {/* Inline Editor */}
      {editing && (
        <section className="border-2 border-[#244B73] bg-[#F7F8FA] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7DBE0] pb-2">
            <h2 className="text-[18px] font-bold">
              Edit Ambassador Profile — {editing.displayName}
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setFormError(null);
              }}
              className="obrc-btn obrc-btn-sm"
            >
              Close editor
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[13px]">
            <div>
              <label htmlFor="aw-name" className="block font-bold mb-1">
                Display name <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="aw-name"
                value={editing.displayName}
                onChange={(e) => setEditing({ ...editing, displayName: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-slug" className="block font-bold mb-1">
                URL slug (unique) <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="aw-slug"
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-title" className="block font-bold mb-1">
                Title
              </label>
              <input
                id="aw-title"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-category" className="block font-bold mb-1">Ambassador category *</label>
              <select id="aw-category" value={editing.ambassadorType} onChange={(e) => setEditing({ ...editing, ambassadorType: e.target.value as AmbFormState['ambassadorType'] })} className="obrc-select w-full bg-white"><option value="student">Student Ambassador</option><option value="research">Research Ambassador</option><option value="regional">Regional Ambassador</option><option value="institutional">Institutional Ambassador</option></select>
            </div>
            <div>
              <label htmlFor="aw-inst" className="block font-bold mb-1">
                Institution <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="aw-inst"
                value={editing.institution}
                onChange={(e) => setEditing({ ...editing, institution: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-dept" className="block font-bold mb-1">
                Department
              </label>
              <input
                id="aw-dept"
                value={editing.department}
                onChange={(e) => setEditing({ ...editing, department: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-pos" className="block font-bold mb-1">
                Position
              </label>
              <input
                id="aw-pos"
                value={editing.position}
                onChange={(e) => setEditing({ ...editing, position: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-country" className="block font-bold mb-1">
                Country <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="aw-country"
                value={editing.country}
                onChange={(e) => setEditing({ ...editing, country: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-region" className="block font-bold mb-1">
                Region
              </label>
              <input
                id="aw-region"
                value={editing.region}
                onChange={(e) => setEditing({ ...editing, region: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-email" className="block font-bold mb-1">
                Public contact email
              </label>
              <input
                id="aw-email"
                type="email"
                value={editing.publicEmail}
                onChange={(e) => setEditing({ ...editing, publicEmail: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-lang" className="block font-bold mb-1">
                Languages (comma-separated)
              </label>
              <input
                id="aw-lang"
                value={editing.languages}
                onChange={(e) => setEditing({ ...editing, languages: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-focus" className="block font-bold mb-1">
                Focus areas (comma-separated)
              </label>
              <input
                id="aw-focus"
                value={editing.focusAreas}
                onChange={(e) => setEditing({ ...editing, focusAreas: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-orcid" className="block font-bold mb-1">
                ORCID
              </label>
              <input
                id="aw-orcid"
                value={editing.orcid}
                onChange={(e) => setEditing({ ...editing, orcid: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-url" className="block font-bold mb-1">
                Public institutional profile URL
              </label>
              <input
                id="aw-url"
                type="url"
                value={editing.profileUrl}
                onChange={(e) => setEditing({ ...editing, profileUrl: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-appointed" className="block font-bold mb-1">
                Appointed date
              </label>
              <input
                id="aw-appointed"
                type="date"
                value={editing.appointedAt}
                onChange={(e) => setEditing({ ...editing, appointedAt: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-termend" className="block font-bold mb-1">
                Term end date
              </label>
              <input
                id="aw-termend"
                type="date"
                value={editing.termEnd}
                onChange={(e) => setEditing({ ...editing, termEnd: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
            <div>
              <label htmlFor="aw-bio" className="block font-bold mb-1">
                Biography <span className="text-[#8B1E1E]">*</span>
              </label>
              <textarea
                id="aw-bio"
                rows={4}
                value={editing.bio}
                onChange={(e) => setEditing({ ...editing, bio: e.target.value })}
                className="obrc-textarea w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="aw-act" className="block font-bold mb-1">
                Outreach activities / 12-month plan
              </label>
              <textarea
                id="aw-act"
                rows={4}
                value={editing.activities}
                onChange={(e) => setEditing({ ...editing, activities: e.target.value })}
                className="obrc-textarea w-full bg-white"
              />
            </div>
          </div>

          <div className="border-t border-[#D7DBE0] pt-3 space-y-3">
            <PhotoUploader
              id="aw-photo"
              label="Profile Photo (required unless initials fallback is approved)"
              photoUrl={editing.photoUrl}
              photoAlt={editing.photoAlt}
              onChangePhoto={(url) => setEditing({ ...editing, photoUrl: url })}
              onChangeAlt={(alt) => setEditing({ ...editing, photoAlt: alt })}
            />
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={editing.useInitialsFallback}
                onChange={(e) =>
                  setEditing({ ...editing, useInitialsFallback: e.target.checked })
                }
              />
              Approve monochrome initials fallback if no profile photo is uploaded
            </label>
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
              />
              Active Ambassador
            </label>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[#D7DBE0] pt-3">
            <button
              type="button"
              onClick={() => saveForm(false)}
              className="obrc-btn"
            >
              {editing.published ? 'Save Changes' : 'Save Draft'}
            </button>
            {!editing.published && (
              <button
                type="button"
                onClick={() => saveForm(true)}
                className="obrc-btn obrc-btn-primary"
              >
                Save &amp; Publish to Ambassador Wall
              </button>
            )}
          </div>
        </section>
      )}

      {/* Filter bar */}
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-[12px]">
        <div className="lg:col-span-2">
          <label htmlFor="aw-q" className="block font-bold mb-1">
            Search name, slug, ID, institution
          </label>
          <input
            id="aw-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, OBRC-AMB-..., institution"
            className="obrc-input w-full h-[32px]"
          />
        </div>
        <div>
          <label htmlFor="aw-f-pub" className="block font-bold mb-1">
            Publication status
          </label>
          <select
            id="aw-f-pub"
            value={publishedFilter}
            onChange={(e) =>
              setPublishedFilter(e.target.value as 'all' | 'published' | 'unpublished')
            }
            className="obrc-select w-full h-[32px]"
          >
            <option value="all">All</option>
            <option value="published">Published</option>
            <option value="unpublished">Unpublished (draft)</option>
          </select>
        </div>
        <div>
          <label htmlFor="aw-f-act" className="block font-bold mb-1">
            Term status
          </label>
          <select
            id="aw-f-act"
            value={activeFilter}
            onChange={(e) =>
              setActiveFilter(e.target.value as 'all' | 'active' | 'inactive')
            }
            className="obrc-select w-full h-[32px]"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div>
          <label htmlFor="aw-f-country" className="block font-bold mb-1">
            Country
          </label>
          <select
            id="aw-f-country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="obrc-select w-full h-[32px]"
          >
            <option value="all">All countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[14px] text-[#555555]">
          No ambassador profiles are currently listed matching these filters. Approved
          ambassador applications appear here as unpublished drafts for editorial review.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th className="w-[54px]">Photo</th>
                <th>Name</th>
                <th>Slug</th>
                <th>Category</th>
                <th>Professional designation</th>
                <th>Institution</th>
                <th>Country / Region</th>
                <th>Published</th>
                <th>Active</th>
                <th>Appointed</th>
                <th>Term end</th>
                <th className="w-[290px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div className="w-[40px] h-[40px] border border-[#D7DBE0] bg-[#F7F8FA] flex items-center justify-center overflow-hidden text-[11px] font-bold text-[#555555]">
                      {a.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={a.photoUrl}
                          alt={a.photoAlt || `Photo of ${a.displayName}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        initialsOf(a.displayName)
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="font-semibold">{a.displayName}</div>
                    <div className="text-[11px] text-[#555555] tabular-nums">
                      {a.ambassadorId}
                    </div>
                  </td>
                  <td>
                    <code className="text-[11px]">{a.slug}</code>
                  </td>
                  <td>{({student:'Student Ambassador',research:'Research Ambassador',regional:'Regional Ambassador',institutional:'Institutional Ambassador'} as const)[a.ambassadorType || 'research']}</td>
                  <td>{a.position || '—'}</td>
                  <td>{a.institution}</td>
                  <td>
                    <div>{a.country}</div>
                    {a.region && (
                      <div className="text-[11px] text-[#555555]">{a.region}</div>
                    )}
                  </td>
                  <td>
                    <span
                      className={`inline-block border px-1.5 py-0.5 text-[11px] font-bold ${
                        a.published
                          ? 'border-[#2B5C34] bg-[#EDF5EE] text-[#1D4023]'
                          : 'border-[#8A5A00] bg-[#FFF8E6] text-[#6B4600]'
                      }`}
                    >
                      {a.published ? 'Published' : 'Unpublished'}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`inline-block border px-1.5 py-0.5 text-[11px] font-bold ${
                        a.active
                          ? 'border-[#2B5C8F] bg-[#EEF3F8] text-[#1B3A5C]'
                          : 'border-[#D7DBE0] bg-[#F7F8FA] text-[#555555]'
                      }`}
                    >
                      {a.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="tabular-nums whitespace-nowrap">{a.appointedAt}</td>
                  <td className="tabular-nums whitespace-nowrap">{a.termEnd || '—'}</td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      {a.published && (
                        <Link
                          href={`/ambassadors/${encodeURIComponent(a.slug)}`}
                          className="obrc-btn obrc-btn-sm"
                        >
                          View public
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditor(a)}
                        className="obrc-btn obrc-btn-sm"
                      >
                        Edit profile
                      </button>
                      {a.published ? (
                        <button
                          type="button"
                          onClick={() => setConfirmState({ type: 'unpublish', amb: a })}
                          className="obrc-btn obrc-btn-sm"
                        >
                          Unpublish
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePublishQuick(a)}
                          className="obrc-btn obrc-btn-primary obrc-btn-sm"
                        >
                          Publish
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleActive(a)}
                        className="obrc-btn obrc-btn-sm"
                      >
                        {a.active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmState({ type: 'remove', amb: a })}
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

      <ConfirmActionModal
        open={Boolean(confirmState)}
        title={
          confirmState?.type === 'unpublish'
            ? 'Unpublish from Ambassador Wall'
            : 'Remove Ambassador Profile'
        }
        message={
          confirmState?.type === 'unpublish'
            ? `Unpublish "${confirmState.amb.displayName}" from the public Ambassador Wall? The profile record will remain here as a draft.`
            : confirmState
            ? `Remove "${confirmState.amb.displayName}" (${confirmState.amb.ambassadorId}) from the Ambassador Wall? Their original application history will be retained.`
            : ''
        }
        confirmLabel={confirmState?.type === 'unpublish' ? 'Unpublish' : 'Remove Profile'}
        danger={confirmState?.type === 'remove'}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

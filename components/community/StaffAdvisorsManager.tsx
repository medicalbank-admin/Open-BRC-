'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  slugify,
  staffListAdvisorsAdmin,
  validateAdvisorForPublish,
} from '@/lib/community-api';
import { Advisor, AdvisorPublicLink, AdvisorRoleType } from '@/lib/types';
import { useApp } from '@/components/AppContext';
import { StaffPlainNotFound } from '@/components/StaffShell';
import { PhotoUploader } from './PhotoUploader';
import { ConfirmActionModal } from './ConfirmActionModal';

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface AdvisorFormState {
  id: string | null;
  fullName: string;
  slug: string;
  roleType: AdvisorRoleType;
  institution: string;
  department: string;
  country: string;
  termStart: string;
  termEnd: string;
  photoUrl?: string;
  photoAlt: string;
  bio: string;
  statement: string;
  publicLinks: AdvisorPublicLink[];
  order: string;
  published: boolean;
}

function emptyForm(defaultRole: AdvisorRoleType = 'honorary_advisor'): AdvisorFormState {
  return {
    id: null,
    fullName: '',
    slug: '',
    roleType: defaultRole,
    institution: '',
    department: '',
    country: '',
    termStart: new Date().toISOString().slice(0, 10),
    termEnd: '',
    photoUrl: undefined,
    photoAlt: '',
    bio: '',
    statement: '',
    publicLinks: [],
    order: '',
    published: false,
  };
}

function fromAdvisor(a: Advisor): AdvisorFormState {
  return {
    id: a.id,
    fullName: a.fullName,
    slug: a.slug,
    roleType: a.roleType,
    institution: a.institution,
    department: a.department || '',
    country: a.country,
    termStart: a.termStart,
    termEnd: a.termEnd || '',
    photoUrl: a.photoUrl,
    photoAlt: a.photoAlt || '',
    bio: a.bio,
    statement: a.statement,
    publicLinks: a.publicLinks.map((l) => ({ ...l })),
    order: String(a.order),
    published: a.published,
  };
}

export function StaffAdvisorsManager() {
  const { staffUser, staffRole, hydrated, showNotice } = useApp();
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const loadProfiles = async () => {
    setLoadingProfiles(true);
    try {
      const response = await fetch('/api/staff/advisors', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load governance profiles.');
      setAdvisors((result.profiles || []).map((p: any) => ({
        id: p.id, slug: p.slug, fullName: p.full_name, roleType: p.role_type,
        institution: p.institution, department: p.department || undefined, country: p.country,
        termStart: p.term_start, termEnd: p.term_end || undefined, photoUrl: p.photo_url,
        photoAlt: p.photo_alt, bio: p.bio, statement: p.statement || '',
        publicLinks: p.public_links || [], published: p.published, order: p.display_order,
      })));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to load profiles.');
    } finally { setLoadingProfiles(false); }
  };
  React.useEffect(() => { if (staffUser && staffRole) void loadProfiles(); }, [staffUser, staffRole]);

  const searchParams = useSearchParams();
  const rawRole = searchParams.get('roleType') || 'all';
  const rawPub = searchParams.get('published') || 'all';

  const [roleFilter, setRoleFilter] = useState<'all' | AdvisorRoleType>(
    rawRole === 'president' || rawRole === 'honorary_advisor' ? rawRole : 'all'
  );
  const [publishedFilter, setPublishedFilter] = useState<'all' | 'published' | 'unpublished'>(
    rawPub === 'published' || rawPub === 'unpublished' ? rawPub : 'all'
  );
  const [countryFilter, setCountryFilter] = useState('all');
  const [q, setQ] = useState('');

  const [form, setForm] = useState<AdvisorFormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    type: 'unpublish' | 'delete';
    advisor: Advisor;
  } | null>(null);

  const countries = useMemo(
    () => Array.from(new Set(advisors.map((a) => a.country))).sort(),
    [advisors]
  );

  const rows = useMemo(() => {
    if (!staffUser || !staffRole) return [];
    return staffListAdvisorsAdmin(
      advisors,
      { roleType: roleFilter, published: publishedFilter, country: countryFilter, q },
      staffUser
    );
  }, [advisors, roleFilter, publishedFilter, countryFilter, q, staffUser, staffRole]);

  if (!hydrated || loadingProfiles) {
    return <div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>;
  }
  if (!staffUser || !staffRole) {
    return <StaffPlainNotFound />;
  }

  const updateLinkRow = (idx: number, field: 'label' | 'url', value: string) => {
    if (!form) return;
    setForm({
      ...form,
      publicLinks: form.publicLinks.map((l, i) => (i === idx ? { ...l, [field]: value } : l)),
    });
  };

  const addLinkRow = () => {
    if (!form) return;
    setForm({ ...form, publicLinks: [...form.publicLinks, { label: '', url: '' }] });
  };

  const removeLinkRow = (idx: number) => {
    if (!form) return;
    setForm({ ...form, publicLinks: form.publicLinks.filter((_, i) => i !== idx) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setFormError(null);

    const cleanedLinks = form.publicLinks
      .map((l) => ({ label: l.label.trim(), url: l.url.trim() }))
      .filter((l) => l.label && l.url);

    const parsedOrder = form.order.trim() ? parseInt(form.order, 10) : undefined;
    const payload = {
      fullName: form.fullName.trim(),
      slug: slugify(form.slug || form.fullName),
      roleType: form.roleType,
      institution: form.institution.trim(),
      department: form.department.trim() || undefined,
      country: form.country.trim(),
      termStart: form.termStart,
      termEnd: form.termEnd || undefined,
      photoUrl: form.photoUrl,
      photoAlt: form.photoAlt.trim() || undefined,
      bio: form.bio.trim(),
      statement: form.statement.trim(),
      publicLinks: cleanedLinks,
      order: parsedOrder && !Number.isNaN(parsedOrder) ? parsedOrder : undefined,
      published: form.published,
    };

    if (!payload.photoUrl) { setFormError('A profile photograph is required.'); return; }
    if (payload.bio.length < 100) { setFormError('Please enter a complete biography of at least 100 characters.'); return; }
    if (payload.published) {
      const err = validateAdvisorForPublish(payload);
      if (err) {
        setFormError(err);
        return;
      }
    } else if (!payload.fullName) {
      setFormError('Full name is required.');
      return;
    }

    try {
      const response = await fetch('/api/staff/advisors', {
        method: form.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, id: form.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save profile.');
      await loadProfiles();
      showNotice(form.id ? `Updated "${payload.fullName}".` : `Created "${payload.fullName}".`);
      setForm(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save entry.');
    }
  };

  const handlePublish = (a: Advisor) => {
    setActionError(null);
    void (async () => {
      try {
        const response = await fetch('/api/staff/advisors', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...a, published: true, id: a.id }) });
        const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Unable to publish.');
        await loadProfiles(); showNotice(`Published "${a.fullName}" to /advisors.`);
      } catch (err) { setActionError(err instanceof Error ? err.message : 'Unable to publish entry.'); }
    })();
  };

  const handleMove = (a: Advisor, direction: 'up' | 'down') => {
    setActionError(null);
    const ordered = [...advisors].sort((x,y) => x.order-y.order);
    const index = ordered.findIndex(x => x.id === a.id);
    const target = direction === 'up' ? index-1 : index+1;
    if (target < 0 || target >= ordered.length) return;
    const swapped = [...ordered]; [swapped[index], swapped[target]] = [swapped[target], swapped[index]];
    void Promise.all(swapped.map((item, i) => fetch('/api/staff/advisors', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...item, order: (i+1)*10, id: item.id }) }))).then(loadProfiles).catch(() => setActionError('Unable to reorder profiles.'));
  };

  const handleConfirm = () => {
    if (!confirmState) return;
    const selected = confirmState;
    setActionError(null);
    void (async () => {
      try {
        if (selected.type === 'unpublish') {
          const response = await fetch('/api/staff/advisors', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...selected.advisor, id: selected.advisor.id, published: false }) });
          const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Unable to unpublish.');
          showNotice(`Unpublished "${selected.advisor.fullName}".`);
        } else {
          const response = await fetch('/api/staff/advisors', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: selected.advisor.id }) });
          const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Unable to delete.');
          showNotice(`Deleted "${selected.advisor.fullName}".`);
        }
        await loadProfiles(); setConfirmState(null);
      } catch (err) { setActionError(err instanceof Error ? err.message : 'Action failed.'); setConfirmState(null); }
    })();
  };

  return (
    <div className="obrc-container py-6 space-y-5">
      <div className="border-b border-[#D7DBE0] pb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-[24px] font-bold text-[#1A1A1A]">
            Honorary Advisors &amp; Presidents
          </h1>
          <p className="text-[13px] text-[#555555]">
            Display-only governance directory records managed exclusively by OBRC staff.
            There are no public application, nomination, or contact forms for these roles.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setForm(emptyForm('president'));
            }}
            className="obrc-btn obrc-btn-primary obrc-btn-sm"
          >
            + Add President
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setForm(emptyForm('honorary_advisor'));
            }}
            className="obrc-btn obrc-btn-primary obrc-btn-sm"
          >
            + Add Honorary Advisor
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
        >
          {actionError}
        </div>
      )}

      {/* Create / Edit form */}
      {form && (
        <form
          onSubmit={handleSave}
          className="border-2 border-[#244B73] bg-[#F7F8FA] p-4 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7DBE0] pb-2">
            <h2 className="text-[18px] font-bold">
              {form.id ? `Edit Entry — ${form.fullName}` : 'Add Governance Entry'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setForm(null);
                setFormError(null);
              }}
              className="obrc-btn obrc-btn-sm"
            >
              Cancel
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
              <label htmlFor="adv-name" className="block font-bold mb-1">
                Full name <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="adv-name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="adv-role" className="block font-bold mb-1">
                Role type <span className="text-[#8B1E1E]">*</span>
              </label>
              <select
                id="adv-role"
                value={form.roleType}
                onChange={(e) =>
                  setForm({ ...form, roleType: e.target.value as AdvisorRoleType })
                }
                className="obrc-select w-full bg-white"
              >
                <option value="president">President</option>
                <option value="honorary_advisor">Honorary Advisor</option>
              </select>
            </div>
            <div>
              <label htmlFor="adv-slug" className="block font-bold mb-1">
                URL slug (auto-generated if blank)
              </label>
              <input
                id="adv-slug"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="adv-inst" className="block font-bold mb-1">
                Institution <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="adv-inst"
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="adv-dept" className="block font-bold mb-1">
                Department
              </label>
              <input
                id="adv-dept"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="adv-country" className="block font-bold mb-1">
                Country <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="adv-country"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="adv-start" className="block font-bold mb-1">
                Term start
              </label>
              <input
                id="adv-start"
                type="date"
                value={form.termStart}
                onChange={(e) => setForm({ ...form, termStart: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="adv-end" className="block font-bold mb-1">
                Term end (optional)
              </label>
              <input
                id="adv-end"
                type="date"
                value={form.termEnd}
                onChange={(e) => setForm({ ...form, termEnd: e.target.value })}
                className="obrc-input w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="adv-order" className="block font-bold mb-1">
                Display order
              </label>
              <input
                id="adv-order"
                type="number"
                min={1}
                value={form.order}
                onChange={(e) => setForm({ ...form, order: e.target.value })}
                placeholder="Auto"
                className="obrc-input w-full bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
            <div>
              <label htmlFor="adv-bio" className="block font-bold mb-1">
                Biography <span className="text-[#8B1E1E]">*</span>
              </label>
              <textarea
                id="adv-bio"
                rows={4}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="obrc-textarea w-full bg-white"
              />
            </div>
            <div>
              <label htmlFor="adv-stmt" className="block font-bold mb-1">
                Advisory / Presidential statement
              </label>
              <textarea
                id="adv-stmt"
                rows={4}
                value={form.statement}
                onChange={(e) => setForm({ ...form, statement: e.target.value })}
                className="obrc-textarea w-full bg-white"
              />
            </div>
          </div>

          {/* Repeatable public links */}
          <div className="border-t border-[#D7DBE0] pt-3 space-y-2 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="font-bold">Public institutional / profile links</span>
              <button type="button" onClick={addLinkRow} className="obrc-btn obrc-btn-sm">
                + Add link
              </button>
            </div>
            {form.publicLinks.length === 0 ? (
              <p className="text-[12px] text-[#555555]">No external links added.</p>
            ) : (
              <div className="space-y-2">
                {form.publicLinks.map((lnk, idx) => (
                  <div key={idx} className="grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-2">
                    <input
                      placeholder="Label (e.g., ORCID)"
                      value={lnk.label}
                      onChange={(e) => updateLinkRow(idx, 'label', e.target.value)}
                      className="obrc-input bg-white"
                    />
                    <input
                      type="url"
                      placeholder="https://..."
                      value={lnk.url}
                      onChange={(e) => updateLinkRow(idx, 'url', e.target.value)}
                      className="obrc-input bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeLinkRow(idx)}
                      className="obrc-btn obrc-btn-danger obrc-btn-sm"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[#D7DBE0] pt-3 space-y-3">
            <PhotoUploader
              id="adv-photo"
              label="Portrait photograph (required)"
              photoUrl={form.photoUrl}
              photoAlt={form.photoAlt}
              onChangePhoto={(url) => setForm({ ...form, photoUrl: url })}
              onChangeAlt={(alt) => setForm({ ...form, photoAlt: alt })}
            />
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              Publish on public <code>/advisors</code> directory
            </label>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[#D7DBE0] pt-3">
            <button type="submit" className="obrc-btn obrc-btn-primary">
              {form.id ? 'Save Changes' : 'Save Entry'}
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(null);
                setFormError(null);
              }}
              className="obrc-btn"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filter bar */}
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-[12px]">
        <div className="lg:col-span-2">
          <label htmlFor="adv-q" className="block font-bold mb-1">
            Search name, institution, slug
          </label>
          <input
            id="adv-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, institution"
            className="obrc-input w-full h-[32px]"
          />
        </div>
        <div>
          <label htmlFor="adv-f-role" className="block font-bold mb-1">
            Role type
          </label>
          <select
            id="adv-f-role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | AdvisorRoleType)}
            className="obrc-select w-full h-[32px]"
          >
            <option value="all">All roles</option>
            <option value="president">President</option>
            <option value="honorary_advisor">Honorary Advisor</option>
          </select>
        </div>
        <div>
          <label htmlFor="adv-f-pub" className="block font-bold mb-1">
            Status
          </label>
          <select
            id="adv-f-pub"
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
          <label htmlFor="adv-f-country" className="block font-bold mb-1">
            Country
          </label>
          <select
            id="adv-f-country"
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
          No Honorary Advisor or President entries exist yet. Use the buttons above to add
          real governance records when ready to publish.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th className="w-[82px]">Order</th>
                <th className="w-[54px]">Photo</th>
                <th>Name</th>
                <th>Role Type</th>
                <th>Institution</th>
                <th>Country</th>
                <th>Term start</th>
                <th>Term end</th>
                <th>Status</th>
                <th className="w-[260px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap tabular-nums">
                    <div className="flex items-center gap-1">
                      <span className="font-semibold w-[20px]">{a.order}</span>
                      <button
                        type="button"
                        onClick={() => handleMove(a, 'up')}
                        aria-label={`Move ${a.fullName} up`}
                        className="obrc-btn obrc-btn-sm px-1.5"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(a, 'down')}
                        aria-label={`Move ${a.fullName} down`}
                        className="obrc-btn obrc-btn-sm px-1.5"
                      >
                        ↓
                      </button>
                    </div>
                  </td>
                  <td>
                    <div className="w-[40px] h-[40px] border border-[#D7DBE0] bg-[#F7F8FA] flex items-center justify-center overflow-hidden text-[11px] font-bold text-[#555555]">
                      {a.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={a.photoUrl}
                          alt={a.photoAlt || `Portrait of ${a.fullName}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        initialsOf(a.fullName)
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="font-semibold">{a.fullName}</div>
                    <code className="text-[11px] text-[#555555]">{a.slug}</code>
                  </td>
                  <td className="whitespace-nowrap">
                    {a.roleType === 'president' ? 'President' : 'Honorary Advisor'}
                  </td>
                  <td>{a.institution}</td>
                  <td>{a.country}</td>
                  <td className="tabular-nums whitespace-nowrap">{a.termStart}</td>
                  <td className="tabular-nums whitespace-nowrap">{a.termEnd || '—'}</td>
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
                    <div className="flex flex-wrap gap-1.5">
                      {a.published && (
                        <Link
                          href={`/advisors/${encodeURIComponent(a.slug)}`}
                          className="obrc-btn obrc-btn-sm"
                        >
                          View
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setFormError(null);
                          setForm(fromAdvisor(a));
                        }}
                        className="obrc-btn obrc-btn-sm"
                      >
                        Edit
                      </button>
                      {a.published ? (
                        <button
                          type="button"
                          onClick={() => setConfirmState({ type: 'unpublish', advisor: a })}
                          className="obrc-btn obrc-btn-sm"
                        >
                          Unpublish
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePublish(a)}
                          className="obrc-btn obrc-btn-primary obrc-btn-sm"
                        >
                          Publish
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmState({ type: 'delete', advisor: a })}
                        className="obrc-btn obrc-btn-danger obrc-btn-sm"
                      >
                        Delete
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
            ? 'Unpublish Governance Entry'
            : 'Delete Governance Entry'
        }
        message={
          confirmState?.type === 'unpublish'
            ? `Unpublish "${confirmState.advisor.fullName}" from the public /advisors directory?`
            : confirmState
            ? `Permanently delete "${confirmState.advisor.fullName}"? This action is recorded in the audit log.`
            : ''
        }
        confirmLabel={confirmState?.type === 'unpublish' ? 'Unpublish' : 'Delete'}
        danger={confirmState?.type === 'delete'}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

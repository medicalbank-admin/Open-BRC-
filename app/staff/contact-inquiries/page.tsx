'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type Inquiry = { id: string; name: string; email: string; topic: string; message: string; status: string; created_at: string };

const topicLabels: Record<string, string> = { general: 'General inquiry', protocol: 'Protocol support', correction: 'Correction / takedown', ethics: 'Research ethics', accessibility: 'Accessibility' };

export default function StaffContactInboxPage() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  async function load() {
    setLoading(true);
    try {
      const response = await fetch('/api/contact', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load inquiries.');
      setItems(result.inquiries || []);
      setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load inquiries.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  async function updateStatus(id: string, status: string) {
    const response = await fetch('/api/contact', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) });
    const result = await response.json();
    if (!response.ok) { setError(result.error || 'Unable to update inquiry.'); return; }
    setItems(current => current.map(item => item.id === id ? { ...item, status } : item));
  }

  const visible = items.filter(item => filter === 'all' || item.status === filter);
  return (
    <main className="obrc-container py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><Link href="/staff/access" className="obrc-link text-[13px]">← Staff portal</Link><h1 className="mt-2 text-2xl font-bold">Contact inbox</h1><p className="text-sm text-[#666]">Public inquiries submitted through the OBRC contact page.</p></div>
        <button onClick={() => void load()} className="obrc-btn">Refresh inbox</button>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {['all','new','read','replied','closed'].map(value => <button key={value} onClick={() => setFilter(value)} className={`obrc-btn obrc-btn-sm ${filter === value ? 'obrc-btn-primary' : ''}`}>{value === 'all' ? 'All' : value[0].toUpperCase() + value.slice(1)}{value === 'new' ? ` (${items.filter(i => i.status === 'new').length})` : ''}</button>)}
      </div>
      {error && <p role="alert" className="mb-4 border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {loading ? <p>Loading inquiries…</p> : visible.length === 0 ? <div className="border border-[#D7DBE0] p-6 text-sm text-[#666]">No inquiries in this view.</div> : (
        <div className="space-y-4">{visible.map(item => <article key={item.id} className="border border-[#D7DBE0] bg-white p-4">
          <div className="flex flex-wrap justify-between gap-2"><div><h2 className="font-bold">{item.name}</h2><a className="obrc-link text-sm" href={`mailto:${item.email}?subject=${encodeURIComponent('Re: OBRC inquiry')}`}>{item.email}</a></div><div className="text-right text-xs text-[#666]"><p>{new Date(item.created_at).toLocaleString()}</p><p className="mt-1 font-semibold uppercase">{item.status}</p></div></div>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#555]">{topicLabels[item.topic] || item.topic}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{item.message}</p>
          <div className="mt-4 flex flex-wrap gap-2"><a className="obrc-btn obrc-btn-sm" href={`mailto:${item.email}?subject=${encodeURIComponent('Re: OBRC inquiry')}`}>Reply by email</a><select aria-label={`Status for inquiry from ${item.name}`} value={item.status} onChange={e => void updateStatus(item.id, e.target.value)} className="obrc-select text-sm"><option value="new">New</option><option value="read">Read</option><option value="replied">Replied</option><option value="closed">Closed</option></select></div>
        </article>)}</div>
      )}
    </main>
  );
}

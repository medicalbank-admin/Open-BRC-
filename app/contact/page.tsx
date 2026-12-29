'use client';

import React, { useState } from 'react';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('general');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Complete your name, a valid email address, and your message.');
      return;
    }
    setSending(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, message, website }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Your inquiry could not be submitted.');
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit your inquiry. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <PolicyPageShell title="Contact OBRC">
      <p>
        Direct repository inquiries, protocol registration questions, correction requests,
        and technical support issues to the appropriate desk below.
      </p>
      <table className="obrc-table my-4">
        <tbody>
          <tr><th className="w-[220px]">Repository Curation Desk</th><td><a href="mailto:obrcofficial.info@gmail.com">obrcofficial.info@gmail.com</a></td></tr>
          <tr><th>Protocol Registry Desk</th><td><a href="mailto:obrcofficial.info@gmail.com">obrcofficial.info@gmail.com</a></td></tr>
          <tr><th>Corrections &amp; Ethics</th><td><a href="mailto:obrcofficial.info@gmail.com">obrcofficial.info@gmail.com</a></td></tr>
          <tr><th>Accessibility &amp; Support</th><td><a href="mailto:obrcofficial.info@gmail.com">obrcofficial.info@gmail.com</a></td></tr>
        </tbody>
      </table>

      <h2>Send an inquiry</h2>
      {sent ? (
        <div role="status" className="border border-[#244B73] bg-[#F7F8FA] p-4 text-[13px] space-y-2">
          <p className="font-bold text-[#1A1A1A]">Your inquiry has been submitted.</p>
          <p>Thank you, {name}. Your message has been securely recorded in the OBRC contact inbox. The team can review it and respond using the email address you provided.</p>
          <button type="button" onClick={() => { setSent(false); setName(''); setEmail(''); setMessage(''); setTopic('general'); }} className="obrc-btn obrc-btn-sm">Send another message</button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="border border-[#D7DBE0] p-4 space-y-3 bg-white">
          {error && <div role="alert" className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label htmlFor="contact-name" className="block text-[13px] font-bold mb-1">Name <span className="text-[#8B1E1E]">*</span></label><input id="contact-name" type="text" autoComplete="name" maxLength={120} required value={name} onChange={e => setName(e.target.value)} className="obrc-input w-full" /></div>
            <div><label htmlFor="contact-email" className="block text-[13px] font-bold mb-1">Email <span className="text-[#8B1E1E]">*</span></label><input id="contact-email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={e => setEmail(e.target.value)} className="obrc-input w-full" /></div>
          </div>
          <div><label htmlFor="contact-topic" className="block text-[13px] font-bold mb-1">Topic</label><select id="contact-topic" value={topic} onChange={e => setTopic(e.target.value)} className="obrc-select w-full max-w-[320px]"><option value="general">General inquiry</option><option value="protocol">Protocol registration support</option><option value="correction">Correction / Takedown request</option><option value="ethics">Research ethics &amp; integrity</option><option value="accessibility">Accessibility</option></select></div>
          <div><label htmlFor="contact-message" className="block text-[13px] font-bold mb-1">Message <span className="text-[#8B1E1E]">*</span></label><textarea id="contact-message" rows={5} minLength={10} maxLength={5000} required value={message} onChange={e => setMessage(e.target.value)} className="obrc-textarea w-full" /><p className="text-[11px] text-[#666] text-right">{message.length}/5000</p></div>
          <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"><label htmlFor="contact-website">Leave this field empty</label><input id="contact-website" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} /></div>
          <button type="submit" disabled={sending} className="obrc-btn obrc-btn-primary disabled:opacity-60">{sending ? 'Submitting…' : 'Submit inquiry'}</button>
        </form>
      )}
    </PolicyPageShell>
  );
}

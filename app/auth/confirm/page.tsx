'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';

export default function ConfirmEmailPage() {
  const [email, setEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('email') || '';
    setEmail(value);
  }, []);
  async function resend() {
    if (!email) { setError('Return to registration and enter your email address first.'); return; }
    setResending(true); setError(''); setNotice('');
    try {
      const { error: resendError } = await createClient().auth.resend({ type: 'signup', email });
      if (resendError) throw resendError;
      setNotice('A new confirmation email has been requested. Please check your inbox and spam folder.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to resend the confirmation email.'); }
    finally { setResending(false); }
  }
  return <main className="obrc-container min-h-[65vh] flex items-center justify-center py-12">
    <section className="w-full max-w-[620px] rounded-[28px] border border-slate-200 bg-white p-7 text-center shadow-[0_24px_80px_rgba(15,35,55,0.10)] md:p-10">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#F7F8FA] border border-[#D7DBE0]"><svg viewBox="0 0 24 24" aria-hidden="true" className="h-8 w-8 text-[#244B73]" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 6.5 12 13l9-6.5M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/></svg></div>
      <div className="mb-6 flex justify-center"><Image src="/IMG_7220.jpeg" alt="Open BioMedical Research Circle official logo" width={260} height={126} priority className="h-[92px] w-[220px] rounded-2xl bg-white object-contain p-2 shadow-sm" /></div>
      <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#a47b3f]">OPEN BIOMEDICAL RESEARCH CIRCLE</p>
      <h1 className="mt-3 text-2xl md:text-3xl font-bold text-[#1A1A1A]">Verify your email address</h1>
      <p className="mx-auto mt-4 max-w-[480px] text-sm leading-7 text-[#555]">Your researcher registration has been received. We have sent an email confirmation link to:</p>
      {email && <p className="mt-2 break-all font-semibold text-[#1A1A1A]">{email}</p>}
      <div className="my-6 border-y border-[#E3E6E9] py-5 text-left text-sm leading-7 text-[#555]"><p className="font-semibold text-[#1A1A1A]">Next steps</p><ol className="mt-2 list-decimal space-y-1 pl-5"><li>Open your email inbox.</li><li>Find the message from OBRC and select the confirmation link.</li><li>You will be redirected back to OBRC once your email is verified.</li></ol><p className="mt-3 text-xs">If the message is missing, check your spam or junk folder.</p></div>
      {notice && <p role="status" className="mb-3 border border-green-300 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {error && <p role="alert" className="mb-3 border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="flex flex-col justify-center gap-3 sm:flex-row"><button type="button" onClick={resend} disabled={resending || !email} className="obrc-btn obrc-btn-primary disabled:opacity-50">{resending ? 'Sending…' : 'Resend confirmation email'}</button><Link href="/login" className="obrc-btn">Return to sign in</Link></div>
      <p className="mt-6 text-xs text-[#777]">For assistance, contact <a className="obrc-link" href="mailto:obrcofficial.info@gmail.com">OBRC support</a>.</p>
    </section>
  </main>;
}

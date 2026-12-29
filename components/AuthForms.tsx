'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

function AuthError({ children }: { children: React.ReactNode }) {
  return <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span aria-hidden="true">!</span><span>{children}</span></div>;
}

function AuthLayout({ children, mode }: { children: React.ReactNode; mode: 'login' | 'signup' | 'reset' }) {
  const isSignup = mode === 'signup';
  const title = mode === 'login' ? 'Welcome back' : isSignup ? 'Join the research community' : 'Reset your password';
  const subtitle = mode === 'login'
    ? 'Sign in to continue your research journey with OBRC.'
    : isSignup
      ? 'Create your researcher account and bring your work into a community built around accessible biomedical research.'
      : 'We’ll help you securely regain access to your OBRC account.';
  return (
    <main className="min-h-[calc(100vh-80px)] bg-[#f4f6f8] px-4 py-10 sm:px-6 lg:py-16">
      <div className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-[28px] bg-white shadow-[0_24px_80px_rgba(15,35,55,0.12)] lg:min-h-[690px] lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="relative hidden overflow-hidden bg-[#102b43] px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-14">
          <div className="pointer-events-none absolute -right-28 -top-24 h-96 w-96 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-12 -top-8 h-64 w-64 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-[#c89b55]/10 blur-2xl" />
          <div className="relative z-10 flex items-center gap-3">
            <div className="rounded-2xl bg-white p-2.5 shadow-lg"><Image src="/IMG_7220.jpeg" alt="Open BioMedical Research Circle official logo" width={190} height={92} priority className="h-[58px] w-[150px] object-contain" /></div>
          </div>
          <div className="relative z-10 max-w-md py-14">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d9b878]/35 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e8c98e]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d9b878]" /> Research without barriers
            </div>
            <h2 className="text-4xl font-semibold leading-[1.15] tracking-tight xl:text-[44px]">Ideas grow stronger when research is shared.</h2>
            <p className="mt-6 max-w-sm text-[15px] leading-7 text-white/65">A collaborative space for medical students, graduates and early-career researchers to contribute, learn and advance biomedical knowledge.</p>
            <div className="mt-10 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4"><div className="text-xl font-semibold text-[#e8c98e]">01</div><div className="mt-1 text-xs text-white/65">Submit research</div></div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4"><div className="text-xl font-semibold text-[#e8c98e]">02</div><div className="mt-1 text-xs text-white/65">Build connections</div></div>
            </div>
          </div>
          <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-[11px] text-white/45"><span>Open knowledge. Shared progress.</span><span>EST. OBRC</span></div>
        </aside>
        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12 xl:px-16">
          <div className="w-full max-w-[440px]">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <Image src="/IMG_7220.jpeg" alt="Open BioMedical Research Circle official logo" width={190} height={92} priority className="h-[58px] w-[150px] rounded-xl bg-white object-contain p-1.5 shadow-sm" />
            </div>
            <div className="mb-8">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#a47b3f]">Researcher portal</p>
              <h1 className="text-[30px] font-semibold tracking-tight text-[#142b40] sm:text-[34px]">{title}</h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p>
            </div>
            {children}
            <p className="mt-8 text-center text-[11px] leading-5 text-slate-400">By continuing, you agree to use the OBRC platform responsibly and in accordance with its research and publication policies.</p>
          </div>
        </section>
      </div>
    </main>
  );
}

const inputClass = "mt-2 block w-full !rounded-xl !border !border-slate-200 !bg-slate-50/70 !px-4 !py-3.5 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 hover:!border-slate-300 focus:!border-[#315d78] focus:!bg-white focus:!outline-none focus:!ring-4 focus:!ring-[#315d78]/10";
const labelClass = "block text-[13px] font-semibold text-slate-700";

function AuthField({ id, label, ...props }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <div><label htmlFor={id} className={labelClass}>{label}</label><input id={id} {...props} className={inputClass} /></div>;
}

function SubmitButton({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  return <button disabled={busy} type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#173b56] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(23,59,86,0.18)] transition hover:bg-[#214d6c] hover:shadow-[0_10px_22px_rgba(23,59,86,0.24)] disabled:cursor-not-allowed disabled:opacity-60">{busy ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />Please wait…</> : <>{children}<span aria-hidden="true">→</span></>}</button>;
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null);
    if (!email.trim() || !email.includes('@') || !password) { setError('Enter a valid email and password.'); return; }
    setBusy(true);
    try {
      const { error: authError } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
      if (authError) throw authError;
      router.replace('/account'); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to sign in.'); }
    finally { setBusy(false); }
  };
  return <AuthLayout mode="login">
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error && <AuthError>{error}</AuthError>}
      <AuthField id="login-email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
      <div><div className="flex items-center justify-between"><label htmlFor="login-password" className={labelClass}>Password</label><Link href="/forgot-password" className="text-xs font-semibold text-[#315d78] hover:text-[#a47b3f]">Forgot password?</Link></div><input id="login-password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required className={inputClass} /></div>
      <div className="pt-2"><SubmitButton busy={busy}>Sign in to your account</SubmitButton></div>
    </form>
    <div className="my-7 flex items-center gap-3"><div className="h-px flex-1 bg-slate-100" /><span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">New to OBRC?</span><div className="h-px flex-1 bg-slate-100" /></div>
    <Link href="/signup" className="flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-[#173b56] transition hover:border-[#9bb0bf] hover:bg-slate-50">Create a researcher account</Link>
  </AuthLayout>;
}

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [affiliation, setAffiliation] = useState('');
  const [password, setPassword] = useState(''); const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const passwordChecks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'One lowercase letter', ok: /[a-z]/.test(password) },
    { label: 'One number', ok: /[0-9]/.test(password) },
    { label: 'One special character', ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const strength = password.length === 0 ? 0 : passwordChecks.filter(item => item.ok).length;
  const strengthLabel = strength <= 2 ? 'Weak' : strength === 3 ? 'Fair' : strength === 4 ? 'Good' : 'Strong';
  const strengthColor = strength <= 2 ? 'bg-rose-500' : strength === 3 ? 'bg-amber-500' : strength === 4 ? 'bg-lime-600' : 'bg-emerald-600';
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null);
    if (!name.trim()) { setError('Full name is required.'); return; }
    if (!email.trim() || !email.includes('@')) { setError('Enter a valid email address.'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters long.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    if (!acceptedPolicies) { setError('Please read and accept the OBRC Terms and Conditions, Privacy Policy, Research Ethics & Integrity Policy, and Deposit Licence before creating your account.'); return; }
    setBusy(true);
    try {
      const normalizedEmail = email.trim().toLowerCase(); const origin = window.location.origin;
      const { data, error: authError } = await createClient().auth.signUp({ email: normalizedEmail, password, options: { data: { full_name: name.trim(), affiliation: affiliation.trim() }, emailRedirectTo: origin + '/auth/callback?next=/auth/confirmed' } });
      if (authError) throw authError;
      if (data.session) { router.replace('/account'); router.refresh(); }
      else { router.replace('/auth/confirm?email=' + encodeURIComponent(normalizedEmail)); }
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to complete registration.'); }
    finally { setBusy(false); }
  };
  return <AuthLayout mode="signup">
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && <AuthError>{error}</AuthError>}
      <AuthField id="signup-name" label="Full name" type="text" autoComplete="name" placeholder="Your full name" value={name} onChange={e => setName(e.target.value)} required />
      <AuthField id="signup-email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
      <AuthField id="signup-affiliation" label="Institutional affiliation (optional)" type="text" placeholder="University, hospital or research institution" value={affiliation} onChange={e => setAffiliation(e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <AuthField id="signup-password" label="Create password" type="password" autoComplete="new-password" placeholder="Create a strong password" value={password} onChange={e => setPassword(e.target.value)} required />
        <AuthField id="signup-confirm" label="Confirm password" type="password" autoComplete="new-password" placeholder="Repeat password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4" aria-live="polite">
        <div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-slate-700">Password strength</span><span className="text-xs font-bold text-slate-500">{password.length === 0 ? "Not entered" : strengthLabel}</span></div>
        <div className="mt-2 grid grid-cols-5 gap-1.5" role="img" aria-label={password.length === 0 ? "Password strength not entered" : "Password strength: " + strengthLabel}>{[1,2,3,4,5].map(level => <span key={level} className={"h-1.5 rounded-full " + (strength >= level ? strengthColor : "bg-slate-200")} />)}</div>
        <ul className="mt-3 grid gap-x-4 gap-y-2 text-[11px] text-slate-500 sm:grid-cols-2">{passwordChecks.map(item => <li key={item.label} className={"flex items-center gap-2 " + (item.ok ? "font-medium text-emerald-700" : "")}><span className={"flex h-4 w-4 items-center justify-center rounded-full text-[10px] " + (item.ok ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500")}>{item.ok ? "✓" : "·"}</span>{item.label}</li>)}</ul>
      </div>
      <p className="text-[11px] leading-5 text-slate-500">For a stronger password, meet all five requirements. Your details will be used to create and maintain your researcher profile.</p>
      <div className="rounded-2xl border border-[#dce4ea] bg-[#f8fafc] p-4">
        <label htmlFor="accept-obrc-policies" className="flex cursor-pointer items-start gap-3 text-[12px] leading-5 text-slate-700">
          <input id="accept-obrc-policies" type="checkbox" checked={acceptedPolicies} onChange={e => setAcceptedPolicies(e.target.checked)} required aria-required="true" className="mt-1 h-4 w-4 shrink-0 accent-[#173b56]" />
          <span>I have read and agree to the OBRC <Link href="/terms" target="_blank" className="font-semibold text-[#315d78] underline underline-offset-2">Terms and Conditions</Link>, <Link href="/privacy" target="_blank" className="font-semibold text-[#315d78] underline underline-offset-2">Privacy Policy</Link>, <Link href="/ethics" target="_blank" className="font-semibold text-[#315d78] underline underline-offset-2">Research Ethics &amp; Integrity Policy</Link>, and <Link href="/licence" target="_blank" className="font-semibold text-[#315d78] underline underline-offset-2">Deposit Licence</Link>. I acknowledge the <Link href="/policies" target="_blank" className="font-semibold text-[#315d78] underline underline-offset-2">complete Policies and Governance Framework</Link>, including its submission, editorial, authorship, membership, confidentiality, complaints and acceptable-use rules. I understand OBRC is an independent, unincorporated initiative and that my acceptance does not imply institutional accreditation.</span>
        </label>
      </div>
      <div className="pt-1"><SubmitButton busy={busy}>Create researcher account</SubmitButton></div>
    </form>
    <p className="mt-7 text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="font-semibold text-[#315d78] hover:text-[#a47b3f]">Sign in</Link></p>
  </AuthLayout>;
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState(''); const [error, setError] = useState<string | null>(null); const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null);
    if (!email.trim() || !email.includes('@')) { setError('Enter a valid email address.'); return; }
    setBusy(true);
    try {
      const { error: authError } = await createClient().auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + '/auth/callback?next=/reset-password' });
      if (authError) throw authError; setSent(true);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to send reset instructions.'); }
    finally { setBusy(false); }
  };
  return <AuthLayout mode="reset">
    {sent ? <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-sm text-emerald-900"><p className="font-semibold">Check your inbox</p><p className="mt-2 leading-6">If the address is registered, password reset instructions will be sent.</p><Link href="/login" className="mt-4 inline-flex font-semibold text-[#315d78]">Return to sign in →</Link></div> : <form onSubmit={handleSubmit} noValidate className="space-y-5">{error && <AuthError>{error}</AuthError>}<AuthField id="reset-email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required /><SubmitButton busy={busy}>Send reset instructions</SubmitButton><p className="text-center text-sm"><Link href="/login" className="font-semibold text-[#315d78] hover:text-[#a47b3f]">← Back to sign in</Link></p></form>}
  </AuthLayout>;
}

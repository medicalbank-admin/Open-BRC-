'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

function AuthError({ children }: { children: React.ReactNode }) {
  return <div role="alert" className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]">{children}</div>;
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

  return <div className="obrc-container py-8 max-w-[520px]">
    <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Author sign in</h1>
    <p className="text-[13px] text-[#555555] mb-5">Sign in to manage manuscript submissions and research protocol registrations.</p>
    <form onSubmit={handleSubmit} noValidate className="border border-[#D7DBE0] p-5 bg-white space-y-4">
      {error && <AuthError>{error}</AuthError>}
      <div><label htmlFor="login-email" className="block text-[13px] font-bold mb-1">Email address</label><input id="login-email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required className="obrc-input w-full" /></div>
      <div><label htmlFor="login-password" className="block text-[13px] font-bold mb-1">Password</label><input id="login-password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required className="obrc-input w-full" /></div>
      <div className="flex items-center justify-between pt-1"><button disabled={busy} type="submit" className="obrc-btn obrc-btn-primary px-5">{busy ? 'Signing in…' : 'Sign in'}</button><Link href="/forgot-password" className="obrc-link text-[13px]">Forgot password?</Link></div>
    </form>
    <p className="mt-4 text-[13px]">New author? <Link href="/signup" className="obrc-link font-semibold">Author registration</Link></p>
  </div>;
}

export function SignupForm() {
  const router = useRouter();
  const [name,setName]=useState(''); const [email,setEmail]=useState(''); const [affiliation,setAffiliation]=useState('');
  const [password,setPassword]=useState(''); const [confirmPassword,setConfirmPassword]=useState('');
  const [error,setError]=useState<string|null>(null); const [message,setMessage]=useState<string|null>(null); const [busy,setBusy]=useState(false);
  const handleSubmit=async(e:React.FormEvent)=>{e.preventDefault();setError(null);setMessage(null);
    if(!name.trim()){setError('Full name is required.');return;} if(!email.trim()||!email.includes('@')){setError('Enter a valid email address.');return;}
    if(password.length<8){setError('Password must be at least 8 characters long.');return;} if(password!==confirmPassword){setError('Passwords do not match.');return;}
    setBusy(true);try{const origin=window.location.origin;const {data,error:authError}=await createClient().auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim(),affiliation:affiliation.trim()},emailRedirectTo:origin+'/auth/callback'}});
      if(authError)throw authError;
      if(data.session){router.replace('/account');router.refresh();}else{setMessage('Registration received. Check your email and confirm your address before signing in.');}
    }catch(err){setError(err instanceof Error?err.message:'Unable to complete registration.');}finally{setBusy(false);}
  };
  return <div className="obrc-container py-8 max-w-[540px]"><h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Author registration</h1>
    <p className="text-[13px] text-[#555555] mb-5">Create an author account to submit research manuscripts and register protocols.</p>
    <form onSubmit={handleSubmit} noValidate className="border border-[#D7DBE0] p-5 bg-white space-y-4">
      {error&&<AuthError>{error}</AuthError>}{message&&<div role="status" className="border border-[#244B73] bg-[#F7F8FA] p-3 text-[13px]">{message}</div>}
      <div><label htmlFor="signup-name" className="block text-[13px] font-bold mb-1">Full name *</label><input id="signup-name" value={name} onChange={e=>setName(e.target.value)} required className="obrc-input w-full"/></div>
      <div><label htmlFor="signup-email" className="block text-[13px] font-bold mb-1">Email address *</label><input id="signup-email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required className="obrc-input w-full"/></div>
      <div><label htmlFor="signup-affiliation" className="block text-[13px] font-bold mb-1">Institutional affiliation (optional)</label><input id="signup-affiliation" value={affiliation} onChange={e=>setAffiliation(e.target.value)} className="obrc-input w-full"/></div>
      <div><label htmlFor="signup-password" className="block text-[13px] font-bold mb-1">Password (minimum 8 characters) *</label><input id="signup-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required className="obrc-input w-full"/></div>
      <div><label htmlFor="signup-confirm" className="block text-[13px] font-bold mb-1">Confirm password *</label><input id="signup-confirm" type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} required className="obrc-input w-full"/></div>
      <button disabled={busy} type="submit" className="obrc-btn obrc-btn-primary px-5">{busy?'Creating account…':'Register author account'}</button>
    </form><p className="mt-4 text-[13px]">Already registered? <Link href="/login" className="obrc-link font-semibold">Author sign in</Link></p>
  </div>;
}

export function ForgotPasswordForm() {
  const [email,setEmail]=useState('');const [error,setError]=useState<string|null>(null);const [sent,setSent]=useState(false);const [busy,setBusy]=useState(false);
  const handleSubmit=async(e:React.FormEvent)=>{e.preventDefault();setError(null);if(!email.trim()||!email.includes('@')){setError('Enter a valid email address.');return;}setBusy(true);
    try{const {error:authError}=await createClient().auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+'/auth/callback?next=/reset-password'});if(authError)throw authError;setSent(true);}
    catch(err){setError(err instanceof Error?err.message:'Unable to send reset instructions.');}finally{setBusy(false);}
  };
  return <div className="obrc-container py-8 max-w-[520px]"><h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Reset author password</h1><p className="text-[13px] text-[#555555] mb-5">Enter the email address associated with your OBRC author account.</p>
    {sent?<div className="border border-[#244B73] bg-[#F7F8FA] p-5 text-[13px] space-y-3"><p className="font-bold">If the address is registered, password reset instructions will be sent.</p><Link href="/login" className="obrc-btn">Return to sign in</Link></div>:
    <form onSubmit={handleSubmit} noValidate className="border border-[#D7DBE0] p-5 bg-white space-y-4">{error&&<AuthError>{error}</AuthError>}<div><label htmlFor="reset-email" className="block text-[13px] font-bold mb-1">Email address</label><input id="reset-email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required className="obrc-input w-full"/></div><button disabled={busy} type="submit" className="obrc-btn obrc-btn-primary">{busy?'Sending…':'Send reset instructions'}</button></form>}
  </div>;
}

'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export function StaffAccessForm() {
  const router=useRouter(); const [email,setEmail]=useState(''); const [password,setPassword]=useState('');
  const [error,setError]=useState<string|null>(null); const [busy,setBusy]=useState(false);
  const handleSubmit=async(e:React.FormEvent)=>{e.preventDefault();setError(null);if(!email.trim()||!password){setError('Enter your email and password.');return;}setBusy(true);
    try{const supabase=createClient();const {data,error:authError}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(authError)throw authError;
      const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',data.user.id).maybeSingle();
      if(profileError||!profile||!['admin','editor'].includes(profile.role)){await supabase.auth.signOut();throw new Error('This account is not authorised for staff access.');}
      router.replace('/staff/console');router.refresh();
    }catch(err){setError(err instanceof Error?err.message:'Unable to sign in.');}finally{setBusy(false);}
  };
  return <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center px-4 py-12"><div className="w-full max-w-[420px] bg-white border border-[#D7DBE0] p-6">
    <h1 className="text-[22px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-2 mb-4">OBRC Staff Access</h1>
    <form onSubmit={handleSubmit} noValidate className="space-y-4">{error&&<div role="alert" className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]">{error}</div>}
      <div><label htmlFor="staff-email" className="block text-[13px] font-bold mb-1">Email address</label><input id="staff-email" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required className="obrc-input w-full"/></div>
      <div><label htmlFor="staff-password" className="block text-[13px] font-bold mb-1">Password</label><input id="staff-password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required className="obrc-input w-full"/></div>
      <button disabled={busy} type="submit" className="obrc-btn obrc-btn-primary w-full py-2 font-bold">{busy?'Signing in…':'Sign in'}</button>
    </form>
  </div></div>;
}

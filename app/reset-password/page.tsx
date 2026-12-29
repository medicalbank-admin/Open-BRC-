'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const router=useRouter();const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');
  const [error,setError]=useState<string|null>(null);const [done,setDone]=useState(false);const [busy,setBusy]=useState(false);
  const submit=async(e:React.FormEvent)=>{e.preventDefault();setError(null);if(password.length<8){setError('Password must be at least 8 characters.');return;}if(password!==confirm){setError('Passwords do not match.');return;}setBusy(true);
    try{const {error:authError}=await createClient().auth.updateUser({password});if(authError)throw authError;setDone(true);setTimeout(()=>router.replace('/login'),1800);}
    catch(err){setError(err instanceof Error?err.message:'The reset link may be invalid or expired.');}finally{setBusy(false);}
  };
  return <main className="obrc-container py-8 max-w-[520px]"><h1 className="text-[24px] font-bold mb-4">Choose a new password</h1>
    {done?<p className="border border-[#244B73] bg-[#F7F8FA] p-4 text-[13px]">Your password has been updated. Redirecting to sign in…</p>:
    <form onSubmit={submit} className="border border-[#D7DBE0] p-5 bg-white space-y-4">{error&&<p role="alert" className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]">{error}</p>}
      <div><label htmlFor="new-password" className="block text-[13px] font-bold mb-1">New password</label><input id="new-password" type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="obrc-input w-full" required/></div>
      <div><label htmlFor="confirm-password" className="block text-[13px] font-bold mb-1">Confirm new password</label><input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} className="obrc-input w-full" required/></div>
      <button disabled={busy} className="obrc-btn obrc-btn-primary" type="submit">{busy?'Updating…':'Update password'}</button>
    </form>}</main>;
}

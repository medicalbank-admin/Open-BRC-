import Link from 'next/link';
import Image from 'next/image';

export default function EmailConfirmedPage() {
  return <main className="obrc-container min-h-[65vh] flex items-center justify-center py-12">
    <section className="w-full max-w-[600px] rounded-[28px] border border-slate-200 bg-white p-7 text-center shadow-[0_24px_80px_rgba(15,35,55,0.10)] md:p-10">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-green-200 bg-green-50 text-green-700"><svg viewBox="0 0 24 24" aria-hidden="true" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="2"><path d="m5 12 4 4L19 6"/></svg></div>
      <div className="mb-6 flex justify-center"><Image src="/IMG_7220.jpeg" alt="Open BioMedical Research Circle official logo" width={260} height={126} priority className="h-[92px] w-[220px] rounded-2xl bg-white object-contain p-2 shadow-sm" /></div>
      <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#a47b3f]">OPEN BIOMEDICAL RESEARCH CIRCLE</p>
      <h1 className="mt-3 text-2xl md:text-3xl font-bold text-[#1A1A1A]">Email successfully verified</h1>
      <p className="mx-auto mt-4 max-w-[460px] text-sm leading-7 text-[#555]">Your email address has been confirmed and your OBRC researcher account is ready. Complete your academic profile and upload your current CV before enrolling in research projects.</p>
      <Link href="/research/profile" className="obrc-btn obrc-btn-primary mt-7 inline-flex">Complete researcher profile</Link>
      <p className="mt-5 text-xs text-[#777]">Welcome to the OBRC research community.</p>
    </section>
  </main>;
}

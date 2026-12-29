import Link from 'next/link';

export default function EmailConfirmedPage() {
  return <main className="obrc-container min-h-[65vh] flex items-center justify-center py-12">
    <section className="w-full max-w-[600px] border border-[#D7DBE0] bg-white p-7 md:p-10 text-center shadow-sm">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-green-200 bg-green-50 text-green-700"><svg viewBox="0 0 24 24" aria-hidden="true" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="2"><path d="m5 12 4 4L19 6"/></svg></div>
      <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#244B73]">Open BioMedical Research Circle</p>
      <h1 className="mt-3 text-2xl md:text-3xl font-bold text-[#1A1A1A]">Email successfully verified</h1>
      <p className="mx-auto mt-4 max-w-[460px] text-sm leading-7 text-[#555]">Your email address has been confirmed and your OBRC author account is ready. You can now access your author workspace and manage your research submissions.</p>
      <Link href="/account" className="obrc-btn obrc-btn-primary mt-7 inline-flex">Continue to author workspace</Link>
      <p className="mt-5 text-xs text-[#777]">Welcome to the OBRC research community.</p>
    </section>
  </main>;
}

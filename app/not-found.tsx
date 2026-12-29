import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="obrc-container py-12 max-w-[72ch]">
      <h1 className="text-[26px] font-bold text-[#1A1A1A] mb-2">
        404 — Page not found
      </h1>
      <p className="text-[14px] text-[#555555] mb-5">
        The requested OBRC page or record path does not exist or may have been moved.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/" className="obrc-btn">
          Return to homepage
        </Link>
        <Link href="/records" className="obrc-btn">
          Search repository records
        </Link>
        <Link href="/register-protocol" className="obrc-btn">
          Register a Protocol
        </Link>
      </div>
    </div>
  );
}

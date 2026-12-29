import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-[#D7DBE0] bg-[#F7F8FA] text-[#1A1A1A] text-[12px] mt-10">
      <div className="obrc-container py-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6 pb-5 border-b border-[#D7DBE0]">
          <div>
            <h2 className="font-bold text-[12px] uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
              Repository
            </h2>
            <ul className="space-y-1">
              <li>
                <Link href="/records" className="obrc-link">
                  All records
                </Link>
              </li>
              <li>
                <Link href="/records?state=protocol" className="obrc-link">
                  Registered Protocols
                </Link>
              </li>
              <li>
                <Link href="/manuscripts" className="obrc-link">
                  Manuscripts
                </Link>
              </li>
              <li>
                <Link href="/journal-publications" className="obrc-link">
                  Journal Publications
                </Link>
              </li>
              <li>
                <Link href="/register-protocol" className="obrc-link">
                  Register a Protocol
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-[12px] uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
              Editorial
            </h2>
            <ul className="space-y-1">
              <li>
                <Link href="/about" className="obrc-link">
                  About OBRC
                </Link>
              </li>
              <li>
                <Link href="/scope" className="obrc-link">
                  Scope
                </Link>
              </li>
              <li>
                <Link href="/editorial-board" className="obrc-link">
                  Editorial Board
                </Link>
              </li>
              <li>
                <Link href="/peer-review" className="obrc-link">
                  Peer Review Process
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-[12px] uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
              Policies
            </h2>
            <ul className="space-y-1">
              <li>
                <Link href="/ethics" className="obrc-link">
                  Publication Ethics
                </Link>
              </li>
              <li>
                <Link href="/licence" className="obrc-link">
                  Deposit Licence
                </Link>
              </li>
              <li>
                <Link href="/corrections" className="obrc-link">
                  Corrections &amp; Takedowns
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-[12px] uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
              Legal
            </h2>
            <ul className="space-y-1">
              <li>
                <Link href="/privacy" className="obrc-link">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/accessibility" className="obrc-link">
                  Accessibility Statement
                </Link>
              </li>
              <li>
                <Link href="/licence" className="obrc-link">
                  Open Access Terms
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-[12px] uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
              Contact
            </h2>
            <ul className="space-y-1">
              <li>
                <Link href="/contact" className="obrc-link">
                  Editorial &amp; Support Desk
                </Link>
              </li>
              <li className="text-[#555555]">editorial@obrc-repository.org</li>
              <li className="text-[#555555]">protocols@obrc-repository.org</li>
            </ul>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[#555555]">
          <p>
            Open BioMedical Research Circle (OBRC). Unless otherwise stated on an individual
            record, repository metadata is available under CC0 1.0 and deposited items follow the
            licence assigned by their authors.
          </p>
          <p className="whitespace-nowrap">Last updated: 2026-12-29</p>
        </div>
      </div>
    </footer>
  );
}

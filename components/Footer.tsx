import Link from 'next/link';
import Image from 'next/image';

export function Footer() {
  return (
    <footer className="border-t border-[#D7DBE0] bg-[#F7F8FA] text-[#1A1A1A] text-[12px] mt-10">
      <div className="obrc-container py-7">
        <div className="pb-6 mb-6 border-b border-[#D7DBE0]">
          <Link href="/" aria-label="Open BioMedical Research Circle Home" className="inline-flex">
            <Image
              src="/IMG_7220.jpeg"
              alt="Open BioMedical Research Circle official logo"
              width={620}
              height={188}
              sizes="(max-width: 768px) 240px, 310px"
              className="w-[240px] h-[74px] md:w-[310px] md:h-[94px] object-contain object-left"
            />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 pb-5 border-b border-[#D7DBE0]">
          <div>
            <h2 className="font-bold text-[12px] uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
              Repository
            </h2>
            <ul className="space-y-1">
              <li>
                <Link href="/records" className="obrc-link">
                  All published records
                </Link>
              </li>
              <li>
                <Link href="/manuscripts" className="obrc-link">
                  Manuscripts
                </Link>
              </li>
              <li>
                <Link href="/records?state=protocol" className="obrc-link">
                  Registered Protocols
                </Link>
              </li>
              <li>
                <Link href="/journal-publications" className="obrc-link">
                  Journal Publications (external)
                </Link>
              </li>
              <li>
                <Link href="/search" className="obrc-link">
                  Search repository
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-[12px] uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
              Author Guidance
            </h2>
            <ul className="space-y-1">
              <li>
                <Link href="/submit-manuscript" className="obrc-link">
                  Submit Manuscript
                </Link>
              </li>
              <li>
                <Link href="/register-protocol" className="obrc-link">
                  Register a Protocol
                </Link>
              </li>
              <li>
                <Link href="/scope" className="obrc-link">
                  Repository Scope
                </Link>
              </li>
              <li>
                <Link href="/peer-review" className="obrc-link">
                  Deposit Review &amp; Curation
                </Link>
              </li>
              <li>
                <Link href="/about" className="obrc-link">
                  About OBRC
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-[12px] uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
              Learning
            </h2>
            <ul className="space-y-1">
              <li><Link href="/learning" className="obrc-link">Learning Circle</Link></li>
              <li><Link href="/learning/my-learning" className="obrc-link">My Learning</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-[12px] uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
              Community
            </h2>
            <ul className="space-y-1">
              <li>
                <Link href="/membership" className="obrc-link">
                  Membership
                </Link>
              </li>
              <li>
                <Link href="/ambassadors" className="obrc-link">
                  Ambassadors
                </Link>
              </li>
              <li>
                <Link href="/advisors" className="obrc-link">
                  Honorary Advisors and Presidents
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
                  Research Ethics &amp; Integrity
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
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-[12px] uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
              Contact
            </h2>
            <ul className="space-y-1">
              <li>
                <Link href="/contact" className="obrc-link">
                  Contact OBRC
                </Link>
              </li>
              <li>
                <Link href="/editorial-board" className="obrc-link">
                  Curation Advisory Board
                </Link>
              </li>
              <li><a className="obrc-link" href="mailto:obrcofficial.info@gmail.com">obrcofficial.info@gmail.com</a></li>
              
            </ul>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 text-[#555555]">
          <p className="max-w-[78ch]">
            OBRC is a repository platform for research manuscripts — it does not operate a
            journal or provide peer review. Repository metadata is available under CC0 1.0
            unless otherwise stated, and deposited records follow the licence selected by
            their authors.
          </p>
          <p className="whitespace-nowrap">Last updated: 2026-12-29</p>
        </div>
      </div>
    </footer>
  );
}

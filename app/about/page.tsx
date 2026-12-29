import type { Metadata } from 'next';
import Link from 'next/link';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'About OBRC — Open BioMedical Research Circle',
  description:
    'OBRC is a repository platform for research manuscripts. It archives and displays manuscript records; it does not operate a journal and does not provide peer review.',
};

export default function AboutPage() {
  return (
    <PolicyPageShell title="About OBRC">
      <p className="font-semibold">
        OBRC is a repository platform for research manuscripts. It archives and displays
        manuscript records; it does not operate a journal and does not provide peer review.
      </p>
      <p>
        The Open BioMedical Research Circle (OBRC) preserves transparent distinctions
        between self-registered study plans, archived repository manuscripts, and links to
        articles published in external journals.
      </p>
      <h2>Record classes</h2>
      <p>Every entry archived in OBRC belongs to exactly one of three record classes:</p>
      <ol>
        <li>
          <strong>Registered Protocol:</strong> Study protocols and standard operating
          procedures submitted directly by authenticated authors via{' '}
          <Link href="/register-protocol" className="obrc-link">
            Register a Protocol
          </Link>
          . Each receives a persistent identifier in the format <code>OBRC-P-XXXX</code>.
          Registered protocols are unreviewed study plans and are not journal publications.
        </li>
        <li>
          <strong>Manuscript:</strong> Archival manuscripts released by repository curators
          following internal repository deposit review (metadata completeness, ethics
          declarations, and file checks). OBRC does not operate a journal and does not
          provide peer review for archived manuscripts.
        </li>
        <li>
          <strong>Journal Publication (external):</strong> Archived bibliographic records
          that link to articles published in external journals. This record links to an
          article published in a journal. OBRC is a repository and is not the publisher.
        </li>
      </ol>
      <h2>Separation and transparency</h2>
      <p>
        To prevent confusion across biomedical citations, OBRC enforces strict visual and
        textual caveats on every record page, listing row, and exported citation. No
        Manuscript or Journal Publication (external) record may display a protocol label or
        badge.
      </p>
    </PolicyPageShell>
  );
}

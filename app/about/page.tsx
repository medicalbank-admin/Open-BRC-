import type { Metadata } from 'next';
import Link from 'next/link';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'About OBRC — Open BioMedical Research Circle',
  description: 'Mission, record classes, and governance of the Open BioMedical Research Circle (OBRC).',
};

export default function AboutPage() {
  return (
    <PolicyPageShell title="About OBRC">
      <p>
        The Open BioMedical Research Circle (OBRC) is an editorial research repository and
        publishing platform designed to preserve transparent distinctions between
        unreviewed study plans, archival manuscripts, and peer-reviewed journal articles.
      </p>
      <h2>Record classes</h2>
      <p>Every entry deposited in OBRC belongs to exactly one of three record classes:</p>
      <ol>
        <li>
          <strong>Registered Protocol:</strong> Study protocols and standard operating
          procedures submitted directly by authenticated researchers via{' '}
          <Link href="/register-protocol" className="obrc-link">
            Register a Protocol
          </Link>
          . Each receives a persistent identifier in the format <code>OBRC-P-XXXX</code>.
          Registered protocols have not completed peer review and are not journal
          publications.
        </li>
        <li>
          <strong>Manuscript:</strong> Archival manuscripts created and published solely by
          OBRC administrators and editors. Manuscripts have not completed formal journal
          peer review and are not journal publications.
        </li>
        <li>
          <strong>Journal Publication:</strong> Articles that have completed independent
          peer review and editorial acceptance, published with full bibliographic citation,
          peer-review timeline metadata, and DOI assignment where available.
        </li>
      </ol>
      <h2>Separation and transparency</h2>
      <p>
        To prevent confusion across biomedical citations, OBRC enforces strict visual and
        textual caveats on every record page, listing row, and exported citation. No
        Manuscript or Journal Publication record may display a protocol label or badge.
      </p>
    </PolicyPageShell>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Corrections & Takedowns — OBRC',
  description: 'Versioning, correction notices, withdrawals, and takedown procedures on OBRC.',
};

export default function CorrectionsPage() {
  return (
    <PolicyPageShell title="Corrections & Takedowns">
      <p>
        OBRC preserves the scholarly record using explicit versioning rather than silent
        overwrites. Once assigned, an OBRC identifier remains permanently linked to its
        version history.
      </p>
      <h2>Versioning and amendments</h2>
      <p>
        Material updates to Registered Protocols, Manuscripts, or archived Journal
        Publications (external) increment the record version number and record a dated
        summary note (<code>YYYY-MM-DD</code>) visible in the record&apos;s Version history
        table.
      </p>
      <h2>Withdrawals and takedown requests</h2>
      <p>
        Records withdrawn for legal, ethical, or methodological reasons retain a tombstone
        record displaying the OBRC identifier, withdrawal status badge, and reason for
        withdrawal. Submit formal takedown or correction requests via the{' '}
        <Link href="/contact" className="obrc-link">
          Contact page
        </Link>
        .
      </p>
    </PolicyPageShell>
  );
}

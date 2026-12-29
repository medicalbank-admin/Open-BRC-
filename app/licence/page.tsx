import type { Metadata } from 'next';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Deposit Licence — OBRC',
  description: 'Licensing options and repository deposit terms for OBRC records.',
};

export default function LicencePage() {
  return (
    <PolicyPageShell title="Deposit Licence">
      <p>
        Authors retain copyright to their deposited works while granting OBRC a
        non-exclusive, perpetual licence to host, index, preserve, and distribute the
        record and its version history according to the licence selected at deposit.
      </p>
      <h2>Supported licences</h2>
      <ul>
        <li>
          <strong>CC BY 4.0:</strong> Permits redistribution and adaptation with credit to
          the original authors.
        </li>
        <li>
          <strong>CC BY-NC 4.0:</strong> Permits non-commercial redistribution and
          adaptation with credit.
        </li>
        <li>
          <strong>CC BY-SA 4.0:</strong> Permits adaptation provided derivatives carry the
          same licence.
        </li>
        <li>
          <strong>CC0 1.0 Public Domain:</strong> Waives copyright restrictions to the
          extent permitted by law.
        </li>
        <li>
          <strong>All rights reserved (deposit copy):</strong> Viewable for archival and
          reading purposes without reuse rights beyond statutory exceptions.
        </li>
      </ul>
      <h2>Bibliographic metadata</h2>
      <p>
        Core bibliographic metadata (titles, author names, identifiers, dates, and record
        state labels) are released under CC0 1.0 to support indexing and citation.
      </p>
    </PolicyPageShell>
  );
}

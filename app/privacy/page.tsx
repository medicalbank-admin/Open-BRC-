import type { Metadata } from 'next';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Privacy Policy — OBRC',
  description: 'How OBRC handles account data, public author metadata, and local browser storage.',
};

export default function PrivacyPage() {
  return (
    <PolicyPageShell title="Privacy Policy">
      <p>
        OBRC collects only the minimum account and author metadata required to manage
        protocol registrations, editorial workflows, and accurate bibliographic citation.
      </p>
      <h2>Frontend demonstration build notice</h2>
      <p>
        This preview environment runs entirely in your browser using mock data and{' '}
        <code>localStorage</code>. No account credentials, uploaded file metadata, or
        editorial entries are transmitted to an external database or third-party server.
      </p>
      <h2>Public scholarly metadata</h2>
      <p>
        For published records, author names, institutional affiliations, ORCID identifiers
        (if supplied), and record abstracts form part of the public bibliographic record.
      </p>
    </PolicyPageShell>
  );
}

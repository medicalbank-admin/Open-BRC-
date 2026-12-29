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
        OBRC collects only the minimum author account and bibliographic metadata required to
        manage protocol registrations, manuscript deposit review, and accurate scholarly
        citation.
      </p>
      <h2>Frontend demonstration build notice</h2>
      <p>
        This preview environment runs entirely in your browser using mock data and{' '}
        <code>localStorage</code>. No account credentials, uploaded file metadata, or
        deposit entries are transmitted to an external database or third-party server.
      </p>
      <h2>Public scholarly metadata</h2>
      <p>
        For archived records, author names, institutional affiliations, ORCID identifiers
        (if supplied), and record abstracts form part of the public repository record.
      </p>
    </PolicyPageShell>
  );
}

import type { Metadata } from 'next';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Deposit Review & Curation — OBRC',
  description:
    'How OBRC conducts repository deposit review and editorial curation. OBRC does not operate a journal and does not provide peer review.',
};

export default function PeerReviewPage() {
  return (
    <PolicyPageShell title="Deposit Review & Curation">
      <p>
        OBRC is a repository platform for research manuscripts. It archives and displays
        manuscript records; it does not operate a journal and does not provide peer review.
        Records marked <strong>Journal Publication (external)</strong> link to articles
        published in outside journals.
      </p>
      <h2>Repository deposit review stages</h2>
      <ol>
        <li>
          <strong>Submitted:</strong> Curators verify completeness, ethics declarations,
          author affiliations, and uploaded file integrity (SHA-256 checksums).
        </li>
        <li>
          <strong>Under deposit review:</strong> Internal curation checks evaluate metadata
          quality, reporting checklist presence, and repository policy compliance. This
          check is not journal peer review.
        </li>
        <li>
          <strong>Revision requested:</strong> Curators issue itemized requests when
          missing metadata, files, or declarations must be corrected prior to archiving.
        </li>
        <li>
          <strong>Accepted for archive:</strong> Once deposit checks pass, the manuscript is
          cleared for archival release with a persistent OBRC identifier.
        </li>
        <li>
          <strong>Archived:</strong> The record becomes publicly viewable with complete
          citation metadata, version history, and clear repository caveat statements.
        </li>
      </ol>
      <h2>External journal links</h2>
      <p>
        Where an author provides verified bibliographic details for an article published in
        an external journal, OBRC may archive a linked citation record labelled{' '}
        <strong>Journal Publication (external)</strong> stating that OBRC is not the
        publisher.
      </p>
    </PolicyPageShell>
  );
}

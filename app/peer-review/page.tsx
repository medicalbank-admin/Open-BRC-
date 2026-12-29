import type { Metadata } from 'next';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Peer Review Process — OBRC',
  description: 'How OBRC manages peer review for Journal Publications and distinguishes unreviewed records.',
};

export default function PeerReviewPage() {
  return (
    <PolicyPageShell title="Peer Review Process">
      <p>
        Formal independent peer review applies exclusively to records progressing toward{' '}
        <strong>Journal Publication</strong> status. Registered Protocols and repository
        Manuscripts carry explicit caveats stating that they have not completed journal
        peer review.
      </p>
      <h2>Editorial workflow stages</h2>
      <ol>
        <li>
          <strong>Submitted:</strong> Editorial staff verify completeness, ethics
          declarations, author affiliations, and file integrity (SHA-256 checksums).
        </li>
        <li>
          <strong>Under review:</strong> At least two subject-matter reviewers independent
          of the author institutions are assigned and invited to submit written assessments.
        </li>
        <li>
          <strong>Revision requested:</strong> Handling editors synthesize reviewer
          recommendations and issue itemized revision letters.
        </li>
        <li>
          <strong>Accepted:</strong> Following verification of revisions and statistical
          checks, the editorial board records a formal acceptance decision date.
        </li>
        <li>
          <strong>Published:</strong> The version of record is released with complete
          citation metadata, version history, and peer-review dates.
        </li>
      </ol>
      <h2>Reviewer independence</h2>
      <p>
        Reviewers must disclose potential financial, institutional, or collaborative
        conflicts of interest prior to accepting an invitation.
      </p>
    </PolicyPageShell>
  );
}

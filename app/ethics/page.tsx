import type { Metadata } from 'next';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Publication Ethics — OBRC',
  description: 'Ethical standards for authors, reviewers, and editors at OBRC.',
};

export default function EthicsPage() {
  return (
    <PolicyPageShell title="Publication Ethics">
      <p>
        OBRC follows established international standards for biomedical research integrity,
        including clear reporting of ethics approvals, funding sources, authorship
        contributions, and competing interests.
      </p>
      <h2>Authorship and accountability</h2>
      <p>
        All listed authors must have made substantive intellectual contributions to study
        conception, design, data analysis, or protocol drafting and must approve the
        deposited version.
      </p>
      <h2>Human and animal research oversight</h2>
      <p>
        Protocols and studies involving human participants, identifiable health records,
        or animal subjects must state the approving Institutional Review Board or ethics
        committee reference (or exemption basis).
      </p>
      <h2>Conflicts of interest and misconduct</h2>
      <p>
        Authors and reviewers must disclose financial and non-financial conflicts. Reports
        of suspected fabrication, plagiarism, or duplicate deposit are reviewed directly by
        the Editor-in-Chief and Senior Editorial Director.
      </p>
    </PolicyPageShell>
  );
}

import type { Metadata } from 'next';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Research Ethics & Integrity — OBRC',
  description: 'Ethical standards for authors and repository curators at OBRC.',
};

export default function EthicsPage() {
  return (
    <PolicyPageShell title="Research Ethics & Integrity">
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
        Authors must disclose financial and non-financial conflicts. Reports of suspected
        fabrication, plagiarism, or duplicate deposit are evaluated directly by the
        repository curation leadership.
      </p>
    </PolicyPageShell>
  );
}

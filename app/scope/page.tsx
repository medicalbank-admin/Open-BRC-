import type { Metadata } from 'next';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Scope — OBRC',
  description: 'Subject scope and study designs archived by the Open BioMedical Research Circle repository.',
};

export default function ScopePage() {
  return (
    <PolicyPageShell title="Scope">
      <p>
        OBRC archives and displays biomedical, clinical, epidemiological, translational,
        and public health research manuscripts and study protocols across human, laboratory,
        and computational domains. OBRC is a repository platform and does not operate a
        journal.
      </p>
      <h2>In-scope study types</h2>
      <ul>
        <li>Prospective and retrospective observational cohort protocols and reports</li>
        <li>Randomized and cluster-randomized clinical trial protocols and results</li>
        <li>Systematic reviews, scoping reviews, and meta-analyses</li>
        <li>Diagnostic accuracy and biomarker validation studies</li>
        <li>Laboratory standard operating procedures and bioinformatics benchmarks</li>
        <li>Implementation science, health systems, and reporting guideline consensus studies</li>
      </ul>
      <h2>Out-of-scope submissions</h2>
      <ul>
        <li>Commercial promotional brochures or product white papers without methodology</li>
        <li>Case anecdotes lacking ethics oversight or identifiable methodology</li>
        <li>Unverified clinical treatment advice directed at individual patients</li>
      </ul>
    </PolicyPageShell>
  );
}

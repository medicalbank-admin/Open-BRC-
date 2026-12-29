import type { Metadata } from 'next';
import { EDITORIAL_BOARD } from '@/lib/types';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Curation Advisory Board — OBRC',
  description: 'Structured directory of the OBRC Curation Advisory Board, roles, institutions, and specialties.',
};

export default function EditorialBoardPage() {
  return (
    <PolicyPageShell title="Curation Advisory Board">
      <p>
        The OBRC Curation Advisory Board oversees repository metadata standards, deposit
        review procedures, reporting guideline checks, and correction notices. OBRC is a
        repository platform; it does not operate a journal and does not provide peer review.
      </p>
      <div className="overflow-x-auto mt-4">
        <table className="obrc-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Institution</th>
              <th>Specialty</th>
              <th>Country</th>
            </tr>
          </thead>
          <tbody>
            {EDITORIAL_BOARD.map((member) => (
              <tr key={member.name}>
                <td className="font-bold whitespace-nowrap">{member.name}</td>
                <td>{member.role}</td>
                <td>{member.institution}</td>
                <td>{member.specialty}</td>
                <td className="whitespace-nowrap">{member.country}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PolicyPageShell>
  );
}

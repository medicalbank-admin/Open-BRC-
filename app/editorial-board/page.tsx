import type { Metadata } from 'next';
import { EDITORIAL_BOARD } from '@/lib/types';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Editorial Board — OBRC',
  description: 'Structured directory of the OBRC Editorial Board, roles, institutions, and specialties.',
};

export default function EditorialBoardPage() {
  return (
    <PolicyPageShell title="Editorial Board">
      <p>
        The OBRC Editorial Board oversees manuscript curation, peer review assignment,
        reporting guideline compliance, and corrections across all published repository
        records.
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

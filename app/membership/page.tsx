import type { Metadata } from 'next';
import Link from 'next/link';
import { MEMBERSHIP_APPLICATIONS_OPEN, MEMBERSHIP_CATEGORIES } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Become an OBRC Member — OBRC',
  description:
    'OBRC membership supports the repository platform and its author community. It does not guarantee publication, peer review, or editorial acceptance.',
};

export default function MembershipPage() {
  return (
    <div className="obrc-container py-6 max-w-[980px] space-y-6">
      <div className="border-b border-[#D7DBE0] pb-3">
        <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] leading-tight">
          Become an OBRC Member
        </h1>
        <p className="mt-2 text-[14px] text-[#1A1A1A] max-w-[78ch]">
          OBRC membership supports the repository platform and its author community. It is a
          community participation role for researchers, trainees, institutions, and
          supporters who wish to engage with open biomedical archiving and repository
          outreach.
        </p>
        <p className="mt-1.5 text-[13px] text-[#555555] max-w-[78ch]">
          OBRC is a repository platform for research manuscripts. It archives and displays
          manuscript records; it does not operate a journal and does not provide peer
          review.
        </p>
      </div>

      <div className="border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] px-4 py-3 text-[13px] text-[#1A1A1A]">
        <strong>Important notice:</strong> Membership does not affect editorial or
        repository decisions. It does not guarantee manuscript acceptance, peer review,
        priority screening, or publication.
      </div>

      <section aria-labelledby="categories-heading" className="space-y-2.5">
        <h2 id="categories-heading" className="text-[18px] font-bold text-[#1A1A1A]">
          Membership categories
        </h2>
        <div className="overflow-x-auto">
          <table className="obrc-table text-[13px]">
            <thead>
              <tr>
                <th className="w-[170px]">Category</th>
                <th>Eligibility</th>
                <th className="w-[90px]">Fee</th>
                <th className="w-[155px]">Duration</th>
                <th>Benefits</th>
              </tr>
            </thead>
            <tbody>
              {MEMBERSHIP_CATEGORIES.map((cat) => (
                <tr key={cat.id}>
                  <td className="font-bold whitespace-nowrap">{cat.label}</td>
                  <td>{cat.eligibility}</td>
                  <td className="whitespace-nowrap">{cat.fee}</td>
                  <td className="whitespace-nowrap">{cat.duration}</td>
                  <td>{cat.benefits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="benefits-heading" className="space-y-2">
        <h2 id="benefits-heading" className="text-[18px] font-bold text-[#1A1A1A]">
          Member benefits
        </h2>
        <ul className="list-disc list-inside space-y-1 text-[14px] text-[#1A1A1A] max-w-[74ch]">
          <li>Periodic repository updates and platform release notices</li>
          <li>Author deposit guidance and reporting-checklist reference updates</li>
          <li>Invitations to OBRC community seminars and open-archiving workshops</li>
          <li>Access to the OBRC repository newsletter and annual summary notices</li>
          <li>Opportunity to participate in institutional outreach initiatives</li>
        </ul>
      </section>

      <section aria-labelledby="what-not-heading" className="space-y-2">
        <h2 id="what-not-heading" className="text-[18px] font-bold text-[#1A1A1A]">
          What membership is not
        </h2>
        <ul className="list-disc list-inside space-y-1 text-[14px] text-[#1A1A1A] max-w-[74ch]">
          <li>Not a journal subscription, editorial appointment, or peer-review panel role</li>
          <li>Not an academic credential, certification, or clinical endorsement</li>
          <li>Not a pathway to bypass repository deposit checks or submission review</li>
        </ul>
      </section>

      <div className="border-t border-[#D7DBE0] pt-4">
        {MEMBERSHIP_APPLICATIONS_OPEN ? (
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/membership/apply" className="obrc-btn obrc-btn-primary">
              Apply for Membership
            </Link>
            <Link href="/ambassadors" className="obrc-link text-[13px]">
              View OBRC Ambassador Wall &raquo;
            </Link>
          </div>
        ) : (
          <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[14px]">
            <p className="font-bold mb-1">Membership applications are not yet open</p>
            <p className="text-[13px] text-[#555555]">
              For inquiries, contact <strong>repository@obrc-repository.org</strong>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

import { SubmissionStatus } from '@/lib/types';

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  const styles: Record<SubmissionStatus, string> = {
    Draft: 'bg-[#F5F5F5] border-[#B8BEC6] text-[#444444]',
    Submitted: 'bg-[#F1F5FA] border-[#9EB5CC] text-[#244B73]',
    'Editorial Screening': 'bg-[#EEF2F7] border-[#8FA4BC] text-[#1F3A56]',
    'Under Review': 'bg-[#FFF8E6] border-[#C9A44C] text-[#5C4308]',
    'Revision Requested': 'bg-[#FDF1EA] border-[#C78F6B] text-[#6B3212]',
    Accepted: 'bg-[#EAF3EC] border-[#7AA685] text-[#1A4324]',
    Rejected: 'bg-[#FBEAEA] border-[#C28484] text-[#7A1C1C]',
    Withdrawn: 'bg-[#F2F2F2] border-[#A8A8A8] text-[#4A4A4A]',
    Published: 'bg-[#E6F1E9] border-[#5E8F6B] text-[#143B1F]',
  };

  return (
    <span
      className={`inline-block border px-1.5 py-[1px] text-[11px] font-bold uppercase tracking-[0.03em] leading-[1.35] whitespace-nowrap ${styles[status]}`}
    >
      {status}
    </span>
  );
}

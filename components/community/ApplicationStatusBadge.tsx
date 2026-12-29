import { ApplicationStatus } from '@/lib/types';

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  Draft: 'border-[#7A828C] bg-[#F7F8FA] text-[#333333]',
  Submitted: 'border-[#244B73] bg-[#EAF0F6] text-[#1D3C5C]',
  'Under Review': 'border-[#244B73] bg-[#DDE7F2] text-[#1B3A5A]',
  'Additional Information Requested': 'border-[#8A5A00] bg-[#FFF8E6] text-[#6B4600]',
  Approved: 'border-[#2B5C34] bg-[#EDF5EE] text-[#1E4629]',
  Declined: 'border-[#8B1E1E] bg-[#FBEAEA] text-[#7A1C1C]',
  Withdrawn: 'border-[#666666] bg-[#F2F2F2] text-[#444444]',
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-block border px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.04em] leading-none whitespace-nowrap ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export function RoleStatusBadge({ label, active = true }: { label: string; active?: boolean }) {
  return (
    <span
      className={`inline-block border px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.04em] leading-none whitespace-nowrap ${
        active
          ? 'border-[#2B5C34] bg-[#EDF5EE] text-[#1E4629]'
          : 'border-[#666666] bg-[#F2F2F2] text-[#444444]'
      }`}
    >
      {label}
    </span>
  );
}

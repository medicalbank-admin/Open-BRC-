import { EditorialStatus, RecordState, STATE_LABELS, STATUS_LABELS } from '@/lib/types';

export function StateBadge({ state }: { state: RecordState }) {
  const styles: Record<RecordState, string> = {
    protocol:
      'bg-[#EAF0F6] border-[#8EAAC6] text-[#1D3C5C]',
    manuscript:
      'bg-[#F1F2F4] border-[#B2BAC4] text-[#2B3138]',
    journal_publication:
      'bg-[#EAF3EC] border-[#8DB296] text-[#1E4629]',
  };

  return (
    <span
      className={`inline-block border px-1.5 py-[1px] text-[11px] font-bold uppercase tracking-[0.04em] leading-[1.35] whitespace-nowrap ${styles[state]}`}
    >
      {STATE_LABELS[state]}
    </span>
  );
}

export function StatusBadge({ status }: { status: EditorialStatus }) {
  const styles: Record<EditorialStatus, string> = {
    draft: 'bg-[#F5F5F5] border-[#B8BEC6] text-[#444444]',
    submitted: 'bg-[#F1F5FA] border-[#9EB5CC] text-[#244B73]',
    under_review: 'bg-[#FFF8E6] border-[#C9A44C] text-[#5C4308]',
    revision_requested: 'bg-[#FDF1EA] border-[#C78F6B] text-[#6B3212]',
    accepted: 'bg-[#EEF5F0] border-[#8FB39A] text-[#1F4A2C]',
    published: 'bg-[#EAF3EC] border-[#7AA685] text-[#1A4324]',
    withdrawn: 'bg-[#FBEAEA] border-[#C28484] text-[#7A1C1C]',
  };

  return (
    <span
      className={`inline-block border px-1.5 py-[1px] text-[11px] font-semibold uppercase tracking-[0.03em] leading-[1.35] whitespace-nowrap ${styles[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

import type { Metadata } from 'next';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Curation Advisory Board — OBRC',
  description: 'The OBRC Curation Advisory Board directory is being updated.',
};

export default function EditorialBoardPage() {
  return (
    <PolicyPageShell title="Curation Advisory Board">
      <section
        aria-live="polite"
        className="my-12 rounded-2xl border border-amber-200 bg-amber-50 px-6 py-16 text-center"
      >
        <p className="text-2xl font-semibold tracking-wide text-amber-900">
          Updating soon.....
        </p>
      </section>
    </PolicyPageShell>
  );
}

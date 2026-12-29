import type { Metadata } from 'next';
import Link from 'next/link';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Accessibility Statement — OBRC',
  description: 'WCAG 2.1 AA accessibility commitment and keyboard navigation details for OBRC.',
};

export default function AccessibilityPage() {
  return (
    <PolicyPageShell title="Accessibility Statement">
      <p>
        OBRC is engineered to meet Web Content Accessibility Guidelines (WCAG) 2.1 Level AA
        contrast, semantic structure, and keyboard accessibility requirements.
      </p>
      <h2>Key accessibility features</h2>
      <ul>
        <li>High-contrast text (<code>#1A1A1A</code> on <code>#FFFFFF</code>) and clear link styling</li>
        <li>Visible <code>2px solid #FFBF47</code> keyboard focus indicator with offset on every interactive control</li>
        <li>Skip-to-main-content link, semantic HTML landmarks, and one primary heading per page</li>
        <li>Explicit visible labels associated with all form inputs and filters</li>
        <li>State badges always combine descriptive uppercase text with borders—never color alone</li>
        <li>Escape-key closing and focus management inside modals and dropdown menus</li>
      </ul>
      <p>
        To report an accessibility barrier, please contact the editorial office via{' '}
        <Link href="/contact" className="obrc-link">
          Contact OBRC
        </Link>
        .
      </p>
    </PolicyPageShell>
  );
}

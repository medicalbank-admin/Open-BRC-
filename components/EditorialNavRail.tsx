'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_GROUPS = [
  {
    heading: 'Repository & Curation',
    items: [
      { href: '/about', label: 'About OBRC' },
      { href: '/scope', label: 'Scope' },
      { href: '/editorial-board', label: 'Curation Advisory Board' },
      { href: '/peer-review', label: 'Deposit Review & Curation' },
    ],
  },
  {
    heading: 'Policies & Legal',
    items: [
      { href: '/ethics', label: 'Research Ethics & Integrity' },
      { href: '/licence', label: 'Deposit Licence' },
      { href: '/corrections', label: 'Corrections & Takedowns' },
      { href: '/privacy', label: 'Privacy Policy' },
      { href: '/accessibility', label: 'Accessibility Statement' },
    ],
  },
  {
    heading: 'Contact',
    items: [{ href: '/contact', label: 'Contact OBRC' }],
  },
];

export function EditorialNavRail() {
  const pathname = usePathname();
  return (
    <aside className="obrc-rail-wrap" aria-label="Editorial and policy navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.heading} className="mb-5 last:mb-0">
          <h2 className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-2">
            {group.heading}
          </h2>
          <ul className="space-y-1 text-[13px]">
            {group.items.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`block py-0.5 ${
                      active
                        ? 'font-bold text-[#1A1A1A] underline underline-offset-2'
                        : 'obrc-link'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </aside>
  );
}

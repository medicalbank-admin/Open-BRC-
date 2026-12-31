import Link from 'next/link';

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\\.|Prof\\.|Mr\\.|Ms\\.|Mrs\\.)\\s+/i, '')
    .trim()
    .split(/\\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'OB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface PersonCardProps {
  href: string;
  name: string;
  roleTitle: string;
  institution: string;
  location: string;
  secondaryLine?: string;
  photoUrl?: string;
  photoAlt?: string;
  inactive?: boolean;
  isSample?: boolean;
}

export function PersonCard({
  href,
  name,
  roleTitle,
  institution,
  location,
  secondaryLine,
  photoUrl,
  photoAlt,
  inactive,
  isSample,
}: PersonCardProps) {
  return (
    <Link
      href={href}
      className="obrc-person-card group flex h-full flex-col items-center rounded-2xl border border-[#e3e7e2] bg-white px-3 py-4 text-center text-[#20312d] no-underline transition-all duration-200 hover:-translate-y-1 hover:border-[#b08b4b] hover:shadow-[0_10px_22px_rgba(23,63,53,0.08)] focus:outline-2 focus:outline-offset-2 focus:outline-[#b08b4b]"
    >
      <div className="obrc-person-portrait mb-3 flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-[#f2f3ed] bg-[#edf0e9]">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={photoAlt || `Portrait of ${name}`}
            className="obrc-person-portrait-image h-full w-full rounded-full object-cover"
          />
        ) : (
          <span
            className="text-[24px] font-semibold tracking-[0.04em] text-[#173f35]"
            aria-hidden="true"
          >
            {getInitials(name)}
          </span>
        )}
      </div>

      <div className="flex w-full flex-1 flex-col items-center">
        <div className="text-[15px] font-semibold leading-snug text-[#173f35] group-hover:underline">
          {name}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-[#9a773e]">
          <span>{roleTitle}</span>
          {inactive && (
            <span className="rounded-full border border-[#d5d8d2] bg-[#f4f5f1] px-2 py-1 text-[9px] tracking-[0.08em] text-[#555f59]">
              Inactive
            </span>
          )}
          {isSample && (
            <span className="rounded-full border border-[#e7d7b7] bg-[#fbf7ee] px-2 py-1 text-[9px] tracking-[0.08em] text-[#765a2d]">
              Sample
            </span>
          )}
        </div>
        <div className="mt-2 text-[11px] font-medium leading-snug text-[#34443e]">
          {institution}
        </div>
        <div className="mt-1 text-[11px] text-[#66736e]">{location}</div>
        {secondaryLine && (
          <div className="mt-2 border-t border-[#edf0eb] pt-2 text-[10px] leading-relaxed text-[#66736e]">
            {secondaryLine}
          </div>
        )}
      </div>
    </Link>
  );
}

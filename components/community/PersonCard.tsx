import Link from 'next/link';

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s+/i, '')
    .trim()
    .split(/\s+/)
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
      className="obrc-person-card group block bg-white border border-[#e3e7e2] hover:border-[#b08b4b] hover:shadow-[0_12px_28px_rgba(23,63,53,0.08)] focus:outline-2 focus:outline-[#b08b4b] no-underline text-[#20312d] transition-all duration-200"
    >
      <div className="flex items-stretch gap-4 min-h-[154px]">
        <div className="w-[116px] min-h-[154px] bg-[#f1f2ec] flex items-center justify-center shrink-0 overflow-hidden">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt={photoAlt || `Portrait of ${name}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <span
              className="text-[26px] font-semibold tracking-[0.04em] text-[#173f35]"
              aria-hidden="true"
            >
              {getInitials(name)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 py-2 pr-3 space-y-2">
          <div className="text-[18px] font-semibold text-[#173f35] group-hover:underline leading-snug">
            {name}
          </div>
          <div className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#9a773e]">
            {roleTitle}
            {inactive && (
              <span className="ml-2 border border-[#666666] bg-[#F2F2F2] px-1 py-0.5 text-[10px] text-[#444444]">
                Inactive
              </span>
            )}
            {isSample && (
              <span className="ml-2 border border-[#8A5A00] bg-[#FFF8E6] px-1 py-0.5 text-[10px] text-[#6B4600]">
                Sample
              </span>
            )}
          </div>
          <div className="text-[13px] font-medium text-[#34443e] leading-snug">{institution}</div>
          <div className="text-[12px] text-[#66736e]">{location}</div>
          {secondaryLine && (
            <div className="text-[12px] text-[#555555] truncate pt-0.5">
              {secondaryLine}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

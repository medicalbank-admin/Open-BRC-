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
      className="group block border border-[#D7DBE0] bg-white p-3.5 hover:border-[#244B73] hover:bg-[#F7F8FA] focus:outline-2 focus:outline-[#FFBF47] no-underline text-[#1A1A1A]"
    >
      <div className="flex items-start gap-3.5">
        <div className="w-[84px] h-[96px] border border-[#D7DBE0] bg-[#ECEFF3] flex items-center justify-center shrink-0 overflow-hidden">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt={photoAlt || `Portrait of ${name}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <span
              className="text-[20px] font-bold tracking-[0.04em] text-[#444444]"
              aria-hidden="true"
            >
              {getInitials(name)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="text-[15px] font-bold text-[#1A5FB4] group-hover:underline leading-snug">
            {name}
          </div>
          <div className="text-[12px] font-semibold uppercase tracking-[0.03em] text-[#1A1A1A]">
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
          <div className="text-[13px] text-[#1A1A1A] leading-snug">{institution}</div>
          <div className="text-[12px] text-[#555555]">{location}</div>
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

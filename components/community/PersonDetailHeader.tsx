import Link from 'next/link';
import { RoleStatusBadge } from './ApplicationStatusBadge';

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

interface PersonDetailHeaderProps {
  backHref: string;
  backLabel: string;
  name: string;
  roleTitle: string;
  statusLabel?: string;
  statusActive?: boolean;
  institution: string;
  location: string;
  photoUrl?: string;
  photoAlt?: string;
  isSample?: boolean;
}

export function PersonDetailHeader({
  backHref,
  backLabel,
  name,
  roleTitle,
  statusLabel,
  statusActive = true,
  institution,
  location,
  photoUrl,
  photoAlt,
  isSample,
}: PersonDetailHeaderProps) {
  return (
    <div className="border-b border-[#D7DBE0] pb-5 mb-5">
      <div className="mb-3">
        <Link href={backHref} className="obrc-link text-[13px]">
          &larr; {backLabel}
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start gap-5">
        <div className="w-full max-w-[240px] sm:max-w-[260px] md:max-w-[320px] aspect-[4/4] border border-[#D7DBE0] bg-[#ECEFF3] flex items-center justify-center shrink-0 overflow-hidden">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt={photoAlt || `Portrait of ${name}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <span
              className="text-[48px] font-bold tracking-[0.06em] text-[#444444]"
              aria-hidden="true"
            >
              {getInitials(name)}
            </span>
          )}
        </div>

        <div className="space-y-2 max-w-[72ch]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#555555]">
              {roleTitle}
            </span>
            {statusLabel && <RoleStatusBadge label={statusLabel} active={statusActive} />}
            {isSample && (
              <span className="border border-[#8A5A00] bg-[#FFF8E6] px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#6B4600]">
                Sample
              </span>
            )}
          </div>
          <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] leading-tight">
            {name}
          </h1>
          <p className="text-[14px] text-[#1A1A1A]">{institution}</p>
          <p className="text-[13px] text-[#555555]">{location}</p>
        </div>
      </div>
    </div>
  );
}

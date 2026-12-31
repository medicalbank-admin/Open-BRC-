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
  institution?: string;
  location: string;
  secondaryLine?: string;
  photoUrl?: string;
  photoAlt?: string;
  inactive?: boolean;
  isSample?: boolean;
}

export function PersonCard({ href, name, roleTitle, location, photoUrl, photoAlt, inactive }: PersonCardProps) {
  return (
    <article className="obrc-person-card flex h-full flex-col items-center border border-[#D7DBE0] bg-white px-3 py-4 text-center">
      <div className="mb-3 flex h-[64px] w-[64px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#D7DBE0] bg-[#F7F8FA]">
        {photoUrl ? <img src={photoUrl} alt={photoAlt || name} className="h-full w-full rounded-full object-cover" /> : <span className="text-[18px] font-semibold text-[#244B73]">{getInitials(name)}</span>}
      </div>
      <h3 className="w-full break-words text-[14px] font-bold leading-snug text-[#1A1A1A]">{name}</h3>
      <p className="mt-1 min-h-[2.25rem] w-full text-[12px] leading-snug text-[#555555]">{roleTitle}</p>
      <p className="mt-1 w-full text-[12px] text-[#555555]">{location || '—'}</p>
      {inactive && <p className="mt-1 text-[11px] text-[#7A1C1C]">Inactive</p>}
      <Link href={href} className="mt-3 inline-flex min-h-[32px] items-center justify-center border border-[#244B73] px-3 py-1 text-[12px] font-semibold text-[#1A5FB4] hover:bg-[#F7F8FA]">View Profile</Link>
    </article>
  );
}

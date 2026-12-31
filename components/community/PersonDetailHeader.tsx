import Link from 'next/link';
import { RoleStatusBadge } from './ApplicationStatusBadge';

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
    <header className="obrc-person-detail-header">
      <Link href={backHref} className="obrc-person-detail-back">
        <span aria-hidden="true">←</span> {backLabel}
      </Link>

      <div className="obrc-person-detail-identity">
        <div className="obrc-person-detail-portrait">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt={photoAlt || `Portrait of ${name}`} />
          ) : (
            <span aria-hidden="true">{getInitials(name)}</span>
          )}
        </div>

        <div className="obrc-person-detail-heading">
          <div className="obrc-person-detail-labels">
            <span className="obrc-person-detail-role">{roleTitle}</span>
            {statusLabel && <RoleStatusBadge label={statusLabel} active={statusActive} />}
            {isSample && <span className="obrc-person-detail-sample">Sample profile</span>}
          </div>
          <h1>{name}</h1>
          <p className="obrc-person-detail-institution">{institution}</p>
          <p className="obrc-person-detail-location">{location}</p>
        </div>
      </div>
    </header>
  );
}

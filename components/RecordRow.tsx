import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { ObrcRecord, STATE_CAVEATS } from '@/lib/types';
import {
  getAbstractPlainText,
  getShortAuthorList,
  getSummaryCitationLine,
} from '@/lib/citations';
import { StateBadge } from './StateBadge';

interface RecordRowProps {
  record: ObrcRecord;
  index?: number;
  format?: 'summary' | 'abstract';
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (obrcId: string) => void;
}

export function RecordRow({
  record,
  index,
  format = 'summary',
  selectable = false,
  selected = false,
  onToggleSelect,
}: RecordRowProps) {
  const abstractPreview = getAbstractPlainText(record);

  return (
    <article className="py-3.5 border-b border-[#D7DBE0] flex items-start gap-2.5">
      {selectable && (
        <div className="pt-[3px] flex items-center gap-1.5 shrink-0">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggleSelect?.(record.obrcId)}
            aria-label={`Select record ${record.obrcId}: ${record.title}`}
            className="w-4 h-4 accent-[#244B73] cursor-pointer"
          />
          {typeof index === 'number' && (
            <span className="text-[12px] text-[#555555] w-5 text-right tabular-nums">
              {index}.
            </span>
          )}
        </div>
      )}

      {!selectable && typeof index === 'number' && (
        <span className="text-[12px] text-[#555555] w-6 shrink-0 pt-[3px] tabular-nums">
          {index}.
        </span>
      )}

      <div className="min-w-0 flex-1">
        <h3 className="text-[16px] font-bold leading-[1.35] mb-1">
          <Link href={`/records/${encodeURIComponent(record.obrcId)}`} className="obrc-link">
            {record.title}
          </Link>
        </h3>

        <p className="text-[13px] text-[#1A1A1A] leading-[1.35] mb-0.5">
          {getShortAuthorList(record)}
        </p>

        <p className="text-[13px] italic text-[#555555] leading-[1.35] mb-1.5">
          {getSummaryCitationLine(record)}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#555555]">
          <StateBadge state={record.state} />
          <span className="tabular-nums">
            OBRC ID:{' '}
            <strong className="font-semibold text-[#1A1A1A]">{record.obrcId}</strong>
          </span>
          {record.doi ? (
            <span>
              doi:{' '}
              <a
                href={`https://doi.org/${record.doi}`}
                target="_blank"
                rel="noopener noreferrer"
                className="obrc-link inline-flex items-center gap-0.5"
              >
                {record.doi}
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </span>
          ) : (
            <span>DOI: Not assigned</span>
          )}
          {record.files.length > 0 && (
            <span>
              {record.files.length} {record.files.length === 1 ? 'file' : 'files'}
            </span>
          )}
        </div>

        {format === 'abstract' && (
          <div className="mt-2.5 pl-3 border-l-2 border-[#D7DBE0] text-[13px] text-[#1A1A1A] leading-[1.45]">
            <p className="text-[12px] text-[#555555] italic mb-1.5">
              {STATE_CAVEATS[record.state]}
            </p>
            {record.structuredAbstract.length > 0 ? (
              <div className="space-y-1">
                {record.structuredAbstract.map((sec, i) => (
                  <p key={i}>
                    <strong className="font-bold">{sec.label}:</strong> {sec.text}
                  </p>
                ))}
              </div>
            ) : (
              <p>{abstractPreview}</p>
            )}
            {record.keywords.length > 0 && (
              <p className="mt-1.5 text-[12px] text-[#555555]">
                <strong className="text-[#1A1A1A]">Keywords:</strong>{' '}
                {record.keywords.join('; ')}
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

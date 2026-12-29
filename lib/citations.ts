import { ObrcRecord, STATE_LABELS } from './types';

function formatAuthorInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  const last = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((p) => p.replace(/[^A-Za-z]/g, '')[0] || '')
    .filter(Boolean)
    .join('');
  return `${last} ${initials}`;
}

export function getShortAuthorList(record: ObrcRecord): string {
  if (!record.authors || record.authors.length === 0) {
    return 'Authors not listed in source record.';
  }
  const names = record.authors.map((a) => a.name);
  if (names.length <= 6) {
    return names.join(', ');
  }
  return `${names.slice(0, 6).join(', ')}, et al.`;
}

export function getCitationSourceLine(record: ObrcRecord): string {
  if (record.state === 'protocol') {
    return `OBRC Protocol Registry. ${record.year}. OBRC ID: ${record.obrcId}.`;
  }
  if (record.state === 'manuscript') {
    const datePart = record.publishedAt || record.depositedAt;
    const base = `OBRC Repository Manuscript. ${datePart}. OBRC ID: ${record.obrcId}.`;
    return record.doi ? `${base} doi: ${record.doi}.` : base;
  }
  // journal_publication
  const journal = record.journalName || 'OBRC Journal of BioMedical Research';
  const cit = record.journalCitation
    ? ` ${record.journalCitation}`
    : ` ${record.year}${record.volume ? `;${record.volume}` : ''}${
        record.issue ? `(${record.issue})` : ''
      }${record.pages ? `:${record.pages}` : ''}.`;
  return record.doi ? `${journal}.${cit} doi: ${record.doi}.` : `${journal}.${cit}`;
}

export function getSummaryCitationLine(record: ObrcRecord): string {
  const dateStr = record.publishedAt || record.depositedAt;
  if (record.state === 'protocol') {
    return `OBRC Protocol Registry. Deposited ${dateStr}. Version ${record.version}.`;
  }
  if (record.state === 'manuscript') {
    return `OBRC Repository Manuscript. ${dateStr}. Version ${record.version}.`;
  }
  const journal = record.journalName || 'OBRC Journal of BioMedical Research';
  const volIssue = [
    record.year,
    record.volume ? `;${record.volume}` : '',
    record.issue ? `(${record.issue})` : '',
    record.pages ? `:${record.pages}` : '',
  ].join('');
  return `${journal}. ${volIssue || dateStr}.`;
}

export function generatePlainCitation(record: ObrcRecord): string {
  const authors =
    record.authors.length > 0
      ? record.authors.map((a) => formatAuthorInitials(a.name)).join(', ')
      : 'Authors not listed in source record';
  const source = getCitationSourceLine(record);
  return `${authors}. ${record.title}. ${source} [${STATE_LABELS[record.state]}].`;
}

export function generateApaCitation(record: ObrcRecord): string {
  const authors =
    record.authors.length > 0
      ? record.authors
          .map((a) => {
            const parts = a.name.trim().split(/\s+/);
            if (parts.length === 1) return parts[0];
            const last = parts[parts.length - 1];
            const initials = parts
              .slice(0, -1)
              .map((p) => `${p[0]}.`)
              .join(' ');
            return `${last}, ${initials}`;
          })
          .join(', ')
      : 'Unknown Author';
  const doiUrl = record.doi ? ` https://doi.org/${record.doi}` : '';
  if (record.state === 'journal_publication') {
    const journal = record.journalName || 'OBRC Journal of BioMedical Research';
    const vol = record.volume ? `, ${record.volume}` : '';
    const issue = record.issue ? `(${record.issue})` : '';
    const pages = record.pages ? `, ${record.pages}` : '';
    return `${authors} (${record.year}). ${record.title}. ${journal}${vol}${issue}${pages}.${doiUrl}`;
  }
  const registry =
    record.state === 'protocol'
      ? `OBRC Protocol Registry (${record.obrcId})`
      : `OBRC Repository (${record.obrcId})`;
  return `${authors} (${record.year}). ${record.title}. ${registry}.${doiUrl}`;
}

export function generateBibTeX(record: ObrcRecord): string {
  const key = record.obrcId.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
  const entryType = record.state === 'journal_publication' ? 'article' : 'misc';
  const authorStr = record.authors.map((a) => a.name).join(' and ');
  const lines = [
    `@${entryType}{${key},`,
    `  title = {${record.title}},`,
    `  author = {${authorStr || 'Authors not listed'}},`,
    `  year = {${record.year}},`,
  ];
  if (record.state === 'journal_publication') {
    lines.push(`  journal = {${record.journalName || 'OBRC Journal of BioMedical Research'}},`);
    if (record.volume) lines.push(`  volume = {${record.volume}},`);
    if (record.issue) lines.push(`  number = {${record.issue}},`);
    if (record.pages) lines.push(`  pages = {${record.pages}},`);
  } else {
    lines.push(
      `  howpublished = {${
        record.state === 'protocol' ? 'OBRC Protocol Registry' : 'OBRC Repository'
      }},`
    );
    lines.push(`  note = {OBRC ID: ${record.obrcId}; ${STATE_LABELS[record.state]}},`);
  }
  if (record.doi) lines.push(`  doi = {${record.doi}},`);
  lines.push(`}`);
  return lines.join('\n');
}

export function generateRIS(record: ObrcRecord): string {
  const type = record.state === 'journal_publication' ? 'JOUR' : 'RPRT';
  const lines = [`TY  - ${type}`, `TI  - ${record.title}`];
  for (const author of record.authors) {
    lines.push(`AU  - ${author.name}`);
  }
  lines.push(`PY  - ${record.year}`);
  if (record.publishedAt || record.depositedAt) {
    lines.push(`DA  - ${(record.publishedAt || record.depositedAt).replace(/-/g, '/')}`);
  }
  if (record.state === 'journal_publication') {
    lines.push(`JO  - ${record.journalName || 'OBRC Journal of BioMedical Research'}`);
    if (record.volume) lines.push(`VL  - ${record.volume}`);
    if (record.issue) lines.push(`IS  - ${record.issue}`);
    if (record.pages) {
      const [sp, ep] = record.pages.split('-');
      if (sp) lines.push(`SP  - ${sp}`);
      if (ep) lines.push(`EP  - ${ep}`);
    }
  } else {
    lines.push(
      `PB  - ${
        record.state === 'protocol' ? 'OBRC Protocol Registry' : 'OBRC Repository'
      }`
    );
  }
  lines.push(`AN  - ${record.obrcId}`);
  if (record.doi) lines.push(`DO  - ${record.doi}`);
  for (const kw of record.keywords) {
    lines.push(`KW  - ${kw}`);
  }
  lines.push(`ER  - `);
  return lines.join('\n');
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getAbstractPlainText(record: ObrcRecord): string {
  if (record.structuredAbstract && record.structuredAbstract.length > 0) {
    return record.structuredAbstract.map((s) => `${s.label}: ${s.text}`).join(' ');
  }
  if (record.plainAbstract && record.plainAbstract.length > 0) {
    return record.plainAbstract.join(' ');
  }
  return '';
}

export function generateSchemaOrgJsonLd(record: ObrcRecord, url: string) {
  const isJournal = record.state === 'journal_publication';
  return {
    '@context': 'https://schema.org',
    '@type': isJournal ? 'ScholarlyArticle' : 'CreativeWork',
    identifier: [
      { '@type': 'PropertyValue', propertyID: 'OBRC ID', value: record.obrcId },
      ...(record.doi
        ? [{ '@type': 'PropertyValue', propertyID: 'DOI', value: record.doi }]
        : []),
    ],
    name: record.title,
    headline: record.title,
    description: getAbstractPlainText(record).slice(0, 500),
    datePublished: record.publishedAt || record.depositedAt,
    dateModified: record.updatedAt,
    license: record.licence,
    keywords: record.keywords.join(', '),
    author: record.authors.map((a) => ({
      '@type': 'Person',
      name: a.name,
      ...(a.orcid ? { sameAs: `https://orcid.org/${a.orcid}` } : {}),
    })),
    publisher: {
      '@type': 'Organization',
      name: isJournal
        ? record.journalName || 'OBRC Journal of BioMedical Research'
        : 'Open BioMedical Research Circle (OBRC)',
    },
    ...(isJournal && record.journalName
      ? {
          isPartOf: {
            '@type': 'Periodical',
            name: record.journalName,
          },
        }
      : {}),
    url,
  };
}

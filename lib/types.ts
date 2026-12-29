export type UserRole = 'guest' | 'user' | 'editor' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Exclude<UserRole, 'guest'>;
  affiliation?: string;
  orcid?: string;
  createdAt: string;
}

export type RecordState = 'protocol' | 'manuscript' | 'journal_publication';

export type EditorialStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'revision_requested'
  | 'accepted'
  | 'published'
  | 'withdrawn';

export interface Author {
  name: string;
  affiliationIndices: number[];
  orcid?: string;
  isCorresponding?: boolean;
  email?: string;
}

export interface AbstractSection {
  label: string;
  text: string;
}

export interface RecordFile {
  id: string;
  filename: string;
  sizeBytes: number;
  mimeType: string;
  label: string;
  checksumSha256: string;
  uploadedAt: string;
  version: number;
}

export interface ReviewerAssignment {
  id: string;
  name: string;
  email: string;
  affiliation?: string;
  assignedAt: string;
  completedAt?: string;
  recommendation?: 'accept' | 'minor_revision' | 'major_revision' | 'reject' | 'pending';
  summaryNote?: string;
}

export interface VersionEntry {
  version: number;
  date: string; // YYYY-MM-DD
  summary: string;
  updatedBy: string;
}

export interface Declarations {
  funding?: string;
  conflictsOfInterest?: string;
  ethicsApproval?: string;
  dataAvailability?: string;
}

export interface ObrcRecord {
  id: string;
  obrcId: string; // e.g., OBRC-P-0001, OBRC-M-0001, OBRC-J-0001
  state: RecordState;
  title: string;
  structuredAbstract: AbstractSection[];
  plainAbstract?: string[];
  keywords: string[];
  doi?: string;
  sourceUrl?: string;
  journalName?: string;
  journalCitation?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  year: number;
  version: number;
  licence: string;
  authors: Author[];
  affiliations: string[];
  files: RecordFile[];
  status: EditorialStatus;
  reviewers: ReviewerAssignment[];
  decisionNotes?: string;
  peerReviewStartDate?: string; // YYYY-MM-DD
  peerReviewEndDate?: string; // YYYY-MM-DD
  acceptedAt?: string; // YYYY-MM-DD
  depositedAt: string; // YYYY-MM-DD
  publishedAt?: string; // YYYY-MM-DD
  updatedAt: string; // YYYY-MM-DD
  versionHistory: VersionEntry[];
  declarations?: Declarations;
  hasPeerReviewReport?: boolean;
  submittedByUserId?: string;
  withdrawnReason?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO or YYYY-MM-DD HH:MM
  actorName: string;
  actorRole: Exclude<UserRole, 'guest'>;
  action: string;
  targetObrcId?: string;
  details: string;
}

export interface SearchParams {
  q?: string;
  states?: RecordState[];
  dateRange?: 'all' | '12m' | '5y' | 'custom';
  dateFrom?: string;
  dateTo?: string;
  hasDoi?: boolean;
  hasFiles?: boolean;
  hasPeerReview?: boolean;
  sort?: 'relevance' | 'recent' | 'first_author';
  page?: number;
  pageSize?: number;
  includeUnpublished?: boolean;
}

export interface SearchResult {
  items: ObrcRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  countsByState: Record<RecordState, number>;
}

export const STATE_LABELS: Record<RecordState, string> = {
  protocol: 'Registered Protocol',
  manuscript: 'Manuscript',
  journal_publication: 'Journal Publication',
};

export const STATE_CAVEATS: Record<RecordState, string> = {
  protocol:
    'This is a registered protocol. It has not completed peer review and is not a journal publication.',
  manuscript:
    'This manuscript was published by OBRC as a repository record. It has not completed peer review and is not a journal publication.',
  journal_publication:
    'This article has completed journal peer review and editorial acceptance.',
};

export const STATUS_LABELS: Record<EditorialStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under review',
  revision_requested: 'Revision requested',
  accepted: 'Accepted',
  published: 'Published',
  withdrawn: 'Withdrawn',
};

export const LICENCE_OPTIONS = [
  'CC BY 4.0',
  'CC BY-NC 4.0',
  'CC BY-SA 4.0',
  'CC0 1.0 Public Domain',
  'All rights reserved (deposit copy)',
];

export const EDITORIAL_BOARD = [
  {
    name: 'Prof. Hannah Lindholm, MD, PhD',
    role: 'Editor-in-Chief',
    institution: 'Department of Clinical Epidemiology, Uppsala University',
    specialty: 'Clinical Trial Methodology, Meta-Research',
    country: 'Sweden',
  },
  {
    name: 'Dr. Kenji Takahashi, PhD',
    role: 'Deputy Editor',
    institution: 'Center for Genomic Medicine, Kyoto University',
    specialty: 'Computational Genomics, Bioinformatics',
    country: 'Japan',
  },
  {
    name: 'Dr. Amara Okafor, MBBS, MPH',
    role: 'Senior Editorial Director',
    institution: 'College of Medicine, University of Ibadan',
    specialty: 'Infectious Disease Epidemiology, Global Health',
    country: 'Nigeria',
  },
  {
    name: 'Prof. David M. Rosenblatt, MD',
    role: 'Associate Editor (Protocols)',
    institution: 'Faculty of Medicine, McGill University',
    specialty: 'Systematic Reviews, Translational Endocrinology',
    country: 'Canada',
  },
  {
    name: 'Dr. Sofia Benitez-Morales, PhD',
    role: 'Associate Editor (Diagnostics)',
    institution: 'Instituto Nacional de Ciencias Médicas, Mexico City',
    specialty: 'Biomarker Validation, Molecular Pathology',
    country: 'Mexico',
  },
  {
    name: 'Dr. Priya Narayanan, PhD',
    role: 'Statistical & Reporting Integrity Editor',
    institution: 'School of Public Health, University of Melbourne',
    specialty: 'Biostatistics, Reproducible Research',
    country: 'Australia',
  },
];

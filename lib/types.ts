export type UserRole = 'guest' | 'author' | 'editor' | 'admin';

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
  entityType?: string;
  entityId?: string;
  note?: string;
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
  journal_publication: 'Journal Publication (external)',
};

export const STATE_CAVEATS: Record<RecordState, string> = {
  protocol:
    'This is a registered protocol (OBRC-P). It is not a journal publication and is not peer reviewed.',
  manuscript:
    'This manuscript is archived by OBRC as a repository record. OBRC does not operate a journal and does not provide peer review.',
  journal_publication:
    'This record links to an article published in a journal. OBRC is a repository and is not the publisher.',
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
    role: 'Lead Repository Curator',
    institution: 'Department of Clinical Epidemiology, Uppsala University',
    specialty: 'Clinical Trial Methodology, Meta-Research',
    country: 'Sweden',
  },
  {
    name: 'Dr. Kenji Takahashi, PhD',
    role: 'Deputy Curator',
    institution: 'Center for Genomic Medicine, Kyoto University',
    specialty: 'Computational Genomics, Bioinformatics',
    country: 'Japan',
  },
  {
    name: 'Dr. Amara Okafor, MBBS, MPH',
    role: 'Senior Curation Director',
    institution: 'College of Medicine, University of Ibadan',
    specialty: 'Infectious Disease Epidemiology, Global Health',
    country: 'Nigeria',
  },
  {
    name: 'Prof. David M. Rosenblatt, MD',
    role: 'Associate Curator (Protocol Registry)',
    institution: 'Faculty of Medicine, McGill University',
    specialty: 'Systematic Reviews, Translational Endocrinology',
    country: 'Canada',
  },
  {
    name: 'Dr. Sofia Benitez-Morales, PhD',
    role: 'Associate Curator (Diagnostics)',
    institution: 'Instituto Nacional de Ciencias Médicas, Mexico City',
    specialty: 'Biomarker Validation, Molecular Pathology',
    country: 'Mexico',
  },
  {
    name: 'Dr. Priya Narayanan, PhD',
    role: 'Metadata & Reporting Integrity Curator',
    institution: 'School of Public Health, University of Melbourne',
    specialty: 'Biostatistics, Reproducible Research',
    country: 'Australia',
  },
];

// ===================== MANUSCRIPT SUBMISSION SYSTEM =====================

export type ArticleType =
  | 'Original Research'
  | 'Review'
  | 'Short Communication'
  | 'Case Report'
  | 'Letter'
  | 'Editorial'
  | 'Commentary'
  | 'Methods Article';

export const ARTICLE_TYPES: ArticleType[] = [
  'Original Research',
  'Review',
  'Short Communication',
  'Case Report',
  'Letter',
  'Editorial',
  'Commentary',
  'Methods Article',
];

export const SUBMISSION_SECTIONS = [
  'Clinical Medicine & Diagnostics',
  'Epidemiology & Public Health',
  'Genomics & Bioinformatics',
  'Infectious Diseases & Microbiology',
  'Pharmacology & Therapeutics',
  'Surgery, Critical Care & Emergency Medicine',
  'Biostatistics & Research Methodology',
  'Translational & Laboratory Science',
];

export const CREDIT_ROLES = [
  'Conceptualization',
  'Data curation',
  'Formal analysis',
  'Funding acquisition',
  'Investigation',
  'Methodology',
  'Project administration',
  'Resources',
  'Software',
  'Supervision',
  'Validation',
  'Visualization',
  'Writing – original draft',
  'Writing – review & editing',
] as const;

export type CreditRole = (typeof CREDIT_ROLES)[number];

export const REPORTING_GUIDELINES = [
  'CONSORT',
  'PRISMA',
  'STROBE',
  'CARE',
  'ARRIVE',
  'STARD',
  'Other',
] as const;

export type ReportingGuideline = (typeof REPORTING_GUIDELINES)[number];

export type SubmissionStatus =
  | 'Draft'
  | 'Submitted'
  | 'Editorial Screening'
  | 'Under Review'
  | 'Revision Requested'
  | 'Accepted'
  | 'Rejected'
  | 'Withdrawn'
  | 'Published';

export const SUBMISSION_STATUSES: SubmissionStatus[] = [
  'Draft',
  'Submitted',
  'Editorial Screening',
  'Under Review',
  'Revision Requested',
  'Accepted',
  'Rejected',
  'Withdrawn',
  'Published',
];

export const SUBMISSION_STATUS_DESCRIPTIONS: Record<SubmissionStatus, string> = {
  Draft: 'Saved privately by the author and not yet submitted for repository deposit review.',
  Submitted: 'Received by the repository curation desk and awaiting initial screening.',
  'Editorial Screening': 'Being checked for scope, file completeness, metadata accuracy, and ethics declarations.',
  'Under Review': 'Undergoing internal repository deposit review and editorial curation (not journal peer review).',
  'Revision Requested': 'Authors have been invited to address curation notes and upload a revised deposit package.',
  Accepted: 'Cleared repository deposit review and ready to be archived as a public Manuscript record.',
  Rejected: 'Declined for repository deposit by the curation desk (decision letter recorded).',
  Withdrawn: 'Withdrawn from deposit review by the author or curation desk.',
  Published: 'Archived and publicly visible in the OBRC repository with a permanent OBRC identifier.',
};

export type SubmissionFileCategory =
  | 'main_manuscript'
  | 'title_page'
  | 'figures_tables'
  | 'supplementary'
  | 'cover_letter'
  | 'reporting_checklist'
  | 'ethics_consent';

export const FILE_CATEGORY_META: Record<
  SubmissionFileCategory,
  {
    label: string;
    description: string;
    required: boolean;
    multiple: boolean;
    accept: string;
    maxMb: number;
    allowedExtensions: string[];
  }
> = {
  main_manuscript: {
    label: 'Main manuscript (blinded)',
    description: 'Anonymized manuscript file without author names or affiliations (PDF or DOCX).',
    required: true,
    multiple: false,
    accept: '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    maxMb: 25,
    allowedExtensions: ['.pdf', '.docx'],
  },
  title_page: {
    label: 'Title page',
    description: 'Separate file listing full title, author details, affiliations, and corresponding contact (PDF or DOCX).',
    required: true,
    multiple: false,
    accept: '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    maxMb: 10,
    allowedExtensions: ['.pdf', '.docx'],
  },
  figures_tables: {
    label: 'Figures / tables',
    description: 'High-resolution figures or standalone tables (TIFF, PNG, EPS, or PDF; multiple allowed).',
    required: false,
    multiple: true,
    accept: '.tif,.tiff,.png,.eps,.pdf,image/tiff,image/png,application/pdf,application/postscript',
    maxMb: 25,
    allowedExtensions: ['.tif', '.tiff', '.png', '.eps', '.pdf'],
  },
  supplementary: {
    label: 'Supplementary material',
    description: 'Optional supplementary appendices, datasets, or code documentation.',
    required: false,
    multiple: true,
    accept: '.pdf,.docx,.xlsx,.csv,.zip,.txt',
    maxMb: 30,
    allowedExtensions: ['.pdf', '.docx', '.xlsx', '.csv', '.zip', '.txt'],
  },
  cover_letter: {
    label: 'Cover letter',
    description: 'Formal cover letter addressed to the Editor-in-Chief (PDF/DOCX file or text entered below).',
    required: true,
    multiple: false,
    accept: '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    maxMb: 10,
    allowedExtensions: ['.pdf', '.docx'],
  },
  reporting_checklist: {
    label: 'Reporting guideline checklist',
    description: 'Completed reporting guideline checklist PDF matching the selected standard.',
    required: true,
    multiple: false,
    accept: '.pdf,application/pdf',
    maxMb: 10,
    allowedExtensions: ['.pdf'],
  },
  ethics_consent: {
    label: 'Ethics approval / consent documents',
    description: 'Institutional review board approval letter or participant consent documentation (optional unless applicable).',
    required: false,
    multiple: true,
    accept: '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    maxMb: 15,
    allowedExtensions: ['.pdf', '.docx'],
  },
};

export interface SubmissionFile {
  id: string;
  submissionId: string;
  category: SubmissionFileCategory;
  filename: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  uploadStatus: 'uploaded' | 'verified' | 'error';
  checksum: string;
  uploadedAt: string; // YYYY-MM-DD
}

export interface SubmissionAuthor {
  id: string;
  givenName: string;
  familyName: string;
  email: string;
  phone?: string;
  orcid?: string;
  affiliations: string[];
  position: number;
  corresponding: boolean;
  creditRoles: CreditRole[];
}

export interface SuggestedReviewer {
  id: string;
  name: string;
  email: string;
  affiliation: string;
  reason: string;
}

export interface OpposedReviewer {
  id: string;
  name: string;
  affiliation?: string;
  email?: string;
  reason: string;
}

export interface SubmissionReviewerAssignment {
  id: string;
  reviewerName: string;
  reviewerEmail: string;
  affiliation: string;
  dueDate: string; // YYYY-MM-DD
  status: 'Pending Delivery' | 'Invitation Sent' | 'Invited' | 'Accepted' | 'Completed' | 'Declined';
  reportText?: string;
  recommendation?: 'Accept' | 'Minor Revision' | 'Major Revision' | 'Reject';
  assignedAt: string; // YYYY-MM-DD
  completedAt?: string; // YYYY-MM-DD
}

export interface PointByPointResponse {
  id: string;
  reviewerLabel: string;
  comment: string;
  response: string;
}

export interface RevisionRound {
  roundNumber: number;
  requestedAt: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  authorResponse?: string;
  cleanManuscriptFile?: SubmissionFile;
  trackedChangesFile?: SubmissionFile;
  responseToReviewers: PointByPointResponse[];
  updatedDeclarations?: string;
  submittedAt?: string; // YYYY-MM-DD
  editorDecision?: EditorialDecision['decision'];
}

export interface EditorialDecision {
  id: string;
  decision: 'Accept' | 'Minor Revision' | 'Major Revision' | 'Reject' | 'Desk Reject';
  decisionLetter: string;
  decidedBy: string;
  decidedAt: string; // YYYY-MM-DD
}

export interface EditorialHistoryEntry {
  id: string;
  timestamp: string; // YYYY-MM-DD HH:MM
  actor: string;
  role: Exclude<UserRole, 'guest'>;
  action: string;
  note: string;
}

export interface SubmissionDeclarations {
  fundingStatement: string;
  conflictOfInterest: string;
  ethicsCommittee?: string;
  ethicsApprovalNumber?: string;
  ethicsApprovalDate?: string;
  informedConsent: string;
  dataAvailabilityOption: 'open_repository' | 'on_request' | 'restricted' | 'other';
  dataAvailabilityStatement: string;
  dataRepositoryDoi?: string;
  priorPresentation: string;
  authorshipConfirmed: boolean;
}

export interface SubmissionChecklists {
  originalWork: boolean;
  notUnderConsideration: boolean;
  allAuthorsApproved: boolean;
  ethicsCompliance: boolean;
  reportingGuideline: ReportingGuideline | '';
  finalSubmissionConfirmed: boolean;
}

export interface StructuredAbstractFields {
  background: string;
  objectives: string;
  methods: string;
  results: string;
  conclusions: string;
}

export interface Submission {
  backendId?: string;
  submissionId: string; // OBRC-M-YYYY-NNNN (or DRAFT-... while unsent, replaced on submit or kept cleanly)
  userId: string;
  assignedEditorId?: string;
  assignedEditorName?: string;
  correspondingAuthor: SubmissionAuthor;
  coAuthors: SubmissionAuthor[];
  references?: string[];
  articleType: ArticleType;
  section: string;
  title: string;
  runningTitle: string;
  language: string;
  abstractMode: 'structured' | 'unstructured';
  structuredAbstract: StructuredAbstractFields;
  unstructuredAbstract: string;
  keywords: string[];
  highlights: string[];
  coverLetter: string;
  suggestedReviewers: SuggestedReviewer[];
  opposedReviewers: OpposedReviewer[];
  files: SubmissionFile[];
  declarations: SubmissionDeclarations;
  checklists: SubmissionChecklists;
  status: SubmissionStatus;
  revisionRounds: RevisionRound[];
  reviewerAssignments: SubmissionReviewerAssignment[];
  decisionLetters: EditorialDecision[];
  editorialHistory: EditorialHistoryEntry[];
  submittedAt?: string; // YYYY-MM-DD
  updatedAt: string; // YYYY-MM-DD
  publishedRecordId?: string; // OBRC-M-XXXX or OBRC-J-XXXX once published
}

export interface SubmissionFilters {
  status?: 'all' | SubmissionStatus;
  articleType?: 'all' | ArticleType;
  dateFrom?: string;
  dateTo?: string;
  assignedEditorId?: 'all' | 'unassigned' | string;
  q?: string;
}

export interface PublishSubmissionData {
  targetState: 'manuscript' | 'journal_publication';
  doi?: string;
  journalName?: string;
  journalCitation?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  publishedDate: string; // YYYY-MM-DD
  licence: string;
  version: number;
  includePeerReviewSummary: boolean;
}

export const STAFF_EDITORS = [
  { id: 'usr-9001', name: 'Prof. Hannah Lindholm', role: 'Lead Repository Curator' },
  { id: 'usr-2001', name: 'Dr. Kenji Takahashi', role: 'Deputy Curator' },
  { id: 'usr-2002', name: 'Dr. Amara Okafor', role: 'Senior Curation Director' },
  { id: 'usr-2003', name: 'Dr. Priya Narayanan', role: 'Metadata & Integrity Curator' },
];

// ===================== COMMUNITY: MEMBERSHIP, AMBASSADORS, ADVISORS =====================

export const MEMBERSHIP_APPLICATIONS_OPEN = true;

export type MembershipCategory =
  | 'author_member'
  | 'student_member'
  | 'institutional_member'
  | 'supporter';

export interface MembershipCategorySpec {
  id: MembershipCategory;
  label: string;
  eligibility: string;
  fee: string;
  duration: string;
  benefits: string;
}

export const MEMBERSHIP_CATEGORIES: MembershipCategorySpec[] = [
  {
    id: 'author_member',
    label: 'Author Member',
    eligibility: 'Researchers and clinicians who have deposited or plan to deposit manuscripts or study protocols.',
    fee: 'No fee',
    duration: '12 months (renewable)',
    benefits: 'Repository updates, author deposit guidance, newsletter, and community event invitations.',
  },
  {
    id: 'student_member',
    label: 'Student Member',
    eligibility: 'Undergraduate, graduate, medical, or doctoral trainees affiliated with an accredited institution.',
    fee: 'No fee',
    duration: '12 months (renewable)',
    benefits: 'Repository updates, open-science training notices, author guidance, and community events.',
  },
  {
    id: 'institutional_member',
    label: 'Institutional Member',
    eligibility: 'Departments, libraries, hospitals, or research institutes supporting open manuscript archiving.',
    fee: 'No fee',
    duration: '24 months (renewable)',
    benefits: 'Institutional deposit guidance, repository roadmap briefings, and community updates.',
  },
  {
    id: 'supporter',
    label: 'Supporter',
    eligibility: 'Individuals supporting transparent biomedical research archiving and repository outreach.',
    fee: 'No fee',
    duration: '12 months (renewable)',
    benefits: 'Public repository newsletter, annual summary notices, and event announcements.',
  },
];

export const OUTREACH_ACTIVITY_OPTIONS = [
  'Seminars',
  'Workshops',
  'Student outreach',
  'Social media',
  'Institutional liaison',
  'Other',
] as const;

export type OutreachActivity = (typeof OUTREACH_ACTIVITY_OPTIONS)[number];

export type ApplicationStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Additional Information Requested'
  | 'Approved'
  | 'Declined'
  | 'Withdrawn';

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Draft',
  'Submitted',
  'Under Review',
  'Additional Information Requested',
  'Approved',
  'Declined',
  'Withdrawn',
];

export interface ApplicationTimelineEntry {
  id: string;
  timestamp: string; // YYYY-MM-DD HH:MM
  status: ApplicationStatus;
  actor: string;
  note: string;
}

export interface ApplicationAdminNote {
  id: string;
  timestamp: string; // YYYY-MM-DD HH:MM
  author: string;
  text: string;
  visibleToApplicant: boolean;
}

export interface Member {
  id: string;
  userId: string;
  membershipId: string; // OBRC-MEM-YYYY-NNNN
  fullName: string;
  email: string;
  institution: string;
  country: string;
  category: MembershipCategory;
  status: 'Active' | 'Inactive';
  submittedAt: string; // YYYY-MM-DD
  approvedAt: string; // YYYY-MM-DD
  expiresAt: string; // YYYY-MM-DD
}

export interface Ambassador {
  id: string;
  slug: string;
  userId: string;
  ambassadorId: string; // OBRC-AMB-YYYY-NNNN
  status: 'Active Ambassador' | 'Inactive';
  displayName: string;
  title: string; // Ambassador programme label
  ambassadorType?: 'student' | 'research' | 'regional' | 'institutional';
  institution: string;
  department?: string;
  position?: string;
  country: string;
  region?: string;
  languages: string[];
  focusAreas: string[];
  photoUrl?: string;
  photoAlt?: string;
  useInitialsFallback?: boolean;
  publicEmail?: string;
  orcid?: string;
  profileUrl?: string;
  bio: string;
  activities: string;
  appointedAt: string; // YYYY-MM-DD
  termEnd?: string; // YYYY-MM-DD
  active: boolean;
  published: boolean;
  isSample?: boolean;
}

export type AdvisorRoleType = 'president' | 'honorary_advisor';

export interface AdvisorPublicLink {
  label: string;
  url: string;
}

export interface Advisor {
  id: string;
  slug: string;
  fullName: string;
  roleType: AdvisorRoleType;
  institution: string;
  department?: string;
  country: string;
  termStart: string; // YYYY-MM-DD
  termEnd?: string; // YYYY-MM-DD
  photoUrl?: string;
  photoAlt?: string;
  bio: string;
  statement: string;
  publicLinks: AdvisorPublicLink[];
  published: boolean;
  order: number;
  isSample?: boolean;
}

export interface MembershipApplication {
  id: string;
  applicationId: string; // OBRC-MEM-YYYY-NNNN (or DRAFT-MEM-...)
  type: 'membership';
  userId: string;
  fullName: string;
  email: string;
  affiliation: string;
  position: string;
  country: string;
  orcid?: string;
  phone?: string;
  category: MembershipCategory;
  motivation: string;
  intendedContribution: string;
  relevantExperience: string;
  declarations: {
    accurateInfo: boolean;
    agreePolicies: boolean;
    consentContact: boolean;
  };
  status: ApplicationStatus;
  timeline: ApplicationTimelineEntry[];
  adminNotes: ApplicationAdminNote[];
  applicantInfoResponse?: string;
  submittedAt?: string; // YYYY-MM-DD
  updatedAt: string; // YYYY-MM-DD
}

export interface AmbassadorReferee {
  id: string;
  name: string;
  role: string;
  email: string;
  relationship: string;
}

export interface AmbassadorApplication {
  id: string;
  applicationId: string; // OBRC-AMB-YYYY-NNNN (or DRAFT-AMB-...)
  type: 'ambassador';
  userId: string;
  fullName: string;
  email: string;
  affiliation: string;
  position: string; // Professional designation
  ambassadorType?: 'student' | 'research' | 'regional' | 'institutional';
  country: string;
  region?: string;
  orcid?: string;
  publicEmail?: string;
  photoUrl?: string;
  photoAlt?: string;
  proposedScope: string;
  languages: string[];
  outreachActivities: OutreachActivity[];
  otherActivity?: string;
  previousExperience: string;
  motivation: string;
  proposedPlan12Months: string;
  expectedTimeCommitment: string;
  referees: AmbassadorReferee[];
  declarations: {
    accurateInfo: boolean;
    agreeCodeOfConduct: boolean;
    consentPublicListing: boolean;
    consentPhotoUse: boolean;
    acknowledgeRepositoryRole: boolean;
  };
  status: ApplicationStatus;
  timeline: ApplicationTimelineEntry[];
  adminNotes: ApplicationAdminNote[];
  applicantInfoResponse?: string;
  submittedAt?: string; // YYYY-MM-DD
  updatedAt: string; // YYYY-MM-DD
}

export type CommunityApplication = MembershipApplication | AmbassadorApplication;

export interface AmbassadorFilters {
  country?: string;
  institution?: string;
  focusArea?: string;
  q?: string;
}

export interface ApplicationFilters {
  status?: 'all' | ApplicationStatus;
  category?: 'all' | MembershipCategory;
  country?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: 'recent' | 'oldest' | 'name';
  q?: string;
}

export interface AmbassadorAdminFilters {
  published?: 'all' | 'published' | 'unpublished';
  active?: 'all' | 'active' | 'inactive';
  country?: string;
  q?: string;
}

export interface AdvisorAdminFilters {
  roleType?: 'all' | AdvisorRoleType;
  published?: 'all' | 'published' | 'unpublished';
  country?: string;
  q?: string;
}

export interface AuditLogFilters {
  entityType?: string;
  action?: string;
  actor?: string;
  dateFrom?: string;
  dateTo?: string;
  q?: string;
}

export const ALLOWED_STAFF_APP_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  Draft: [],
  Submitted: ['Under Review', 'Withdrawn'],
  'Under Review': [
    'Additional Information Requested',
    'Approved',
    'Declined',
    'Withdrawn',
  ],
  'Additional Information Requested': ['Under Review'],
  Approved: [],
  Declined: [],
  Withdrawn: [],
};



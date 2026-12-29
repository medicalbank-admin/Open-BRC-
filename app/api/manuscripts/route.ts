import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const STATUS: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  technical_check: 'Editorial Screening',
  with_editor: 'Editorial Screening',
  under_review: 'Under Review',
  revision_requested: 'Revision Requested',
  resubmitted: 'Submitted',
  accepted: 'Accepted',
  rejected: 'Rejected',
  published: 'Published',
  withdrawn: 'Withdrawn',
};

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const { data: rows, error } = await supabase
    .from('manuscripts')
    .select('id, manuscript_code, title, abstract, article_type, section, running_title, language, keywords, status, submitted_at, created_at, updated_at, metadata')
    .eq('corresponding_author_id', user.id)
    .order('updated_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const ids = (rows || []).map(row => row.id);
  const { data: publishedRows } = ids.length
    ? await supabase.from('repository_records').select('manuscript_id, obrc_id').in('manuscript_id', ids)
    : { data: [] as any[] };
  const publishedMap = new Map((publishedRows || []).map(row => [row.manuscript_id, row.obrc_id]));
  const { data: files, error: filesError } = ids.length
    ? await supabase.from('manuscript_files').select('id, manuscript_id, original_filename, mime_type, size_bytes, file_role, category, sha256, created_at').in('manuscript_id', ids)
    : { data: [], error: null };
  if (filesError) return NextResponse.json({ error: filesError.message }, { status: 400 });

  const byManuscript = new Map<string, typeof files>();
  for (const file of files || []) {
    const current = byManuscript.get(file.manuscript_id) || [];
    current.push(file);
    byManuscript.set(file.manuscript_id, current);
  }

  const submissions = (rows || []).map(row => {
    const saved = (row.metadata as any)?.submission || {};
    const correspondingAuthor = saved.correspondingAuthor || {};
    const coAuthors = Array.isArray(saved.coAuthors) ? saved.coAuthors : [];
    const storedFiles = byManuscript.get(row.id) || [];
    const mappedFiles = storedFiles.map(file => ({
      id: file.id,
      submissionId: row.manuscript_code || row.id,
      category: file.category || (file.file_role === 'manuscript' ? 'main_manuscript'
        : file.file_role === 'cover_letter' ? 'cover_letter'
        : file.file_role === 'figure' ? 'figures_tables' : 'supplementary'),
      filename: file.original_filename,
      originalFilename: file.original_filename,
      mimeType: file.mime_type || 'application/octet-stream',
      sizeBytes: Number(file.size_bytes || 0),
      uploadStatus: 'verified',
      checksum: file.sha256 || '',
      uploadedAt: file.created_at,
    }));

    const structured = saved.structuredAbstract || {};
    const unstructured = saved.unstructuredAbstract || row.abstract || '';
    return {
      backendId: row.id,
      submissionId: row.manuscript_code || row.id,
      userId: user.id,
      correspondingAuthor: {
        ...correspondingAuthor,
        id: correspondingAuthor.id || user.id,
        givenName: correspondingAuthor.givenName || (user.user_metadata?.full_name || user.email || 'Author').split(' ')[0],
        familyName: correspondingAuthor.familyName || '',
        email: correspondingAuthor.email || user.email || '',
        affiliations: Array.isArray(correspondingAuthor.affiliations) ? correspondingAuthor.affiliations : [],
        position: 1,
        corresponding: true,
        creditRoles: Array.isArray(correspondingAuthor.creditRoles) ? correspondingAuthor.creditRoles : [],
      },
      coAuthors,
      articleType: row.article_type,
      section: row.section || '',
      title: row.title || '',
      runningTitle: row.running_title || '',
      language: row.language || 'English',
      abstractMode: saved.abstractMode === 'structured' ? 'structured' : 'unstructured',
      structuredAbstract: {
        background: structured.background || '',
        objectives: structured.objectives || '',
        methods: structured.methods || '',
        results: structured.results || '',
        conclusions: structured.conclusions || '',
      },
      unstructuredAbstract: unstructured,
      keywords: row.keywords || [],
      highlights: saved.highlights || [],
      coverLetter: saved.coverLetter || '',
      suggestedReviewers: saved.suggestedReviewers || [],
      opposedReviewers: saved.opposedReviewers || [],
      files: mappedFiles,
      declarations: saved.declarations || {
        fundingStatement: '', conflictOfInterest: '', informedConsent: '',
        dataAvailabilityOption: 'on_request', dataAvailabilityStatement: '',
        priorPresentation: '', authorshipConfirmed: false,
      },
      checklists: saved.checklists || {
        originalWork: false, notUnderConsideration: false, allAuthorsApproved: false,
        ethicsCompliance: false, reportingGuideline: '', finalSubmissionConfirmed: false,
      },
      status: STATUS[row.status] || 'Draft',
      publishedRecordId: publishedMap.get(row.id),
      revisionRounds: [],
      reviewerAssignments: [],
      decisionLetters: [],
      editorialHistory: saved.editorialHistory || [],
      submittedAt: row.submitted_at ? row.submitted_at.slice(0, 10) : undefined,
      updatedAt: (row.updated_at || row.created_at).slice(0, 10),
    };
  });

  return NextResponse.json({ submissions });
}

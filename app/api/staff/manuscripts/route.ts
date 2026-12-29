import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const STATUS: Record<string, string> = {
  draft: 'Draft', submitted: 'Submitted', technical_check: 'Editorial Screening',
  with_editor: 'Editorial Screening', under_review: 'Under Review',
  revision_requested: 'Revision Requested', resubmitted: 'Submitted',
  accepted: 'Accepted', rejected: 'Rejected', published: 'Published', withdrawn: 'Withdrawn',
};

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!profile || !['admin', 'editor'].includes(profile.role)) {
    return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });
  }

  const { data: rows, error } = await supabase.from('manuscripts')
    .select('id, manuscript_code, title, abstract, article_type, section, running_title, language, keywords, status, submitted_at, created_at, updated_at, metadata, corresponding_author_id')
    .order('updated_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const ids = (rows || []).map(row => row.id);
  const { data: publishedRows } = ids.length
    ? await supabase.from('repository_records').select('manuscript_id, obrc_id').in('manuscript_id', ids)
    : { data: [] as any[] };
  const publishedMap = new Map((publishedRows || []).map(row => [row.manuscript_id, row.obrc_id]));
  const authorIds = [...new Set((rows || []).map(row => row.corresponding_author_id))];
  const [{ data: files }, { data: assignments }, { data: profiles }, { data: invitations }] = await Promise.all([
    ids.length ? supabase.from('manuscript_files').select('id, manuscript_id, original_filename, mime_type, size_bytes, file_role, category, sha256, created_at').in('manuscript_id', ids) : Promise.resolve({ data: [] as any[] }),
    ids.length ? supabase.from('editor_assignments').select('manuscript_id, editor_id, status').in('manuscript_id', ids).eq('status', 'active') : Promise.resolve({ data: [] as any[] }),
    authorIds.length ? supabase.from('profiles').select('id, full_name, affiliation').in('id', authorIds) : Promise.resolve({ data: [] as any[] }),
    ids.length ? supabase.from('reviewer_invitations').select('id, manuscript_id, reviewer_name, reviewer_email, affiliation, due_at, status, created_at').in('manuscript_id', ids) : Promise.resolve({ data: [] as any[] }),
  ]);
  const editorIds = [...new Set((assignments || []).map(a => a.editor_id))];
  const { data: editorProfiles } = await supabase.from('profiles').select('id, full_name, affiliation').eq('role', 'editor');
  const profileMap = new Map((profiles || []).map(p => [p.id, p]));
  const editorMap = new Map((editorProfiles || []).map(p => [p.id, p]));
  const assignmentMap = new Map((assignments || []).map(a => [a.manuscript_id, a]));
  const filesMap = new Map<string, any[]>();
  for (const file of files || []) filesMap.set(file.manuscript_id, [...(filesMap.get(file.manuscript_id) || []), file]);

  const submissions = (rows || []).map(row => {
    const saved = (row.metadata as any)?.submission || {};
    const author = saved.correspondingAuthor || {};
    const dbAuthor = profileMap.get(row.corresponding_author_id);
    const storedFullName = [author.givenName, author.familyName].filter(Boolean).join(' ').trim();
    const profileFullName = String(dbAuthor?.full_name || '').trim();
    const authorFullName = storedFullName.length > String(author.givenName || '').trim().length ? storedFullName : (profileFullName || storedFullName || 'Author');
    const names = authorFullName.split(/\\s+/);
    const assignment = assignmentMap.get(row.id);
    const editor = assignment ? editorMap.get(assignment.editor_id) : null;
    const storedFiles = filesMap.get(row.id) || [];
    return {
      backendId: row.id, submissionId: row.manuscript_code || row.id, userId: row.corresponding_author_id,
      assignedEditorId: assignment?.editor_id, assignedEditorName: editor?.full_name || undefined,
      correspondingAuthor: { ...author, id: row.corresponding_author_id, givenName: names[0], familyName: names.slice(1).join(' '), email: author.email || '', affiliations: Array.isArray(author.affiliations) ? author.affiliations : (dbAuthor?.affiliation ? [dbAuthor.affiliation] : []), position: 1, corresponding: true, creditRoles: Array.isArray(author.creditRoles) ? author.creditRoles : [] },
      coAuthors: Array.isArray(saved.coAuthors) ? saved.coAuthors : [], references: Array.isArray(saved.references) ? saved.references : [],
      articleType: row.article_type, section: row.section || '', title: row.title || '', runningTitle: row.running_title || '', language: row.language || 'English',
      abstractMode: saved.abstractMode === 'structured' ? 'structured' : 'unstructured',
      structuredAbstract: saved.structuredAbstract || { background: '', objectives: '', methods: '', results: '', conclusions: '' },
      unstructuredAbstract: saved.unstructuredAbstract || row.abstract || '', keywords: row.keywords || [],
      highlights: saved.highlights || [], coverLetter: saved.coverLetter || '', suggestedReviewers: saved.suggestedReviewers || [], opposedReviewers: saved.opposedReviewers || [],
      files: storedFiles.map(file => ({ id: file.id, submissionId: row.manuscript_code || row.id, category: file.category || (file.file_role === 'manuscript' ? 'main_manuscript' : file.file_role === 'cover_letter' ? 'cover_letter' : file.file_role === 'figure' ? 'figures_tables' : 'supplementary'), filename: file.original_filename, originalFilename: file.original_filename, mimeType: file.mime_type || 'application/octet-stream', sizeBytes: Number(file.size_bytes || 0), uploadStatus: 'verified', checksum: file.sha256 || '', uploadedAt: file.created_at })),
      reviewerAssignments: (invitations || []).filter(inv => inv.manuscript_id === row.id).map(inv => ({ id: inv.id, reviewerName: inv.reviewer_name, reviewerEmail: inv.reviewer_email, affiliation: inv.affiliation || '', dueDate: inv.due_at || '', status: inv.status === 'accepted' ? 'Accepted' : inv.status === 'declined' ? 'Declined' : inv.status === 'sent' ? 'Invitation Sent' : inv.status === 'pending_delivery' ? 'Pending Delivery' : 'Invited', assignedAt: inv.created_at.slice(0, 10) })),
      declarations: saved.declarations || { fundingStatement: '', conflictOfInterest: '', informedConsent: '', dataAvailabilityOption: 'on_request', dataAvailabilityStatement: '', priorPresentation: '', authorshipConfirmed: false },
      checklists: saved.checklists || { originalWork: false, notUnderConsideration: false, allAuthorsApproved: false, ethicsCompliance: false, reportingGuideline: '', finalSubmissionConfirmed: false },
      status: STATUS[row.status] || 'Draft', publishedRecordId: publishedMap.get(row.id), revisionRounds: [], decisionLetters: [], editorialHistory: saved.editorialHistory || [],
      submittedAt: row.submitted_at ? row.submitted_at.slice(0, 10) : undefined, updatedAt: (row.updated_at || row.created_at).slice(0, 10),
    };
  });
  return NextResponse.json({ submissions, editors: (editorProfiles || []).map(p => ({ id: p.id, name: p.full_name || p.id, affiliation: p.affiliation || '' })) });
}

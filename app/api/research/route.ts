import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const BUCKET = 'research-collaboration';

async function identity() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { supabase, user: null, profile: null, response: NextResponse.json({ error: 'Sign in is required.' }, { status: 401 }) };
  const { data: profile } = await supabase.from('profiles').select('id,full_name,email,role').eq('id', user.id).maybeSingle();
  return { supabase, user, profile, response: null };
}
function isStaff(profile: any) { return !!profile && ['admin','editor'].includes(profile.role); }
function fail(message: string, status = 400) { return NextResponse.json({ error: message }, { status }); }
function safeName(name: string) { return name.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-100) || 'file'; }
function slugify(value: string) { return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70) || 'research-project'; }

export async function GET(request: Request) {
  const ctx = await identity();
  if (ctx.response) return ctx.response;
  const { supabase, user, profile } = ctx;
  const url = new URL(request.url);
  const mode = url.searchParams.get('mode') || 'projects';

  if (mode === 'profile') {
    const [{ data: researcher }, { data: baseProfile }] = await Promise.all([
      supabase.from('researcher_profiles').select('*').eq('user_id', user!.id).maybeSingle(),
      supabase.from('profiles').select('full_name,email,affiliation,country').eq('id', user!.id).maybeSingle()
    ]);
    return NextResponse.json({ researcher, base_profile: baseProfile });
  }

  if (mode === 'cv-download') {
    if (!isStaff(profile)) return fail('Staff access required.', 403);
    const userId = url.searchParams.get('user_id');
    const { data: researcher } = await supabase.from('researcher_profiles').select('cv_path').eq('user_id', userId).maybeSingle();
    if (!researcher?.cv_path) return fail('No CV has been uploaded for this researcher.', 404);
    const { data: signed, error } = await supabase.storage.from(BUCKET).createSignedUrl(researcher.cv_path, 300);
    if (error || !signed?.signedUrl) return fail(error?.message || 'Unable to create CV link.', 400);
    return NextResponse.json({ url: signed.signedUrl });
  }

  if (mode === 'deliverable-download') {
    if (!isStaff(profile)) return fail('Staff access required.', 403);
    const id = url.searchParams.get('id');
    const { data: item, error } = await supabase.from('research_deliverables').select('storage_path,file_name').eq('id', id).maybeSingle();
    if (error || !item) return fail('Deliverable not found.', 404);
    const { data: signed, error: signError } = await supabase.storage.from(BUCKET).createSignedUrl(item.storage_path, 300, { download: item.file_name });
    if (signError || !signed?.signedUrl) return fail(signError?.message || 'Unable to create file link.', 400);
    return NextResponse.json({ url: signed.signedUrl });
  }

  if (mode === 'projects') {
    const { data: projects, error } = await supabase.from('research_projects')
      .select('id,project_code,slug,title,discipline,project_type,summary,background,objectives,methodology,eligibility,required_skills,software_required,deliverables,publication_plan,authorship_policy,supervisor_name,supervisor_affiliation,starts_at,target_completion,enrollment_opens_at,enrollment_closes_at,status,research_project_roles(id,role_title,description,responsibilities,eligibility,required_skills,capacity,is_open,display_order)')
      .in('status', ['upcoming','open','ongoing','completed']).order('created_at', { ascending: false });
    if (error) return fail(error.message, 400);
    const ids = (projects || []).map((p: any) => p.id);
    const { data: availability } = ids.length ? await supabase.from('research_project_role_availability').select('*').in('project_id', ids) : { data: [] as any[] };
    const byRole = new Map((availability || []).map((r: any) => [r.role_id, r]));
    return NextResponse.json({ projects: (projects || []).map((p: any) => ({
      ...p,
      research_project_roles: (p.research_project_roles || []).map((r: any) => ({ ...r, availability: byRole.get(r.id) || null }))
    })) });
  }

  if (mode === 'mine') {
    const { data: enrollments, error } = await supabase.from('research_enrollments')
      .select('id,project_id,role_id,application_note,relevant_experience,skills_confirmed,availability,status,assigned_at,completed_at,created_at,updated_at,research_projects(id,project_code,title,status,starts_at,target_completion,supervisor_name),research_project_roles(id,role_title,description,responsibilities)')
      .eq('user_id', user!.id).order('created_at', { ascending: false });
    if (error) return fail(error.message, 400);
    const ids = (enrollments || []).map((e: any) => e.id);
    const [{ data: deliverables }, { data: certificates }] = await Promise.all([
      ids.length ? supabase.from('research_deliverables').select('*').in('enrollment_id', ids).order('submitted_at', { ascending: false }) : Promise.resolve({ data: [] as any[] }),
      ids.length ? supabase.from('research_certificates').select('id,enrollment_id,project_id,certificate_title,certificate_number,file_name,issued_at,revoked_at').in('enrollment_id', ids).is('revoked_at', null) : Promise.resolve({ data: [] as any[] })
    ]);
    return NextResponse.json({ enrollments: enrollments || [], deliverables: deliverables || [], certificates: certificates || [] });
  }

  if (mode === 'certificates') {
    const { data, error } = await supabase.from('research_certificates')
      .select('id,enrollment_id,project_id,certificate_title,certificate_number,file_name,storage_path,issued_at,revoked_at,research_projects(title,project_code)')
      .eq('user_id', user!.id).is('revoked_at', null).order('issued_at', { ascending: false });
    if (error) return fail(error.message, 400);
    const certificates = await Promise.all((data || []).map(async (c: any) => {
      const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(c.storage_path, 300);
      return { ...c, download_url: signed?.signedUrl || null };
    }));
    return NextResponse.json({ certificates });
  }

  if (mode === 'admin') {
    if (!isStaff(profile)) return fail('Staff access required.', 403);
    const [{ data: projects, error: projectError }, { data: enrollments, error: enrollmentError }, { data: deliverables, error: deliverableError }] = await Promise.all([
      supabase.from('research_projects').select('*,research_project_roles(*)').order('created_at', { ascending: false }),
      supabase.from('research_enrollments').select('*').order('created_at', { ascending: false }),
      supabase.from('research_deliverables').select('*').order('submitted_at', { ascending: false })
    ]);
    if (projectError || enrollmentError || deliverableError) return fail(projectError?.message || enrollmentError?.message || deliverableError?.message || 'Unable to load research workspace.', 400);
    const userIds = [...new Set((enrollments || []).map((e: any) => e.user_id))];
    const [{ data: profiles }, { data: researcherProfiles }] = await Promise.all([
      userIds.length ? supabase.from('profiles').select('id,full_name,email,affiliation,country').in('id', userIds) : Promise.resolve({ data: [] as any[] }),
      userIds.length ? supabase.from('researcher_profiles').select('*').in('user_id', userIds) : Promise.resolve({ data: [] as any[] })
    ]);
    const profileMap = new Map((profiles || []).map((p: any) => [p.id,p]));
    const researcherMap = new Map((researcherProfiles || []).map((p: any) => [p.user_id,p]));
    return NextResponse.json({
      projects: projects || [],
      enrollments: (enrollments || []).map((e: any) => ({ ...e, candidate: profileMap.get(e.user_id) || null, researcher_profile: researcherMap.get(e.user_id) || null })),
      deliverables: deliverables || []
    });
  }

  if (mode === 'directory') {
    if (!isStaff(profile)) return fail('Staff access required.', 403);
    const { data, error } = await supabase.from('researcher_profiles')
      .select('*,profiles!researcher_profiles_user_id_fkey(id,full_name,email,affiliation,country,role)')
      .order('updated_at', { ascending: false });
    if (error) return fail(error.message, 400);
    return NextResponse.json({ researchers: data || [] });
  }

  return fail('Unknown research workspace view.', 400);
}

export async function POST(request: Request) {
  const ctx = await identity();
  if (ctx.response) return ctx.response;
  const { supabase, user, profile } = ctx;
  const contentType = request.headers.get('content-type') || '';
  const isMultipart = contentType.includes('multipart/form-data');
  const form = isMultipart ? await request.formData() : null;
  const body: any = form ? Object.fromEntries(form.entries()) : await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return fail('Invalid request body.');
  const action = String(body.action || '');

  const staffOnly = () => isStaff(profile) ? null : fail('Staff access required.', 403);

  if (action === 'update_profile') {
    const update = {
      user_id: user!.id, professional_designation: String(body.professional_designation || '').trim(),
      phone: String(body.phone || '').trim(), city: String(body.city || '').trim(), institution: String(body.institution || '').trim(),
      academic_qualifications: Array.isArray(body.academic_qualifications) ? body.academic_qualifications : [],
      experience_categories: Array.isArray(body.experience_categories) ? body.experience_categories : [],
      previous_projects: Array.isArray(body.previous_projects) ? body.previous_projects : [],
      methodologies: Array.isArray(body.methodologies) ? body.methodologies : [],
      software_skills: Array.isArray(body.software_skills) ? body.software_skills : [],
      research_interests: Array.isArray(body.research_interests) ? body.research_interests : [],
      research_statement: String(body.research_statement || '').trim(), weekly_availability: String(body.weekly_availability || ''),
      preferred_responsibilities: Array.isArray(body.preferred_responsibilities) ? body.preferred_responsibilities : [],
      orcid: String(body.orcid || '').trim() || null, google_scholar_url: String(body.google_scholar_url || '').trim() || null,
      profile_status: 'active', updated_at: new Date().toISOString()
    };
    if (!update.professional_designation || !update.phone || !update.city || !update.institution || !update.academic_qualifications.length || !update.research_interests.length || update.research_statement.length < 20 || !update.weekly_availability) return fail('Complete all required researcher profile fields.');
    const { data, error } = await supabase.from('researcher_profiles').update(update).eq('user_id', user!.id).select('*').single();
    if (error) return fail(error.message, 400);
    await supabase.from('profiles').update({ affiliation: update.institution, country: String(body.country || '') }).eq('id', user!.id);
    return NextResponse.json({ researcher: data });
  }

  if (action === 'upload_cv') {
    if (!form) return fail('A CV file is required.');
    const file = form.get('file');
    if (!(file instanceof File)) return fail('Select a CV file.');
    if (file.size > 10 * 1024 * 1024) return fail('CV files must be 10 MB or smaller.');
    const allowed = ['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowed.includes(file.type)) return fail('Upload your CV as PDF, DOC or DOCX.');
    const path = user!.id + '/profile/cv-' + Date.now() + '-' + safeName(file.name);
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false});
    if (uploadError) return fail(uploadError.message,400);
    const { error } = await supabase.from('researcher_profiles').update({cv_path:path,updated_at:new Date().toISOString()}).eq('user_id',user!.id);
    if (error) { await supabase.storage.from(BUCKET).remove([path]); return fail(error.message,400); }
    return NextResponse.json({ success:true });
  }

  if (action === 'enroll') {
    const { data, error } = await supabase.rpc('enroll_in_research_project', {
      p_project_id: body.project_id, p_role_id: body.role_id,
      p_application_note: String(body.application_note || ''),
      p_relevant_experience: String(body.relevant_experience || ''),
      p_skills_confirmed: Array.isArray(body.skills_confirmed) ? body.skills_confirmed : [],
      p_availability: String(body.availability || '')
    });
    if (error) return fail(error.message, 409);
    return NextResponse.json({ enrollment_id: data }, { status: 201 });
  }

  if (action === 'withdraw') {
    const { data, error } = await supabase.from('research_enrollments').update({ status: 'withdrawn', updated_at: new Date().toISOString() })
      .eq('id', body.enrollment_id).eq('user_id', user!.id).eq('status', 'pending').select('id').maybeSingle();
    if (error) return fail(error.message, 400);
    if (!data) return fail('Only pending applications can be withdrawn.', 409);
    return NextResponse.json({ success: true });
  }

  if (action === 'finish_work') {
    const { data: assignment } = await supabase.from('research_enrollments').select('id,project_id,status').eq('id', body.enrollment_id).eq('user_id', user!.id).maybeSingle();
    if (!assignment || !['approved','active','revision_required'].includes(assignment.status)) return fail('Your assignment must be active before requesting completion.', 409);
    const { data: project } = await supabase.from('research_projects').select('deliverables').eq('id', assignment.project_id).maybeSingle();
    if (Array.isArray(project?.deliverables) && project.deliverables.length > 0) {
      const { count } = await supabase.from('research_deliverables').select('id', { count: 'exact', head: true }).eq('enrollment_id', assignment.id);
      if (!count) return fail('Upload at least one required work product before requesting completion.', 409);
    }
    const { data, error } = await supabase.from('research_enrollments').update({ status: 'submitted_for_review', updated_at: new Date().toISOString() })
      .eq('id', assignment.id).eq('user_id', user!.id).in('status', ['approved','active','revision_required']).select('id,project_id').maybeSingle();
    if (error) return fail(error.message, 400);
    if (!data) return fail('Your assignment could not be submitted for review.', 409);
    await supabase.from('research_project_events').insert({ project_id: data.project_id, enrollment_id: data.id, actor_id: user!.id, event_type: 'candidate_requested_completion', details: { note: String(body.note || '') } });
    return NextResponse.json({ success: true });
  }

  if (action === 'submit_deliverable') {
    if (!form) return fail('A file upload is required.');
    const enrollmentId = String(form.get('enrollment_id') || '');
    const title = String(form.get('title') || '').trim();
    const description = String(form.get('description') || '').trim();
    const file = form.get('file');
    if (!enrollmentId || !title || !(file instanceof File)) return fail('Provide a title and a deliverable file.');
    if (file.size > 50 * 1024 * 1024) return fail('The maximum file size is 50 MB.');
    const { data: enrollment } = await supabase.from('research_enrollments').select('id,project_id,status').eq('id', enrollmentId).eq('user_id', user!.id).maybeSingle();
    if (!enrollment || !['approved','active','revision_required'].includes(enrollment.status)) return fail('This assignment is not accepting deliverables.', 409);
    const path = user!.id + '/' + enrollment.project_id + '/' + enrollment.id + '/' + Date.now() + '-' + safeName(file.name);
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
    if (uploadError) return fail(uploadError.message, 400);
    const { data, error } = await supabase.from('research_deliverables').insert({
      enrollment_id: enrollment.id, title, description, storage_path: path, file_name: file.name,
      mime_type: file.type || 'application/octet-stream', file_size: file.size, status: 'submitted'
    }).select('id,title,status,submitted_at').single();
    if (error) { await supabase.storage.from(BUCKET).remove([path]); return fail(error.message, 400); }
    return NextResponse.json({ deliverable: data }, { status: 201 });
  }

  if (action === 'create_project') {
    const denied = staffOnly(); if (denied) return denied;
    const title = String(body.title || '').trim();
    if (!title) return fail('Project title is required.');
    const slug = slugify(title) + '-' + crypto.randomUUID().slice(0,8);
    const project = {
      project_code: 'OBRC-RP-' + new Date().getFullYear() + '-' + crypto.randomUUID().slice(0,6).toUpperCase(),
      slug, title, discipline: String(body.discipline || ''), project_type: String(body.project_type || 'Original Research'),
      summary: String(body.summary || ''), background: String(body.background || ''),
      objectives: Array.isArray(body.objectives) ? body.objectives : [],
      methodology: String(body.methodology || ''), eligibility: String(body.eligibility || ''),
      required_skills: Array.isArray(body.required_skills) ? body.required_skills : [],
      software_required: Array.isArray(body.software_required) ? body.software_required : [],
      deliverables: Array.isArray(body.deliverables) ? body.deliverables : [],
      publication_plan: String(body.publication_plan || ''), authorship_policy: String(body.authorship_policy || ''),
      supervisor_name: String(body.supervisor_name || ''), supervisor_affiliation: String(body.supervisor_affiliation || ''),
      starts_at: body.starts_at || null, target_completion: body.target_completion || null,
      enrollment_opens_at: body.enrollment_opens_at || null, enrollment_closes_at: body.enrollment_closes_at || null,
      status: ['draft','upcoming','open','ongoing'].includes(body.status) ? body.status : 'draft',
      created_by: user!.id, published_at: body.status && body.status !== 'draft' ? new Date().toISOString() : null
    };
    const { data, error } = await supabase.from('research_projects').insert(project).select('*').single();
    if (error) return fail(error.message, 400);
    const roles = Array.isArray(body.roles) ? body.roles : [];
    if (roles.length) {
      const { error: roleError } = await supabase.from('research_project_roles').insert(roles.map((r: any, i: number) => ({
        project_id: data.id, role_title: String(r.role_title || '').trim(), description: String(r.description || ''),
        responsibilities: Array.isArray(r.responsibilities) ? r.responsibilities : [],
        eligibility: String(r.eligibility || ''), required_skills: Array.isArray(r.required_skills) ? r.required_skills : [],
        capacity: Math.max(1, Math.min(100, Number(r.capacity) || 1)), display_order: i
      })).filter((r: any) => r.role_title));
      if (roleError) return fail('Project created, but role creation failed: ' + roleError.message, 400);
    }
    await supabase.from('audit_logs').insert({ actor_id: user!.id, action: 'Created research project', entity_type: 'research_project', entity_id: data.id, details: { title } });
    return NextResponse.json({ project: data }, { status: 201 });
  }

  if (action === 'update_project') {
    const denied = staffOnly(); if (denied) return denied;
    const allowed = ['title','discipline','project_type','summary','background','objectives','methodology','eligibility','required_skills','software_required','deliverables','publication_plan','authorship_policy','supervisor_name','supervisor_affiliation','starts_at','target_completion','enrollment_opens_at','enrollment_closes_at','status'];
    const patch: any = { updated_at: new Date().toISOString() };
    for (const key of allowed) if (body[key] !== undefined) patch[key] = body[key];
    if (patch.status && !['draft','upcoming','open','ongoing','completed','archived','cancelled'].includes(patch.status)) return fail('Invalid project status.');
    if (patch.status && patch.status !== 'draft') patch.published_at = new Date().toISOString();
    const { data, error } = await supabase.from('research_projects').update(patch).eq('id', body.project_id).select('*').single();
    if (error) return fail(error.message, 400);
    return NextResponse.json({ project: data });
  }

  if (action === 'create_role') {
    const denied = staffOnly(); if (denied) return denied;
    const { data, error } = await supabase.from('research_project_roles').insert({
      project_id: body.project_id, role_title: String(body.role_title || '').trim(), description: String(body.description || ''),
      responsibilities: Array.isArray(body.responsibilities) ? body.responsibilities : [],
      eligibility: String(body.eligibility || ''), required_skills: Array.isArray(body.required_skills) ? body.required_skills : [],
      capacity: Math.max(1, Math.min(100, Number(body.capacity) || 1)), is_open: body.is_open !== false
    }).select('*').single();
    if (error) return fail(error.message, 400);
    return NextResponse.json({ role: data }, { status: 201 });
  }

  if (action === 'update_role') {
    const denied = staffOnly(); if (denied) return denied;
    const patch: any = { updated_at: new Date().toISOString() };
    if (body.capacity !== undefined) patch.capacity = Math.max(1, Math.min(100, Number(body.capacity) || 1));
    if (body.is_open !== undefined) patch.is_open = !!body.is_open;
    if (body.role_title !== undefined) patch.role_title = String(body.role_title);
    if (body.description !== undefined) patch.description = String(body.description);
    const { data, error } = await supabase.from('research_project_roles').update(patch).eq('id', body.role_id).select('*').single();
    if (error) return fail(error.message, 400);
    return NextResponse.json({ role: data });
  }

  if (action === 'review_enrollment') {
    const denied = staffOnly(); if (denied) return denied;
    const status = body.status === 'approved' ? 'active' : body.status === 'rejected' ? 'rejected' : body.status === 'removed' ? 'removed' : null;
    if (!status) return fail('Invalid enrollment decision.');
    const patch: any = { status, updated_at: new Date().toISOString() };
    if (status === 'active') { patch.assigned_by = user!.id; patch.assigned_at = new Date().toISOString(); }
    const { data, error } = await supabase.from('research_enrollments').update(patch).eq('id', body.enrollment_id).select('*').single();
    if (error) return fail(error.message, 400);
    await supabase.from('notifications').insert({ recipient_id: data.user_id, title: 'Research project application updated', message: 'Your application status is now ' + status.replaceAll('_',' ') + '.', link: '/research' });
    await supabase.from('research_project_events').insert({ project_id: data.project_id, enrollment_id: data.id, actor_id: user!.id, event_type: 'enrollment_' + status, details: { note: String(body.note || '') } });
    return NextResponse.json({ enrollment: data });
  }

  if (action === 'review_deliverable') {
    const denied = staffOnly(); if (denied) return denied;
    const status = ['under_review','revision_required','accepted'].includes(body.status) ? body.status : null;
    if (!status) return fail('Invalid deliverable review status.');
    const { data, error } = await supabase.from('research_deliverables').update({ status, reviewer_note: String(body.reviewer_note || ''), reviewed_by: user!.id, reviewed_at: new Date().toISOString() }).eq('id', body.deliverable_id).select('*,research_enrollments(user_id,project_id,id)').single();
    if (error) return fail(error.message, 400);
    const enrollment = (data as any).research_enrollments;
    if (status === 'revision_required') await supabase.from('research_enrollments').update({ status: 'revision_required', updated_at: new Date().toISOString() }).eq('id', enrollment.id);
    await supabase.from('notifications').insert({ recipient_id: enrollment.user_id, title: 'Research deliverable reviewed', message: 'Your submission has been marked ' + status.replaceAll('_',' ') + '.', link: '/research' });
    return NextResponse.json({ deliverable: data });
  }

  if (action === 'review_completion') {
    const denied = staffOnly(); if (denied) return denied;
    const status = body.status === 'accepted' ? 'accepted' : body.status === 'revision_required' ? 'revision_required' : null;
    if (!status) return fail('Choose whether to accept the completed assignment or request revisions.');
    const { data, error } = await supabase.from('research_enrollments').update({
      status, completed_at: status === 'accepted' ? new Date().toISOString() : null, updated_at: new Date().toISOString()
    }).eq('id', body.enrollment_id).eq('status','submitted_for_review').select('*').single();
    if (error) return fail(error.message, 400);
    await supabase.from('notifications').insert({ recipient_id: data.user_id, title: 'Research assignment completion reviewed', message: status === 'accepted' ? 'Your assigned research work has been accepted.' : 'Your assigned research work requires revision. Please review the project feedback.', link: '/research' });
    await supabase.from('research_project_events').insert({ project_id: data.project_id, enrollment_id: data.id, actor_id: user!.id, event_type: 'completion_' + status, details: { note: String(body.note || '') } });
    return NextResponse.json({ enrollment: data });
  }

  if (action === 'issue_certificate') {
    const denied = staffOnly(); if (denied) return denied;
    if (!form) return fail('Upload a PDF certificate.');
    const enrollmentId = String(form.get('enrollment_id') || '');
    const certificateTitle = String(form.get('certificate_title') || 'Research Collaboration Certificate');
    const file = form.get('file');
    if (!enrollmentId || !(file instanceof File) || file.type !== 'application/pdf') return fail('A PDF certificate and candidate assignment are required.');
    if (file.size > 15 * 1024 * 1024) return fail('Certificate PDF must be 15 MB or smaller.');
    const { data: enrollment } = await supabase.from('research_enrollments').select('id,user_id,project_id,status').eq('id', enrollmentId).maybeSingle();
    if (!enrollment || !['accepted','completed'].includes(enrollment.status)) return fail('A certificate can only be issued after the candidate’s work has been accepted.', 409);
    const { data: completedProject } = await supabase.from('research_projects').select('status').eq('id', enrollment.project_id).maybeSingle();
    if (completedProject?.status !== 'completed') return fail('Certificates can only be issued after the project has been marked completed by an administrator.', 409);
    const path = 'certificates/' + enrollment.user_id + '/' + enrollment.id + '/' + Date.now() + '-' + safeName(file.name);
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: 'application/pdf', upsert: false });
    if (uploadError) return fail(uploadError.message, 400);
    const certNo = 'OBRC-RC-' + new Date().getFullYear() + '-' + crypto.randomUUID().slice(0,8).toUpperCase();
    const { data, error } = await supabase.from('research_certificates').insert({
      enrollment_id: enrollment.id, user_id: enrollment.user_id, project_id: enrollment.project_id,
      certificate_title: certificateTitle, certificate_number: certNo, storage_path: path, file_name: file.name, issued_by: user!.id
    }).select('*').single();
    if (error) { await supabase.storage.from(BUCKET).remove([path]); return fail(error.message, 400); }
    await supabase.from('notifications').insert({ recipient_id: enrollment.user_id, title: 'OBRC research certificate issued', message: 'Your certificate is now available in your researcher dashboard.', link: '/research?tab=certificates' });
    return NextResponse.json({ certificate: data }, { status: 201 });
  }

  return fail('Unknown research workspace action.', 400);
}

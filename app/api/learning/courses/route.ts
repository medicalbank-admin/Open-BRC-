import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

async function getStaffClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: 'Sign in required.' }, { status: 401 }) };
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!profile || !['admin', 'editor'].includes(profile.role)) {
    return { error: NextResponse.json({ error: 'Administrator access required.' }, { status: 403 }) };
  }
  return { supabase, user };
}

const fields = 'id,slug,title,subtitle,description,category,cover_image_url,instructor_name,instructor_bio,course_level,course_language,estimated_duration,learning_objectives,status,starts_at,registration_deadline,capacity,enrolment_type,passing_score,certificate_enabled,sequential_modules,published_at,created_at,updated_at';

function validate(body: any, partial = false) {
  const required = ['slug','title','description','category','courseLevel','courseLanguage','status','enrolmentType'];
  if (!partial) for (const key of required) if (typeof body[key] !== 'string' || !body[key].trim()) return \`\${key} is required.\`;
  if (body.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug)) return 'Use a URL-safe course slug (lowercase letters, numbers and hyphens).';
  if (body.status && !['draft','forthcoming','active','completed','archived'].includes(body.status)) return 'Invalid course status.';
  if (body.courseLevel && !['Beginner','Intermediate','Advanced','All levels'].includes(body.courseLevel)) return 'Invalid course level.';
  if (body.enrolmentType && !['open','approval','invitation'].includes(body.enrolmentType)) return 'Invalid enrolment type.';
  if (body.passingScore !== undefined && (!Number.isInteger(Number(body.passingScore)) || Number(body.passingScore)<1 || Number(body.passingScore)>100)) return 'Passing score must be between 1 and 100.';
  if (body.capacity !== undefined && body.capacity !== null && body.capacity !== '' && (!Number.isInteger(Number(body.capacity)) || Number(body.capacity)<1)) return 'Capacity must be a positive whole number.';
  if (body.status === 'forthcoming' && !body.startsAt) return 'A start date is required for a forthcoming course.';
  if (body.learningObjectives !== undefined && !Array.isArray(body.learningObjectives)) return 'Learning objectives must be a list.';
  return null;
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let isStaff = false;
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
    isStaff = Boolean(profile && ['admin','editor'].includes(profile.role));
  }
  const url = new URL(request.url);
  let query = supabase.from('learning_courses').select(fields);
  if (!isStaff) query = query.in('status', ['forthcoming','active','completed']);
  if (url.searchParams.get('slug')) query = query.eq('slug', url.searchParams.get('slug')!);
  const { data, error } = await query.order('starts_at', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ courses: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  const auth = await getStaffClient();
  if ('error' in auth) return auth.error;
  try {
    const body = await request.json();
    const issue = validate(body);
    if (issue) return NextResponse.json({ error: issue }, { status: 400 });
    const row = {
      slug: body.slug.trim(), title: body.title.trim(), subtitle: body.subtitle?.trim() || '',
      description: body.description.trim(), category: body.category.trim(), cover_image_url: body.coverImageUrl || null,
      instructor_name: body.instructorName?.trim() || '', instructor_bio: body.instructorBio?.trim() || '',
      course_level: body.courseLevel, course_language: body.courseLanguage.trim(), estimated_duration: body.estimatedDuration?.trim() || '',
      learning_objectives: body.learningObjectives || [], status: body.status, starts_at: body.startsAt || null,
      registration_deadline: body.registrationDeadline || null, capacity: body.capacity ? Number(body.capacity) : null,
      enrolment_type: body.enrolmentType, passing_score: Number(body.passingScore || 70),
      certificate_enabled: body.certificateEnabled !== false, sequential_modules: body.sequentialModules !== false,
      published_at: body.status === 'draft' ? null : new Date().toISOString(), created_by: auth.user.id,
    };
    const { data, error } = await auth.supabase.from('learning_courses').insert(row).select(fields).single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ course: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to create course.' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const auth = await getStaffClient();
  if ('error' in auth) return auth.error;
  try {
    const body = await request.json();
    if (!body.id) return NextResponse.json({ error: 'Course ID is required.' }, { status: 400 });
    const issue = validate(body, true);
    if (issue) return NextResponse.json({ error: issue }, { status: 400 });
    const map: Record<string,string> = {
      slug:'slug', title:'title', subtitle:'subtitle', description:'description', category:'category',
      coverImageUrl:'cover_image_url', instructorName:'instructor_name', instructorBio:'instructor_bio',
      courseLevel:'course_level', courseLanguage:'course_language', estimatedDuration:'estimated_duration',
      learningObjectives:'learning_objectives', status:'status', startsAt:'starts_at',
      registrationDeadline:'registration_deadline', capacity:'capacity', enrolmentType:'enrolment_type',
      passingScore:'passing_score', certificateEnabled:'certificate_enabled', sequentialModules:'sequential_modules',
    };
    const row: Record<string,any> = { updated_at: new Date().toISOString() };
    for (const [key,column] of Object.entries(map)) if (body[key] !== undefined) row[column] = body[key];
    if (body.capacity !== undefined) row.capacity = body.capacity === '' || body.capacity === null ? null : Number(body.capacity);
    if (body.passingScore !== undefined) row.passing_score = Number(body.passingScore);
    if (body.status && body.status !== 'draft') row.published_at = new Date().toISOString();
    const { data, error } = await auth.supabase.from('learning_courses').update(row).eq('id', body.id).select(fields).single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (body.status === 'active') {
      const eligibleStatuses = data.enrolment_type === 'approval' ? ['approved'] : data.enrolment_type === 'open' ? ['pre_registered','approved'] : [];
      if (eligibleStatuses.length) {
        const { data: pending } = await auth.supabase.from('learning_preregistrations').select('id,user_id').eq('course_id', body.id).in('status',eligibleStatuses).order('created_at',{ascending:true});
        const { count } = await auth.supabase.from('learning_enrollments').select('id',{count:'exact',head:true}).eq('course_id',body.id).eq('status','enrolled');
        const remaining = data.capacity ? Math.max(0,data.capacity-(count||0)) : Number.MAX_SAFE_INTEGER;
        const selected = (pending||[]).slice(0,remaining);
        if (selected.length) {
          const rows = selected.map((item: any) => ({ course_id: body.id, user_id: item.user_id, status: 'enrolled' }));
          const { error: enrolError } = await auth.supabase.from('learning_enrollments').upsert(rows, { onConflict: 'course_id,user_id', ignoreDuplicates: true });
          if (enrolError) return NextResponse.json({ error: 'Course activated, but pre-registrations could not be converted: ' + enrolError.message }, { status: 500 });
          const ids = selected.map((item:any)=>item.id);
          const { error: updateError } = await auth.supabase.from('learning_preregistrations').update({ status: 'converted', updated_at: new Date().toISOString() }).in('id',ids);
          if (updateError) return NextResponse.json({ error: 'Course activated, but registration statuses need attention: ' + updateError.message }, { status: 500 });
        }
      }
    }
    return NextResponse.json({ course: data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to update course.' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = await getStaffClient();
  if ('error' in auth) return auth.error;
  const { id } = await request.json();
  if (!id) return NextResponse.json({ error: 'Course ID is required.' }, { status: 400 });
  const { data: course } = await auth.supabase.from('learning_courses').select('status,enrolment_type,capacity').eq('id', id).maybeSingle();
  if (!course) return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  if (course.status !== 'draft') return NextResponse.json({ error: 'Only draft courses can be deleted. Archive other courses to preserve learner records.' }, { status: 409 });
  const { error } = await auth.supabase.from('learning_courses').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}

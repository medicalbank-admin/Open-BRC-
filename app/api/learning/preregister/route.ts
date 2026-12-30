import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in with your existing OBRC account to register.' }, { status: 401 });
  try {
    const { courseId } = await request.json();
    if (!courseId) return NextResponse.json({ error: 'Course is required.' }, { status: 400 });
    const { data: course, error: courseError } = await supabase.from('learning_courses').select('id,status,enrolment_type,registration_deadline,capacity').eq('id', courseId).maybeSingle();
    if (courseError || !course) return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
    if (course.registration_deadline && new Date(course.registration_deadline).getTime() < Date.now()) return NextResponse.json({ error: 'Registration for this course has closed.' }, { status: 409 });
    if (course.status === 'forthcoming') {
      if (!['open','approval'].includes(course.enrolment_type)) return NextResponse.json({ error: 'This course is invitation-only. Please contact OBRC.' }, { status: 403 });
      const { data: existing } = await supabase.from('learning_preregistrations').select('id,status').eq('course_id',course.id).eq('user_id',user.id).maybeSingle();
      if (existing) return NextResponse.json({ registration: existing, message: 'You are already registered for this forthcoming course.' });
      const { data, error } = await supabase.from('learning_preregistrations').insert({ course_id: course.id, user_id: user.id, status: 'pre_registered' }).select('id,status').single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ registration: data, message: 'Your pre-registration has been received.' });
    }
    if (course.status === 'active') {
      if (course.enrolment_type === 'approval') {
        const { data: existingRequest } = await supabase.from('learning_preregistrations').select('id,status').eq('course_id',course.id).eq('user_id',user.id).maybeSingle();
        if (existingRequest) return NextResponse.json({ registration: existingRequest, message: 'Your enrolment request is already recorded.' });
        const { data: requestRow, error: requestError } = await supabase.from('learning_preregistrations').insert({course_id:course.id,user_id:user.id,status:'pre_registered'}).select('id,status').single();
        if (requestError) return NextResponse.json({error:requestError.message},{status:400});
        return NextResponse.json({registration:requestRow,message:'Your enrolment request has been sent for administrator approval.'});
      }
      if (course.enrolment_type !== 'open') return NextResponse.json({ error: 'This course is invitation-only. Please contact OBRC.' }, { status: 403 });
      if (course.capacity) {
        const { count } = await supabase.from('learning_enrollments').select('id', { count: 'exact', head: true }).eq('course_id', course.id).eq('status','enrolled');
        if ((count || 0) >= course.capacity) return NextResponse.json({ error: 'This course has reached its enrolment capacity.' }, { status: 409 });
      }
      const { data: existing } = await supabase.from('learning_enrollments').select('id,status').eq('course_id',course.id).eq('user_id',user.id).maybeSingle();
      if (existing) return NextResponse.json({ enrollment: existing, message: 'You are already enrolled. You can continue learning.' });
      const { data, error } = await supabase.from('learning_enrollments').insert({ course_id: course.id, user_id: user.id, status: 'enrolled' }).select('id,status').single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ enrollment: data, message: 'You are enrolled. You can start learning now.' });
    }
    return NextResponse.json({ error: 'This course is not currently accepting registrations.' }, { status: 409 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to register for this course.' }, { status: 400 });
  }
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const [{ data: registrations }, { data: enrollments }, { data: certificates }] = await Promise.all([
    supabase.from('learning_preregistrations').select('id,course_id,status,created_at,learning_courses(id,slug,title,status,starts_at)').eq('user_id', user.id).order('created_at',{ascending:false}),
    supabase.from('learning_enrollments').select('id,course_id,status,enrolled_at,completed_at,learning_courses(id,slug,title,status,starts_at)').eq('user_id', user.id).order('enrolled_at',{ascending:false}),
    supabase.from('learning_certificates').select('id,course_id,certificate_number,issued_at,learning_courses(title,slug)').eq('user_id',user.id).is('revoked_at',null).order('issued_at',{ascending:false}),
  ]);
  return NextResponse.json({ registrations: registrations || [], enrollments: enrollments || [], certificates: certificates || [] }, { headers: { 'Cache-Control': 'no-store' } });
}

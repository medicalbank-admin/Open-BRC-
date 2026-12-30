import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';
export async function GET(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Sign in required.'},{status:401});
 const {data:profile}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();
 if(!profile||!['admin','editor'].includes(profile.role))return NextResponse.json({error:'Staff access required.'},{status:403});
 const admin=createAdminClient();const courseId=new URL(request.url).searchParams.get('courseId');
 const [{data:courses,error:cError},{data:enrollments,error:eError},{data:registrations,error:rError},{data:modules,error:mError},{data:progress,error:pError},{data:attempts,error:aError},{data:certificates,error:certError}]=await Promise.all([
  admin.from('learning_courses').select('id,title,slug,status,certificate_enabled').order('created_at',{ascending:false}),
  admin.from('learning_enrollments').select('id,course_id,user_id,status,enrolled_at,completed_at').order('enrolled_at',{ascending:false}),
  admin.from('learning_preregistrations').select('id,course_id,user_id,status,created_at'),
  admin.from('learning_modules').select('id,course_id,title,is_published,module_order').eq('is_published',true).order('module_order',{ascending:true}),
  admin.from('learning_progress').select('enrollment_id,lesson_id,module_id,video_completed,summary_viewed,assessment_passed'),
  admin.from('learning_assessment_attempts').select('enrollment_id,module_id,score,passed,attempted_at').order('attempted_at',{ascending:false}),
  admin.from('learning_certificates').select('id,course_id,user_id,certificate_number,issued_at').is('revoked_at',null),
 ]);
 const err=[cError,eError,rError,mError,pError,aError,certError].find(Boolean);if(err)return NextResponse.json({error:err.message},{status:400});
 const selectedCourses=(courses||[]).filter(c=>!courseId||c.id===courseId);const ids=new Set(selectedCourses.map(c=>c.id));
 const selectedEnrollments=(enrollments||[]).filter(e=>ids.has(e.course_id));const userIds=[...new Set(selectedEnrollments.map(e=>e.user_id))];
 const {data:profiles, error:profileError}=userIds.length?await admin.from('profiles').select('id,full_name,affiliation').in('id',userIds):{data:[],error:null};
 if(profileError)return NextResponse.json({error:profileError.message},{status:400});
 const profileMap=new Map((profiles||[]).map(p=>[p.id,p]));const moduleMap=new Map((modules||[]).map(m=>[m.id,m]));
 const learners=selectedEnrollments.map(e=>{
  const courseModules=(modules||[]).filter(m=>m.course_id===e.course_id);const moduleIds=courseModules.map(m=>m.id);
  const learnerProgress=(progress||[]).filter(p=>p.enrollment_id===e.id);const learnerAttempts=(attempts||[]).filter(a=>a.enrollment_id===e.id);
  const passed=new Set(learnerAttempts.filter(a=>a.passed).map(a=>a.module_id));const latestByModule=new Map<string,any>();
  for(const a of learnerAttempts){if(!latestByModule.has(a.module_id))latestByModule.set(a.module_id,a)}
  const lessonsDone=learnerProgress.filter(p=>p.video_completed&&p.summary_viewed).length;
  const avg=learnerAttempts.length?Math.round(learnerAttempts.reduce((s,a)=>s+Number(a.score||0),0)/learnerAttempts.length):null;
  const certificate=(certificates||[]).find(c=>c.course_id===e.course_id&&c.user_id===e.user_id);
  return {enrollmentId:e.id,courseId:e.course_id,userId:e.user_id,learner:profileMap.get(e.user_id)||null,status:e.status,enrolledAt:e.enrolled_at,completedAt:e.completed_at,moduleCount:moduleIds.length,modulesPassed:moduleIds.filter(id=>passed.has(id)).length,lessonsCompleted:lessonsDone,assessmentAttempts:learnerAttempts.length,averageScore:avg,lastAttemptAt:learnerAttempts[0]?.attempted_at||null,certificate:certificate||null,moduleResults:courseModules.map(m=>({moduleId:m.id,title:m.title,passed:passed.has(m.id),latestScore:latestByModule.get(m.id)?.score??null,attempts:learnerAttempts.filter(a=>a.module_id===m.id).length}))};
 });
 const courseStats=selectedCourses.map(c=>{const es=selectedEnrollments.filter(e=>e.course_id===c.id);const ls=learners.filter(l=>l.courseId===c.id);const pre=(registrations||[]).filter(r=>r.course_id===c.id);return {id:c.id,title:c.title,slug:c.slug,status:c.status,certificateEnabled:c.certificate_enabled,enrolled:es.length,completed:es.filter(e=>e.status==='completed').length,active:es.filter(e=>e.status==='enrolled').length,preRegistered:pre.filter(r=>r.status==='pre_registered').length,approved:pre.filter(r=>r.status==='approved').length,certificates:(certificates||[]).filter(x=>x.course_id===c.id).length,averageScore:(()=>{const scores=ls.map(x=>x.averageScore).filter((x):x is number=>x!==null);return scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length):null})()}});
 return NextResponse.json({courses:courseStats,learners,totals:{courses:selectedCourses.length,enrolled:selectedEnrollments.length,completed:selectedEnrollments.filter(e=>e.status==='completed').length,active:selectedEnrollments.filter(e=>e.status==='enrolled').length,preRegistrations:(registrations||[]).filter(r=>ids.has(r.course_id)&&r.status==='pre_registered').length,certificates:(certificates||[]).filter(c=>ids.has(c.course_id)).length}},{headers:{'Cache-Control':'no-store'}});
}

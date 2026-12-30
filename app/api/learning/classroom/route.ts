import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';
export async function GET(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Sign in to access your course.'},{status:401});
 const courseId=new URL(request.url).searchParams.get('courseId');if(!courseId)return NextResponse.json({error:'Course ID is required.'},{status:400});
 const {data:enrollment}=await supabase.from('learning_enrollments').select('id,status,course_id').eq('course_id',courseId).eq('user_id',user.id).in('status',['enrolled','completed']).maybeSingle();
 if(!enrollment)return NextResponse.json({error:'You must be enrolled to access this course.'},{status:403});
 const [{data:course},{data:modules},{data:progress},{data:attempts}]=await Promise.all([
  supabase.from('learning_courses').select('id,slug,title,description,passing_score,sequential_modules,certificate_enabled,status').eq('id',courseId).maybeSingle(),
  supabase.from('learning_modules').select('id,title,description,module_order,is_published,learning_lessons(id,title,video_url,video_duration_seconds,summary,key_points,lesson_order,is_published)').eq('course_id',courseId).eq('is_published',true).order('module_order',{ascending:true}),
  supabase.from('learning_progress').select('id,lesson_id,module_id,video_completed,summary_viewed,assessment_passed,completed_at').eq('enrollment_id',enrollment.id),
  supabase.from('learning_assessment_attempts').select('id,module_id,score,passed,attempted_at').eq('enrollment_id',enrollment.id).order('attempted_at',{ascending:false})
 ]);
 if(!course)return NextResponse.json({error:'Course not found.'},{status:404});
 const moduleIds=(modules||[]).map((m:any)=>m.id);
 const admin=createAdminClient();
 const {data:questions}=moduleIds.length?await admin.from('learning_questions').select('id,module_id,question_text,question_type,options,question_order').in('module_id',moduleIds).order('question_order',{ascending:true}):{data:[] as any[]};
 const passed=new Set((attempts||[]).filter(x=>x.passed).map(x=>x.module_id));
 const all=(modules||[]).map((m:any)=>{const lessons=(m.learning_lessons||[]).filter((l:any)=>l.is_published).sort((a:any,b:any)=>a.lesson_order-b.lesson_order);return {...m,learning_lessons:lessons,questions:(questions||[]).filter((q:any)=>q.module_id===m.id),passed:passed.has(m.id)}});
 const unlocked=new Set<string>();let canContinue=true;
 for(const m of all){if(!canContinue)break;unlocked.add(m.id);canContinue=!course.sequential_modules||passed.has(m.id)}
 const visible=all.map(m=>({...m,unlocked:unlocked.has(m.id),learning_lessons:unlocked.has(m.id)?m.learning_lessons:[],questions:unlocked.has(m.id)?m.questions:[]}));
 return NextResponse.json({course,enrollment,modules:visible,progress:progress||[],attempts:attempts||[]},{headers:{'Cache-Control':'no-store'}});
}

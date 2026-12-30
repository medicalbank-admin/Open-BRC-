import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Sign in required.'},{status:401});
 const admin=createAdminClient();
 const b=await request.json();if(!b.lessonId||!['video','summary'].includes(b.action))return NextResponse.json({error:'Lesson and progress action are required.'},{status:400});
 const {data:lesson}=await admin.from('learning_lessons').select('id,module_id,learning_modules!inner(course_id,is_published)').eq('id',b.lessonId).eq('is_published',true).maybeSingle();
 if(!lesson)return NextResponse.json({error:'Lesson not found.'},{status:404});
 const courseId=(lesson.learning_modules as any).course_id;
 const {data:enrollment}=await admin.from('learning_enrollments').select('id').eq('course_id',courseId).eq('user_id',user.id).in('status',['enrolled','completed']).maybeSingle();
 if(!enrollment)return NextResponse.json({error:'You are not enrolled in this course.'},{status:403});
 const {data:existing}=await admin.from('learning_progress').select('id,video_completed,summary_viewed').eq('enrollment_id',enrollment.id).eq('lesson_id',lesson.id).maybeSingle();
 const video=b.action==='video'?(Boolean(b.completed)||Boolean(existing?.video_completed)):Boolean(existing?.video_completed);
 const summary=b.action==='summary'?(Boolean(b.completed)||Boolean(existing?.summary_viewed)):Boolean(existing?.summary_viewed);
 const {data,error}=await admin.from('learning_progress').upsert({enrollment_id:enrollment.id,lesson_id:lesson.id,module_id:lesson.module_id,video_completed:video,summary_viewed:summary,updated_at:new Date().toISOString(),completed_at:video&&summary?new Date().toISOString():null},{onConflict:'enrollment_id,lesson_id'}).select().single();
 if(error)return NextResponse.json({error:error.message},{status:400});
 return NextResponse.json({progress:data});
}

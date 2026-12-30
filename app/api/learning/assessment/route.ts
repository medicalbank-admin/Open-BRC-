import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';
function normalise(v:any){return (Array.isArray(v)?v:[v]).filter(x=>typeof x==='string').sort()}
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Sign in required.'},{status:401});
 const admin=createAdminClient();
 const b=await request.json();if(!b.moduleId||!b.answers||typeof b.answers!=='object')return NextResponse.json({error:'Module and answers are required.'},{status:400});
 const {data:module}=await admin.from('learning_modules').select('id,course_id,module_order,is_published').eq('id',b.moduleId).eq('is_published',true).maybeSingle();
 if(!module)return NextResponse.json({error:'Module not found.'},{status:404});
 const [{data:course},{data:enrollment},{data:questions},{data:lessons},{data:progress},{data:modules}]=await Promise.all([
  admin.from('learning_courses').select('id,passing_score,sequential_modules,certificate_enabled').eq('id',module.course_id).maybeSingle(),
  admin.from('learning_enrollments').select('id').eq('course_id',module.course_id).eq('user_id',user.id).eq('status','enrolled').maybeSingle(),
  admin.from('learning_questions').select('id,question_text,question_type,options,correct_answers,explanation,question_order').eq('module_id',module.id).order('question_order',{ascending:true}),
  admin.from('learning_lessons').select('id').eq('module_id',module.id).eq('is_published',true),
  admin.from('learning_progress').select('lesson_id,video_completed,summary_viewed').eq('module_id',module.id),
  admin.from('learning_modules').select('id,module_order,is_published').eq('course_id',module.course_id).eq('is_published',true).order('module_order',{ascending:true})
 ]);
 if(!enrollment)return NextResponse.json({error:'You are not enrolled in this course.'},{status:403});
 if(course?.sequential_modules){const prior=(modules||[]).filter(x=>x.module_order<module.module_order);if(prior.length){const {data:passed}=await admin.from('learning_assessment_attempts').select('module_id').eq('enrollment_id',enrollment.id).eq('passed',true).in('module_id',prior.map(x=>x.id));const passedIds=new Set((passed||[]).map(x=>x.module_id));if(prior.some(x=>!passedIds.has(x.id)))return NextResponse.json({error:'Complete the previous module assessment before attempting this one.'},{status:403})}}
 const done=new Map((progress||[]).map(x=>[x.lesson_id,Boolean(x.video_completed&&x.summary_viewed)]));
 if((lessons||[]).some(l=>!done.get(l.id)))return NextResponse.json({error:'Watch every video and review every lesson summary before taking this module test.'},{status:409});
 if(!questions?.length)return NextResponse.json({error:'This module does not have any assessment questions yet.'},{status:409});
 let correct=0;const feedback=questions.map(q=>{const expected=normalise(q.correct_answers);const supplied=normalise(b.answers[q.id]??[]);const isCorrect=expected.length===supplied.length&&expected.every((x:string,i:number)=>x===supplied[i]);if(isCorrect)correct++;return {questionId:q.id,question:q.question_text,correct:isCorrect,explanation:q.explanation,correctAnswers:q.correct_answers}});
 const score=Math.round((correct/questions.length)*10000)/100;const passed=score>=(course?.passing_score||70);
 const {data:attempt,error}=await admin.from('learning_assessment_attempts').insert({enrollment_id:enrollment.id,module_id:module.id,answers:b.answers,score,passed}).select('id,score,passed,attempted_at').single();
 if(error)return NextResponse.json({error:error.message},{status:400});
 if(passed){
  const {data:lessonRows}=await admin.from('learning_lessons').select('id').eq('module_id',module.id).eq('is_published',true);
  for(const l of lessonRows||[]){await admin.from('learning_progress').upsert({enrollment_id:enrollment.id,lesson_id:l.id,module_id:module.id,video_completed:true,summary_viewed:true,assessment_passed:true,updated_at:new Date().toISOString(),completed_at:new Date().toISOString()},{onConflict:'enrollment_id,lesson_id'})}
 }
 let courseCompleted=false;let certificate=null;
 if(passed&&course){
  const {data:allModules}=await admin.from('learning_modules').select('id').eq('course_id',module.course_id).eq('is_published',true);
  const moduleIds=(allModules||[]).map(x=>x.id);
  if(moduleIds.length){
   const {data:passedRows}=await admin.from('learning_assessment_attempts').select('module_id').eq('enrollment_id',enrollment.id).eq('passed',true).in('module_id',moduleIds);
   const passedIds=new Set((passedRows||[]).map(x=>x.module_id));
   courseCompleted=moduleIds.every(id=>passedIds.has(id));
  }
  if(courseCompleted){
   const now=new Date().toISOString();
   await admin.from('learning_enrollments').update({status:'completed',completed_at:now}).eq('id',enrollment.id);
   if((course as any).certificate_enabled!==false){
    const certificateNumber='OBRC-LC-'+new Date().getUTCFullYear()+'-'+crypto.randomUUID().replace(/-/g,'').slice(0,12).toUpperCase();
    const {data:issued}=await admin.from('learning_certificates').upsert({course_id:module.course_id,user_id:user.id,certificate_number:certificateNumber},{onConflict:'course_id,user_id',ignoreDuplicates:true}).select('id,certificate_number,issued_at').maybeSingle();
    if(issued)certificate=issued;
    else {const {data:existingCertificate}=await admin.from('learning_certificates').select('id,certificate_number,issued_at').eq('course_id',module.course_id).eq('user_id',user.id).maybeSingle();certificate=existingCertificate;}
   }
  }
 }
 return NextResponse.json({attempt,correct,total:questions.length,feedback,passed,nextModuleUnlocked:passed,courseCompleted,certificate},{headers:{'Cache-Control':'no-store'}});
}

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

async function staff(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return {error:NextResponse.json({error:'Sign in required.'},{status:401})};
 const {data:profile}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();
 if(!profile||!['admin','editor'].includes(profile.role))return {error:NextResponse.json({error:'Staff access required.'},{status:403})};
 return {supabase};
}
export async function GET(request:Request){
 const auth=await staff();if('error'in auth)return auth.error;
 const courseId=new URL(request.url).searchParams.get('courseId');
 if(!courseId)return NextResponse.json({error:'Course ID is required.'},{status:400});
 const {data:modules,error}=await auth.supabase.from('learning_modules').select('id,course_id,title,description,module_order,is_published,learning_lessons(id,module_id,title,video_url,video_duration_seconds,summary,key_points,resources,lesson_order,is_published)').eq('course_id',courseId).order('module_order',{ascending:true});
 if(error)return NextResponse.json({error:error.message},{status:400});
 const moduleIds=(modules||[]).map((m:any)=>m.id);
 const {data:questions,error:qError}=moduleIds.length?await auth.supabase.from('learning_questions').select('id,module_id,question_text,question_type,options,correct_answers,explanation,question_order').in('module_id',moduleIds).order('question_order',{ascending:true}):{data:[],error:null};
 if(qError)return NextResponse.json({error:qError.message},{status:400});
 const enriched=(modules||[]).map((m:any)=>({...m,learning_lessons:(m.learning_lessons||[]).sort((a:any,b:any)=>a.lesson_order-b.lesson_order),questions:(questions||[]).filter((q:any)=>q.module_id===m.id)}));
 return NextResponse.json({modules:enriched},{headers:{'Cache-Control':'no-store'}});
}
export async function POST(request:Request){
 const auth=await staff();if('error'in auth)return auth.error;
 try{
 const b=await request.json();let data,error;
 if(b.type==='module'){
  if(!b.courseId||!b.title?.trim())return NextResponse.json({error:'Course and module title are required.'},{status:400});
  const {count}=await auth.supabase.from('learning_modules').select('id',{count:'exact',head:true}).eq('course_id',b.courseId);
  ({data,error}=await auth.supabase.from('learning_modules').insert({course_id:b.courseId,title:b.title.trim(),description:b.description||'',module_order:(count||0)+1,is_published:Boolean(b.isPublished)}).select().single());
 }else if(b.type==='lesson'){
  if(!b.moduleId||!b.title?.trim())return NextResponse.json({error:'Module and lesson title are required.'},{status:400});
  const {count}=await auth.supabase.from('learning_lessons').select('id',{count:'exact',head:true}).eq('module_id',b.moduleId);
  ({data,error}=await auth.supabase.from('learning_lessons').insert({module_id:b.moduleId,title:b.title.trim(),video_url:b.videoUrl||null,video_duration_seconds:b.videoDuration?Number(b.videoDuration):null,summary:b.summary||'',key_points:Array.isArray(b.keyPoints)?b.keyPoints:[],lesson_order:(count||0)+1,is_published:Boolean(b.isPublished)}).select().single());
 }else if(b.type==='question'){
  if(!b.moduleId||!b.questionText?.trim()||!Array.isArray(b.options)||b.options.length<2||!Array.isArray(b.correctAnswers)||!b.correctAnswers.length)return NextResponse.json({error:'Question, at least two options and a correct answer are required.'},{status:400});
  const {count}=await auth.supabase.from('learning_questions').select('id',{count:'exact',head:true}).eq('module_id',b.moduleId);
  ({data,error}=await auth.supabase.from('learning_questions').insert({module_id:b.moduleId,question_text:b.questionText.trim(),question_type:b.questionType||'single_select',options:b.options,correct_answers:b.correctAnswers,explanation:b.explanation||'',question_order:(count||0)+1}).select('id,module_id,question_text,question_type,options,explanation,question_order').single());
 }else return NextResponse.json({error:'Unknown curriculum item type.'},{status:400});
 if(error)return NextResponse.json({error:error.message},{status:400});
 return NextResponse.json({item:data},{status:201});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Unable to save curriculum item.'},{status:400})}
}
export async function PATCH(request:Request){
 const auth=await staff();if('error'in auth)return auth.error;
 const b=await request.json();if(!b.id||!['module','lesson','question'].includes(b.type))return NextResponse.json({error:'Item ID and type are required.'},{status:400});
 let table='learning_modules',row:any={};
 if(b.type==='module'){row={title:b.title,description:b.description,is_published:Boolean(b.isPublished),updated_at:new Date().toISOString()};}
 if(b.type==='lesson'){table='learning_lessons';row={title:b.title,video_url:b.videoUrl||null,video_duration_seconds:b.videoDuration?Number(b.videoDuration):null,summary:b.summary||'',key_points:b.keyPoints||[],is_published:Boolean(b.isPublished),updated_at:new Date().toISOString()};}
 if(b.type==='question'){table='learning_questions';row={question_text:b.questionText,question_type:b.questionType,options:b.options,correct_answers:b.correctAnswers,explanation:b.explanation||''};}
 const {data,error}=await auth.supabase.from(table).update(row).eq('id',b.id).select().single();
 if(error)return NextResponse.json({error:error.message},{status:400});
 return NextResponse.json({item:data});
}
export async function DELETE(request:Request){
 const auth=await staff();if('error'in auth)return auth.error;
 const {id,type}=await request.json();const table=type==='module'?'learning_modules':type==='lesson'?'learning_lessons':type==='question'?'learning_questions':null;
 if(!id||!table)return NextResponse.json({error:'Valid item ID and type are required.'},{status:400});
 const {error}=await auth.supabase.from(table).delete().eq('id',id);
 if(error)return NextResponse.json({error:error.message},{status:400});
 return NextResponse.json({success:true});
}

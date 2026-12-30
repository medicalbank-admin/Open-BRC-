import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

async function staff() {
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
 let q=auth.supabase.from('learning_preregistrations').select('id,course_id,user_id,status,note,created_at,updated_at,learning_courses(title,slug,status)').order('created_at',{ascending:false});
 if(courseId)q=q.eq('course_id',courseId);
 const {data,error}=await q;
 if(error)return NextResponse.json({error:error.message},{status:400});
 const ids=[...new Set((data||[]).map((x:any)=>x.user_id))];
 const {data:profiles}=ids.length?await auth.supabase.from('profiles').select('id,full_name,affiliation').in('id',ids):{data:[] as any[]};
 const byId=new Map((profiles||[]).map((p:any)=>[p.id,p]));
 return NextResponse.json({registrations:(data||[]).map((x:any)=>({...x,learner:byId.get(x.user_id)||null}))},{headers:{'Cache-Control':'no-store'}});
}
export async function PATCH(request:Request){
 const auth=await staff();if('error'in auth)return auth.error;
 const body=await request.json();
 if(!body.id||!['approved','rejected','cancelled'].includes(body.status))return NextResponse.json({error:'Registration ID and a valid status are required.'},{status:400});
 const {data:current,error:readError}=await auth.supabase.from('learning_preregistrations').select('id,course_id,user_id,status,learning_courses(status,capacity)').eq('id',body.id).maybeSingle();
 if(readError||!current)return NextResponse.json({error:readError?.message||'Registration not found.'},{status:404});
 const {data,error}=await auth.supabase.from('learning_preregistrations').update({status:body.status,note:typeof body.note==='string'?body.note:null,updated_at:new Date().toISOString()}).eq('id',body.id).select('id,status').single();
 if(error)return NextResponse.json({error:error.message},{status:400});
 if(body.status==='approved' && (current.learning_courses as any)?.status==='active'){
   const capacity=(current.learning_courses as any)?.capacity;
   if(capacity){
     const {count}=await auth.supabase.from('learning_enrollments').select('id',{count:'exact',head:true}).eq('course_id',current.course_id).eq('status','enrolled');
     if((count||0)>=capacity)return NextResponse.json({error:'The course has reached capacity. The request remains approved but could not be enrolled.'},{status:409});
   }
   const {error:enrolError}=await auth.supabase.from('learning_enrollments').upsert({course_id:current.course_id,user_id:current.user_id,status:'enrolled'},{onConflict:'course_id,user_id',ignoreDuplicates:true});
   if(enrolError)return NextResponse.json({error:'Approved, but enrolment could not be created: '+enrolError.message},{status:500});
   const {data:converted,error:convertError}=await auth.supabase.from('learning_preregistrations').update({status:'converted',updated_at:new Date().toISOString()}).eq('id',body.id).select('id,status').single();
   if(convertError)return NextResponse.json({error:convertError.message},{status:500});
   return NextResponse.json({registration:converted});
 }
 return NextResponse.json({registration:data});
}

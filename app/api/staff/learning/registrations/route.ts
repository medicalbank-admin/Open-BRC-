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
 const {data,error}=await auth.supabase.from('learning_preregistrations').update({status:body.status,note:typeof body.note==='string'?body.note:null,updated_at:new Date().toISOString()}).eq('id',body.id).select('id,status').single();
 if(error)return NextResponse.json({error:error.message},{status:400});
 return NextResponse.json({registration:data});
}

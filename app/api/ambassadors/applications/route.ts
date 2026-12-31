import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';

export async function GET(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Sign in required.'},{status:401});
 const {data,error}=await supabase.from('ambassador_applications').select('*').eq('applicant_id',user.id).order('updated_at',{ascending:false});
 if(error)return NextResponse.json({error:error.message},{status:400});
 return NextResponse.json({applications:data||[]},{headers:{'Cache-Control':'no-store'}});
}

export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Sign in required.'},{status:401});
 try{
  const body=await request.json();const data=body.data;
  if(!data||typeof data.fullName!=='string'||!data.fullName.trim())return NextResponse.json({error:'Full name is required.'},{status:400});
  if(typeof data.position!=='string'||!data.position.trim())return NextResponse.json({error:'Professional designation is required.'},{status:400});
  if(typeof data.region!=='string'||!data.region.trim())return NextResponse.json({error:'Region or city is required.'},{status:400});
  if(!['student','research','regional','institutional'].includes(data.ambassadorType))return NextResponse.json({error:'Select a valid ambassador category.'},{status:400});
  const submitNow=Boolean(body.submitNow);
  const existingId=typeof body.existingId==='string'?body.existingId:null;
  let existing:any=null;
  if(existingId){
   const {data:found,error}=await supabase.from('ambassador_applications').select('id,application_code,workflow_status').eq('applicant_id',user.id).or(`id.eq.${existingId},application_code.eq.${existingId}`).maybeSingle();
   if(error)return NextResponse.json({error:error.message},{status:400});
   existing=found;
   if(!existing||existing.workflow_status!=='Draft')return NextResponse.json({error:'Only your own draft application can be edited.'},{status:409});
  }
  const code=existing?.application_code||(submitNow?`OBRC-AMB-${new Date().getFullYear()}-${Math.random().toString(36).slice(2,6).toUpperCase()}`:`DRAFT-AMB-${crypto.randomUUID().slice(0,8)}`);
  const row={applicant_id:user.id,institution:data.affiliation||'',motivation:data.motivation||'',status:submitNow?'pending':'pending',application_code:code,application_data:data,workflow_status:submitNow?'Submitted':'Draft',submitted_at:submitNow?new Date().toISOString():null,updated_at:new Date().toISOString()};
  const result=existing
   ? await supabase.from('ambassador_applications').update(row).eq('id',existing.id).select('*').single()
   : await supabase.from('ambassador_applications').insert(row).select('*').single();
  if(result.error)return NextResponse.json({error:result.error.message},{status:400});
  return NextResponse.json({application:result.data},{status:existing?200:201});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Unable to save application.'},{status:400});}
}

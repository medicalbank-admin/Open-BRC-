import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';
export async function GET(_request:Request,{params}:{params:Promise<{number:string}>}){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:'Sign in to view this certificate.'},{status:401});
 const {number}=await params;if(!number)return NextResponse.json({error:'Certificate number is required.'},{status:400});
 const admin=createAdminClient();
 const {data:certificate,error}=await admin.from('learning_certificates').select('id,course_id,user_id,certificate_number,issued_at,revoked_at').eq('certificate_number',number).eq('user_id',user.id).maybeSingle();
 if(error||!certificate||certificate.revoked_at)return NextResponse.json({error:'Certificate not found or no longer valid.'},{status:404});
 const [{data:course},{data:profile}]=await Promise.all([
  admin.from('learning_courses').select('id,title,description,instructor_name').eq('id',certificate.course_id).maybeSingle(),
  admin.from('profiles').select('full_name').eq('id',user.id).maybeSingle(),
 ]);
 return NextResponse.json({certificate,course,recipientName:profile?.full_name||user.user_metadata?.full_name||user.email||'OBRC Learner'},{headers:{'Cache-Control':'no-store'}});
}

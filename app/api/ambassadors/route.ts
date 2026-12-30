import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
export async function GET(){
 const supabase=await createClient();
 const {data,error}=await supabase.from('ambassador_profiles').select('*').eq('published',true).eq('active',true).order('display_order').order('display_name');
 if(error)return NextResponse.json({error:error.message},{status:400});
 return NextResponse.json({ambassadors:data||[]},{headers:{'Cache-Control':'no-store'}});
}

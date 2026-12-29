import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('governance_profiles')
    .select('id,slug,full_name,role_type,institution,department,country,term_start,term_end,photo_url,photo_alt,bio,statement,public_links,published,display_order')
    .eq('published', true)
    .order('display_order')
    .order('full_name');
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ profiles: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
}

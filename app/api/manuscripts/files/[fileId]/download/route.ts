import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(_request: Request, context: { params: Promise<{ fileId: string }> }) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const { fileId } = await context.params;
  const { data: file, error } = await supabase
    .from('manuscript_files')
    .select('id, bucket_id, object_path, original_filename')
    .eq('id', fileId)
    .single();

  if (error || !file) return NextResponse.json({ error: 'File not found or access denied.' }, { status: 404 });

  const { data: signed, error: signError } = await supabase.storage
    .from(file.bucket_id)
    .createSignedUrl(file.object_path, 60, { download: file.original_filename });

  if (signError || !signed?.signedUrl) {
    return NextResponse.json({ error: 'A secure download link could not be created.' }, { status: 400 });
  }
  return NextResponse.redirect(signed.signedUrl);
}

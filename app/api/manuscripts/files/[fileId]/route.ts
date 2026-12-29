import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function DELETE(_request: Request, context: { params: Promise<{ fileId: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { fileId } = await context.params;
  const { data: file, error: lookupError } = await supabase
    .from('manuscript_files')
    .select('id, object_path, uploaded_by')
    .eq('id', fileId)
    .eq('uploaded_by', user.id)
    .single();
  if (lookupError || !file) return NextResponse.json({ error: 'File not found or access denied.' }, { status: 404 });
  const { error: storageError } = await supabase.storage.from('manuscript-files').remove([file.object_path]);
  if (storageError) return NextResponse.json({ error: storageError.message }, { status: 400 });
  const { error: deleteError } = await supabase.from('manuscript_files').delete().eq('id', file.id).eq('uploaded_by', user.id);
  if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 400 });
  return NextResponse.json({ deleted: true });
}

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createHash } from 'node:crypto';

export const runtime = 'nodejs';

const ALLOWED: Record<string, { mime: string[]; max: number; role: string }> = {
  main_manuscript: { mime: ['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'], max: 25, role: 'manuscript' },
  title_page: { mime: ['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'], max: 10, role: 'other' },
  figures_tables: { mime: ['image/tiff','image/png','application/pdf','application/postscript'], max: 25, role: 'figure' },
  supplementary: { mime: ['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/csv','application/zip','text/plain'], max: 30, role: 'supplementary' },
  cover_letter: { mime: ['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'], max: 10, role: 'cover_letter' },
  reporting_checklist: { mime: ['application/pdf'], max: 10, role: 'other' },
  ethics_consent: { mime: ['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'], max: 15, role: 'other' },
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const form = await request.formData();
  const manuscriptId = String(form.get('manuscriptId') || '');
  const category = String(form.get('category') || '');
  const file = form.get('file');
  const rule = ALLOWED[category];
  if (!manuscriptId || !rule || !(file instanceof File)) return NextResponse.json({ error: 'Missing or invalid upload fields.' }, { status: 400 });
  if (file.size === 0 || file.size > rule.max * 1024 * 1024) return NextResponse.json({ error: 'File is empty or exceeds the size limit.' }, { status: 413 });

  const { data: manuscript } = await supabase.from('manuscripts').select('id,status').eq('id', manuscriptId).eq('corresponding_author_id', user.id).maybeSingle();
  if (!manuscript || manuscript.status !== 'draft') return NextResponse.json({ error: 'Draft not found or no longer editable.' }, { status: 404 });

  const ext = file.name.toLowerCase().split('.').pop() || '';
  const extMime: Record<string,string> = { pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',tif:'image/tiff',tiff:'image/tiff',png:'image/png',eps:'application/postscript',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',csv:'text/csv',zip:'application/zip',txt:'text/plain' };
  const actualMime = extMime[ext];
  if (!actualMime || !rule.mime.includes(actualMime)) return NextResponse.json({ error: 'File extension or format is not permitted for this category.' }, { status: 415 });

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120);
  const objectPath = user.id + '/' + manuscriptId + '/' + crypto.randomUUID() + '-' + safeName;
  const bytes = Buffer.from(await file.arrayBuffer());
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const { error: storageError } = await supabase.storage.from('manuscript-files').upload(objectPath, bytes, { contentType: actualMime, upsert: false });
  if (storageError) return NextResponse.json({ error: storageError.message }, { status: 400 });

  const { data: row, error: rowError } = await supabase.from('manuscript_files').insert({
    manuscript_id: manuscriptId, uploaded_by: user.id, object_path: objectPath,
    original_filename: file.name.slice(0, 255), mime_type: actualMime,
    size_bytes: file.size, file_role: rule.role, category, sha256,
  }).select('id, original_filename, mime_type, size_bytes, file_role, category, sha256, created_at').single();

  if (rowError) {
    await supabase.storage.from('manuscript-files').remove([objectPath]);
    return NextResponse.json({ error: rowError.message }, { status: 400 });
  }
  return NextResponse.json({ file: row }, { status: 201 });
}

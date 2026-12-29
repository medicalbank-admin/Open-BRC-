import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const BUCKET = 'membership-approval-documents';
const MAX_FILES = 3;
const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set(['application/pdf', 'image/jpeg', 'image/png']);

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!profile || !['admin', 'editor'].includes(profile.role)) {
    return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });
  }

  const form = await request.formData();
  const applicationId = String(form.get('applicationId') || '');
  const files = form.getAll('files').filter((item): item is File => item instanceof File && item.size > 0);
  if (!applicationId || files.length === 0) {
    return NextResponse.json({ error: 'Select at least one document.' }, { status: 400 });
  }
  if (files.length > MAX_FILES) {
    return NextResponse.json({ error: 'You can attach a maximum of three documents.' }, { status: 400 });
  }

  const { data: application, error: readError } = await supabase
    .from('membership_applications')
    .select('id,status,approval_documents')
    .eq('id', applicationId)
    .maybeSingle();
  if (readError) return NextResponse.json({ error: readError.message }, { status: 400 });
  if (!application || application.status !== 'pending') {
    return NextResponse.json({ error: 'Documents can only be attached to a pending application before approval.' }, { status: 409 });
  }

  const existing = Array.isArray(application.approval_documents) ? application.approval_documents : [];
  if (existing.length + files.length > MAX_FILES) {
    return NextResponse.json({ error: 'A maximum of three approval documents is allowed in total.' }, { status: 400 });
  }
  for (const file of files) {
    if (!ALLOWED.has(file.type)) return NextResponse.json({ error: 'Only PDF, JPG and PNG documents are accepted.' }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Each document must be 10 MB or smaller.' }, { status: 400 });
  }

  const uploaded: Array<{ name: string; path: string; mimeType: string; size: number; uploadedAt: string }> = [];
  for (const file of files) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-100) || 'document';
    const path = `applications/${applicationId}/${crypto.randomUUID()}-${safeName}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) {
      if (uploaded.length) await supabase.storage.from(BUCKET).remove(uploaded.map(item => item.path));
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    uploaded.push({ name: file.name, path, mimeType: file.type, size: file.size, uploadedAt: new Date().toISOString() });
  }

  const nextDocuments = [...existing, ...uploaded];
  const { error: updateError } = await supabase
    .from('membership_applications')
    .update({ approval_documents: nextDocuments, updated_at: new Date().toISOString() })
    .eq('id', applicationId)
    .eq('status', 'pending');
  if (updateError) {
    await supabase.storage.from(BUCKET).remove(uploaded.map(item => item.path));
    return NextResponse.json({ error: updateError.message }, { status: 400 });
  }
  return NextResponse.json({ documents: nextDocuments });
}

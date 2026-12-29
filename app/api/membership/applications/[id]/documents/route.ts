import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const BUCKET = 'membership-approval-documents';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const { data: application, error } = await supabase
    .from('membership_applications')
    .select('id,applicant_id,status,approval_documents')
    .eq('id', id)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!application) return NextResponse.json({ error: 'Application not found.' }, { status: 404 });

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  const isStaff = !!profile && ['admin', 'editor'].includes(profile.role);
  if (!isStaff && (application.applicant_id !== user.id || application.status !== 'approved')) {
    return NextResponse.json({ error: 'These documents are available to the applicant only after approval.' }, { status: 403 });
  }

  const docs = Array.isArray(application.approval_documents) ? application.approval_documents : [];
  const { searchParams } = new URL(_request.url);
  const index = Number(searchParams.get('index'));
  const doc = Number.isInteger(index) ? docs[index] : null;
  if (!doc || typeof doc.path !== 'string' || !doc.path.startsWith(`applications/${id}/`)) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  const { data, error: signError } = await supabase.storage.from(BUCKET).createSignedUrl(doc.path, 60, {
    download: doc.name || true,
  });
  if (signError || !data?.signedUrl) return NextResponse.json({ error: signError?.message || 'Unable to prepare download.' }, { status: 400 });
  return NextResponse.json({ url: data.signedUrl });
}

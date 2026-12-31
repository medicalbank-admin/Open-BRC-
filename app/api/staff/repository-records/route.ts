import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

async function authorizeAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { response: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }) };
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (profile?.role !== 'admin') {
    return { response: NextResponse.json({ error: 'Administrator access required.' }, { status: 403 }) };
  }
  return { supabase, user };
}

export async function GET() {
  const auth = await authorizeAdmin();
  if ('response' in auth) return auth.response;
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from('repository_records')
      .select('id, obrc_id, title, record_type, doi, is_public, published_at, retracted_at, retraction_reason, created_at')
      .order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ records: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load repository records.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await authorizeAdmin();
  if ('response' in auth) return auth.response;
  const body = await request.json().catch(() => null);
  if (body?.action === 'sync') {
    if (!Array.isArray(body.records) || body.records.length > 500) {
      return NextResponse.json({ error: 'A valid list of up to 500 local records is required.' }, { status: 400 });
    }
    const admin = createAdminClient();
    const { data: moderationEvents, error: moderationError } = await admin
      .from('repository_moderation_events').select('obrc_id');
    if (moderationError) return NextResponse.json({ error: moderationError.message }, { status: 400 });
    const blockedIds = new Set((moderationEvents || []).map((event: any) => event.obrc_id));
    const rows = body.records
      .filter((record: any) =>
        record && record.status === 'published' &&
        typeof record.obrcId === 'string' && record.obrcId.trim() &&
        !blockedIds.has(record.obrcId.trim()) &&
        typeof record.title === 'string' && record.title.trim() &&
        ['protocol', 'manuscript', 'journal_publication'].includes(record.state)
      )
      .map((record: any) => ({
        obrc_id: record.obrcId.trim(),
        title: record.title.trim().slice(0, 1000),
        abstract: Array.isArray(record.plainAbstract)
          ? record.plainAbstract.join('\\n')
          : typeof record.abstract === 'string' ? record.abstract : null,
        record_type: record.state,
        doi: typeof record.doi === 'string' && record.doi.trim() ? record.doi.trim() : null,
        license: typeof record.licence === 'string' ? record.licence : null,
        is_public: true,
        published_at: record.publishedAt || record.depositedAt || new Date().toISOString().slice(0, 10),
        metadata: { ...record, status: 'published', repositoryStatus: 'published' },
      }));
    if (rows.length === 0) return NextResponse.json({ success: true, synced: 0, checked: body.records.length, message: 'No new published records were eligible to sync. Previously moderated records remain blocked.' });
    try {
      const { data, error } = await admin.from('repository_records')
        .upsert(rows, { onConflict: 'obrc_id', ignoreDuplicates: true })
        .select('obrc_id');
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ success: true, synced: data?.length || 0, checked: rows.length });
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to sync local records.' }, { status: 500 });
    }
  }

  if (!body || typeof body.recordId !== 'string' || !['retract', 'delete'].includes(body.action)) {
    return NextResponse.json({ error: 'A valid record and moderation action are required.' }, { status: 400 });
  }
  if (body.action === 'retract' && (typeof body.reason !== 'string' || !body.reason.trim())) {
    return NextResponse.json({ error: 'A reason is required to retract a record.' }, { status: 400 });
  }
  if (body.action === 'delete' && typeof body.confirmation !== 'string') {
    return NextResponse.json({ error: 'The exact OBRC ID confirmation is required.' }, { status: 400 });
  }

  const { data, error } = await auth.supabase.rpc('moderate_repository_record', {
    p_record_id: body.recordId,
    p_action: body.action,
    p_reason: typeof body.reason === 'string' ? body.reason.trim() : null,
    p_confirmation: typeof body.confirmation === 'string' ? body.confirmation.trim() : null,
  });
  if (error) {
    const status = error.code === '42501' ? 403 : error.code === 'P0002' ? 404 : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
  return NextResponse.json(data);
}

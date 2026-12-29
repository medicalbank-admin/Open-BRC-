import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const manuscriptId = body?.manuscriptId;
  if (typeof manuscriptId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(manuscriptId)) {
    return NextResponse.json({ error: 'A valid manuscript ID is required.' }, { status: 400 });
  }

  // Submission, ownership checks, required-file checks, status transition and
  // audit event are performed atomically inside one authenticated database RPC.
  const { data, error } = await supabase.rpc('submit_manuscript_draft', {
    p_manuscript_id: manuscriptId,
  });

  if (error) {
    console.error('Manuscript submission failed:', error.message, error.code);
    const status = error.code === 'P0002' ? 404
      : error.code === '23514' ? 422
      : error.code === '28000' ? 401
      : 400;
    return NextResponse.json({ error: error.message }, { status });
  }

  if (!data || typeof data !== 'object' || !('id' in data)) {
    console.error('Manuscript submission RPC returned an unexpected result:', data);
    return NextResponse.json({ error: 'The submission could not be confirmed. Please refresh your submissions before trying again.' }, { status: 502 });
  }

  return NextResponse.json({ manuscript: data });
}

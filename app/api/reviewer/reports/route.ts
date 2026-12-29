import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const RECOMMENDATIONS = new Set(['accept', 'minor_revision', 'major_revision', 'reject']);

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.assignmentId !== 'string' ||
    typeof body.recommendation !== 'string' ||
    !RECOMMENDATIONS.has(body.recommendation) ||
    typeof body.commentsToAuthor !== 'string' ||
    typeof body.confidentialComments !== 'string' ||
    (!body.commentsToAuthor.trim() && !body.confidentialComments.trim())
  ) {
    return NextResponse.json({ error: 'Provide a valid assignment, recommendation, and reviewer comments.' }, { status: 400 });
  }

  const { data, error } = await supabase.rpc('submit_reviewer_report', {
    p_assignment_id: body.assignmentId,
    p_recommendation: body.recommendation,
    p_comments_to_author: body.commentsToAuthor,
    p_confidential_comments: body.confidentialComments,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, result: data });
}

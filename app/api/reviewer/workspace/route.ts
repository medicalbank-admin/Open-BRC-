import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const [invitationResult, assignmentResult] = await Promise.all([
    supabase
      .from('reviewer_invitations')
      .select('id, manuscript_id, reviewer_name, reviewer_email, affiliation, due_at, status, created_at')
      .eq('reviewer_id', user.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('reviewer_assignments')
      .select('id, manuscript_id, status, due_at, manuscripts(id, manuscript_code, title, abstract)')
      .eq('reviewer_id', user.id)
      .order('invited_at', { ascending: false }),
  ]);

  if (invitationResult.error) {
    return NextResponse.json({ error: invitationResult.error.message }, { status: 500 });
  }
  if (assignmentResult.error) {
    return NextResponse.json({ error: assignmentResult.error.message }, { status: 500 });
  }

  const assignments = assignmentResult.data ?? [];
  const reportResults = await Promise.all(assignments.map(async (assignment) => {
    const { data, error } = await supabase
      .from('reviewer_reports')
      .select('id, assignment_id, recommendation, comments_to_author, confidential_comments, submitted_at')
      .eq('assignment_id', assignment.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return [assignment.id, data] as const;
  })).catch((error: unknown) => {
    throw error;
  });

  return NextResponse.json({
    invitations: invitationResult.data ?? [],
    assignments,
    reports: Object.fromEntries(reportResults),
  });
}

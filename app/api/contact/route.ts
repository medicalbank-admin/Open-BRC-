import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const TOPICS = ['general', 'protocol', 'correction', 'ethics', 'accessibility'];

export async function POST(request: Request) {
  try {
    const body = await request.json();
    // Honeypot field: silently accept automated submissions without storing them.
    if (typeof body.website === 'string' && body.website.trim()) {
      return NextResponse.json({ success: true });
    }
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const topic = typeof body.topic === 'string' ? body.topic : 'general';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        !TOPICS.includes(topic) || message.length < 10 || message.length > 5000) {
      return NextResponse.json({ error: 'Please provide a valid name, email, topic, and message (10–5000 characters).' }, { status: 400 });
    }
    const supabase = await createClient();
    const { error } = await supabase.from('contact_inquiries').insert({ name, email, topic, message, status: 'new' });
    if (error) {
      console.error('Contact inquiry insert failed:', error.message);
      return NextResponse.json({ error: 'We could not save your inquiry. Please try again or email obrcofficial.info@gmail.com.' }, { status: 500 });
    }
    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to process this request. Please try again.' }, { status: 400 });
  }
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!profile || !['admin', 'editor'].includes(profile.role)) {
    return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });
  }
  const { data, error } = await supabase.from('contact_inquiries').select('*').order('created_at', { ascending: false }).limit(300);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ inquiries: data || [] });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!profile || !['admin', 'editor'].includes(profile.role)) {
    return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (!body?.id || !['new', 'read', 'replied', 'closed'].includes(body.status)) {
    return NextResponse.json({ error: 'A valid inquiry ID and status are required.' }, { status: 400 });
  }
  const { error } = await supabase.from('contact_inquiries').update({ status: body.status, updated_at: new Date().toISOString() }).eq('id', body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}

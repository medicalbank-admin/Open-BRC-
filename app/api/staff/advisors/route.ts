import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const BUCKET = 'governance-portraits';
const required = ['fullName','slug','roleType','institution','country','termStart','photoUrl','bio'];

async function staffClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }) };
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!profile || !['admin','editor'].includes(profile.role)) {
    return { error: NextResponse.json({ error: 'Staff access required.' }, { status: 403 }) };
  }
  return { supabase };
}

async function normalizePhoto(supabase: any, photoUrl: string, slug: string) {
  if (!photoUrl.startsWith('data:')) return photoUrl;
  const match = photoUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error('Upload a valid JPG, PNG or WebP portrait.');
  const mime = match[1];
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.byteLength > 5 * 1024 * 1024) throw new Error('Portrait must be 5 MB or smaller.');
  const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp';
  const path = `${slug}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: mime, upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

function validate(data: any) {
  for (const key of required) if (typeof data[key] !== 'string' || !data[key].trim()) return `${key} is required.`;
  if (!['president','honorary_advisor'].includes(data.roleType)) return 'Invalid governance role.';
  if (data.bio.trim().length < 100) return 'Please provide a complete biography of at least 100 characters.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.termStart)) return 'A valid term start date is required.';
  if (data.termEnd && !/^\d{4}-\d{2}-\d{2}$/.test(data.termEnd)) return 'Enter a valid term end date.';
  if (!Array.isArray(data.publicLinks)) return 'Public links must be a list.';
  return null;
}

export async function GET() {
  const auth = await staffClient();
  if ('error' in auth) return auth.error;
  const { data, error } = await auth.supabase.from('governance_profiles').select('*').order('display_order').order('full_name');
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ profiles: data || [] });
}

export async function POST(request: Request) {
  const auth = await staffClient();
  if ('error' in auth) return auth.error;
  try {
    const body = await request.json();
    const issue = validate(body);
    if (issue) return NextResponse.json({ error: issue }, { status: 400 });
    const photo = await normalizePhoto(auth.supabase, body.photoUrl, body.slug);
    const row = {
      slug: body.slug.trim(), full_name: body.fullName.trim(), role_type: body.roleType,
      institution: body.institution.trim(), department: body.department?.trim() || null,
      country: body.country.trim(), term_start: body.termStart, term_end: body.termEnd || null,
      photo_url: photo, photo_alt: body.photoAlt?.trim() || `Portrait of ${body.fullName.trim()}`, bio: body.bio.trim(),
      statement: body.statement?.trim() || '', public_links: body.publicLinks,
      published: Boolean(body.published), display_order: Number(body.order) || 100,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await auth.supabase.from('governance_profiles').insert(row).select('*').single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ profile: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to save profile.' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const auth = await staffClient();
  if ('error' in auth) return auth.error;
  try {
    const body = await request.json();
    if (!body.id) return NextResponse.json({ error: 'Profile ID is required.' }, { status: 400 });
    const issue = validate(body);
    if (issue) return NextResponse.json({ error: issue }, { status: 400 });
    const photo = await normalizePhoto(auth.supabase, body.photoUrl, body.slug);
    const row = {
      slug: body.slug.trim(), full_name: body.fullName.trim(), role_type: body.roleType,
      institution: body.institution.trim(), department: body.department?.trim() || null,
      country: body.country.trim(), term_start: body.termStart, term_end: body.termEnd || null,
      photo_url: photo, photo_alt: body.photoAlt.trim(), bio: body.bio.trim(),
      statement: body.statement?.trim() || '', public_links: body.publicLinks,
      published: Boolean(body.published), display_order: Number(body.order) || 100,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await auth.supabase.from('governance_profiles').update(row).eq('id', body.id).select('*').single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ profile: data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to update profile.' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = await staffClient();
  if ('error' in auth) return auth.error;
  const { id } = await request.json();
  if (!id) return NextResponse.json({ error: 'Profile ID is required.' }, { status: 400 });
  const { error } = await auth.supabase.from('governance_profiles').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}

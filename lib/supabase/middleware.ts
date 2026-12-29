import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    if (request.nextUrl.pathname.startsWith('/staff') || request.nextUrl.pathname.startsWith('/admin')) {
      const target = request.nextUrl.clone();
      target.pathname = '/staff/access';
      target.searchParams.set('reason', 'configuration');
      return NextResponse.redirect(target);
    }
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const pathname = request.nextUrl.pathname;
  const isStaffRoute = pathname.startsWith('/staff') || pathname.startsWith('/admin');

  if (isStaffRoute && pathname !== '/staff/access') {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      const target = request.nextUrl.clone();
      target.pathname = '/staff/access';
      target.searchParams.set('next', pathname);
      return NextResponse.redirect(target);
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile || !['admin', 'editor'].includes(profile.role)) {
      const target = request.nextUrl.clone();
      target.pathname = '/account';
      target.search = '';
      return NextResponse.redirect(target);
    }
  } else {
    await supabase.auth.getUser();
  }

  return response;
}

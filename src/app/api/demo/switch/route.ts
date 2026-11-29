import { NextResponse, NextRequest } from 'next/server';

import { findDemoUser } from '@/lib/auth/demo';

const COOKIE_NAME = 'draftly_demo_user';

function setDemoCookie(response: NextResponse, userId: string) {
  response.cookies.set(COOKIE_NAME, userId, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');
  const user = findDemoUser(userId ?? '');
  if (!user) return NextResponse.json({ error: 'Unknown demo user' }, { status: 400 });

  const redirect = searchParams.get('redirect') || '/dashboard';
  const response = NextResponse.redirect(new URL(redirect, request.url));
  setDemoCookie(response, user.id);
  return response;
}

export async function POST(request: Request) {
  const { userId } = await request.json().catch(() => ({}));
  const user = findDemoUser(userId);
  if (!user) return NextResponse.json({ error: 'Unknown demo user' }, { status: 400 });

  const response = NextResponse.json({ ok: true, user });
  setDemoCookie(response, user.id);
  return response;
}

import { NextRequest, NextResponse } from 'next/server';

import { DEMO_USERS, getDemoUser } from '@/lib/auth/demo';

export async function GET(_request: NextRequest) {
  const current = await getDemoUser();
  return NextResponse.json({
    users: DEMO_USERS.map((u) => ({ id: u.id, name: u.name, email: u.email, current: u.id === current?.id })),
    current,
  });
}

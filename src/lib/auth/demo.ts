import { cookies } from 'next/headers';

const DEMO_USER_COOKIE = 'draftly_demo_user';

export const DEMO_USERS: ReadonlyArray<{ id: string; name: string; email: string }> = [
  { id: '11111111-1111-1111-1111-111111111111', name: 'Zaroon', email: 'zaroon@example.com' },
  { id: '22222222-2222-2222-2222-222222222222', name: 'Asher', email: 'asher@example.com' },
];

export function findDemoUser(id: string) {
  return DEMO_USERS.find((user) => user.id === id) ?? null;
}

export function findDemoUserByEmail(email: string) {
  return DEMO_USERS.find((user) => user.email.toLowerCase() === email.toLowerCase().trim()) ?? null;
}

/**
 * Resolve the current demo user from the demo cookie.
 *
 * This is demo authentication: the cookie can be forged by the client, which
 * is why every route handler re-checks document ownership / sharing before
 * mutating data. See ARCHITECTURE.md.
 */
export async function getDemoUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(DEMO_USER_COOKIE)?.value;
  if (!value || !DEMO_USERS.some((user) => user.id === value)) return null;
  return value;
}

export async function getDemoUser() {
  const id = await getDemoUserId();
  return id ? findDemoUser(id) : null;
}

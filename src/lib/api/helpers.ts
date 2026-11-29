import { cookies } from 'next/headers';

import { createServerClient } from '@/lib/supabase/server';
import { getDemoUserId } from '@/lib/auth/demo';

export async function requireDemoUser() {
  const userId = await getDemoUserId();
  if (!userId) {
    return { userId: null, error: new Response(JSON.stringify({ error: 'Not authenticated' }), { status: 401, headers: { 'content-type': 'application/json' } }) };
  }
  return { userId, error: null };
}

export async function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export async function getDocumentAccess(
  supabase: ReturnType<typeof createServerClient>,
  documentId: string,
  userId: string
) {
  const { data: document, error } = await supabase
    .from('documents')
    .select(`
      *,
      users!inner(name)
    `)
    .eq('id', documentId)
    .single();

  if (error || !document) return null;

  const isOwner = document.owner_id === userId;
  if (isOwner) return { role: 'owner' as const, document };

  const { data: share } = await supabase
    .from('document_shares')
    .select('id, permission')
    .eq('document_id', documentId)
    .eq('shared_with_user_id', userId)
    .single();

  if (share) return { role: 'editor' as const, document };

  return null;
}

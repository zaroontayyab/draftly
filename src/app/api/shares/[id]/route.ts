import { NextRequest } from 'next/server';

import { createServerClient } from '@/lib/supabase/server';
import { requireDemoUser, json } from '@/lib/api/helpers';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId, error } = await requireDemoUser();
  if (error) return error;

  const { id } = await params;
  const supabase = createServerClient();

  const { data: share } = await supabase
    .from('document_shares')
    .select(`
      id,
      documents!inner(owner_id)
    `)
    .eq('id', id)
    .single();

  if (!share) return json({ error: 'Share not found' }, 404);

  const document = (share as any).documents;
  if (document.owner_id !== userId) return json({ error: 'Only the owner can revoke access' }, 403);

  const { error: deleteError } = await supabase.from('document_shares').delete().eq('id', id);
  if (deleteError) return json({ error: 'Failed to revoke access' }, 500);

  return json({ ok: true });
}

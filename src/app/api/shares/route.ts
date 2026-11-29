import { NextRequest } from 'next/server';

import { createServerClient } from '@/lib/supabase/server';
import { requireDemoUser, json } from '@/lib/api/helpers';
import { validateEmail } from '@/lib/validation';
import { findDemoUserByEmail } from '@/lib/auth/demo';

export async function POST(request: NextRequest) {
  const { userId, error } = await requireDemoUser();
  if (error) return error;

  const supabase = createServerClient();
  const body = await request.json().catch(() => ({}));
  const { documentId, email } = body;

  if (!documentId || typeof documentId !== 'string') {
    return json({ error: 'Document ID is required' }, 400);
  }

  const emailError = validateEmail(email ?? '');
  if (emailError) return json({ error: emailError }, 400);

  const { data: document } = await supabase
    .from('documents')
    .select('id, owner_id')
    .eq('id', documentId)
    .single();

  if (!document) return json({ error: 'Document not found' }, 404);
  if (document.owner_id !== userId) return json({ error: 'Only the owner can share this document' }, 403);

  const recipient = findDemoUserByEmail(email);
  if (!recipient) return json({ error: 'No user registered with this email address' }, 404);
  if (recipient.id === userId) return json({ error: 'You cannot share a document with yourself' }, 400);

  const { data: existing } = await supabase
    .from('document_shares')
    .select('id')
    .eq('document_id', documentId)
    .eq('shared_with_user_id', recipient.id)
    .maybeSingle();

  if (existing) return json({ error: 'This user already has access to the document' }, 400);

  const { data: share, error: insertError } = await supabase
    .from('document_shares')
    .insert({ document_id: documentId, shared_with_user_id: recipient.id, permission: 'edit' })
    .select()
    .single();

  if (insertError) return json({ error: 'Failed to share document' }, 500);

  return json(
    {
      share: {
        id: share.id,
        document_id: share.document_id,
        shared_with_user_id: share.shared_with_user_id,
        permission: share.permission,
        shared_with: recipient,
      },
    },
    201
  );
}

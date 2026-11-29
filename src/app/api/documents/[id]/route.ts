import { NextRequest } from 'next/server';

import { createServerClient } from '@/lib/supabase/server';
import { requireDemoUser, json, getDocumentAccess } from '@/lib/api/helpers';
import { validateTitle } from '@/lib/validation';
import { findDemoUser } from '@/lib/auth/demo';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId, error } = await requireDemoUser();
  if (error) return error;

  const { id } = await params;
  const supabase = createServerClient();

  const access = await getDocumentAccess(supabase, id, userId);
  if (!access) return json({ error: 'Document not found or access denied' }, 404);

  const { data: shares } = await supabase
    .from('document_shares')
    .select('id, shared_with_user_id, permission')
    .eq('document_id', id);

  const collaborators = (shares ?? [])
    .map((s) => {
      const user = findDemoUser(s.shared_with_user_id);
      return user ? { id: user.id, name: user.name, email: user.email, permission: s.permission } : null;
    })
    .filter(Boolean);

  return json({
    document: {
      id: access.document.id,
      title: access.document.title,
      content: access.document.content,
      owner_id: access.document.owner_id,
      owner_name: access.document.owner_name,
      created_at: access.document.created_at,
      updated_at: access.document.updated_at,
      role: access.role,
      collaborators,
    },
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId, error } = await requireDemoUser();
  if (error) return error;

  const { id } = await params;
  const supabase = createServerClient();

  const access = await getDocumentAccess(supabase, id, userId);
  if (!access) return json({ error: 'Document not found or access denied' }, 404);

  const body = await request.json().catch(() => ({}));
  const updates: Record<string, unknown> = {};

  if (body.title !== undefined && body.title.trim() !== access.document.title) {
    if (access.role !== 'owner') {
      return json({ error: 'Only the document owner can rename it' }, 403);
    }
    const titleValidation = validateTitle(body.title);
    if (titleValidation) return json({ error: titleValidation }, 400);
    updates.title = body.title.trim();
  }

  if (body.content !== undefined) {
    updates.content = body.content;
  }

  if (Object.keys(updates).length === 0) {
    return json({ error: 'Nothing to update' }, 400);
  }

  updates.updated_at = new Date().toISOString();

  const { data: document, error: updateError } = await supabase
    .from('documents')
    .update(updates)
    .eq('id', id)
    .select(`
      *,
      users!inner(name)
    `)
    .single();

  if (updateError) return json({ error: 'Failed to update document' }, 500);

  return json({
    document: {
      id: document.id,
      title: document.title,
      content: document.content,
      owner_id: document.owner_id,
      owner_name: document.users.name,
      created_at: document.created_at,
      updated_at: document.updated_at,
    },
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId, error } = await requireDemoUser();
  if (error) return error;

  const { id } = await params;
  const supabase = createServerClient();

  const access = await getDocumentAccess(supabase, id, userId);
  if (!access) return json({ error: 'Document not found or access denied' }, 404);
  if (access.role !== 'owner') return json({ error: 'Only the document owner can delete it' }, 403);

  const { error: deleteError } = await supabase.from('documents').delete().eq('id', id);
  if (deleteError) return json({ error: 'Failed to delete document' }, 500);

  return json({ ok: true });
}

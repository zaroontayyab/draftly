import { NextRequest } from 'next/server';

import { createServerClient } from '@/lib/supabase/server';
import { requireDemoUser, json } from '@/lib/api/helpers';
import { validateTitle } from '@/lib/validation';

export async function GET(request: NextRequest) {
  const { userId, error } = await requireDemoUser();
  if (error) return error;

  const supabase = createServerClient();

  const { data: owned, error: ownedError } = await supabase
    .from('documents')
    .select(`
      *,
      users!inner(name)
    `)
    .eq('owner_id', userId)
    .order('updated_at', { ascending: false });

  if (ownedError) return json({ error: 'Failed to load documents' }, 500);

  const { data: allShares, error: sharesError } = await supabase
    .from('document_shares')
    .select('document_id, shared_with_user_id');

  if (sharesError) return json({ error: 'Failed to load shares' }, 500);

  const ownedDocIdSet = new Set((owned ?? []).map((d) => d.id));

  // All documents that have any share record (used for the `shared` flag on owned docs).
  const sharedDocIdSet = new Set((allShares ?? []).map((s) => s.document_id));

  // Documents shared with the current user (excluding ones they already own).
  const sharedDocIds = Array.from(
    new Set(
      (allShares ?? [])
        .filter((s) => s.shared_with_user_id === userId)
        .map((s) => s.document_id),
    ),
  ).filter((id) => !ownedDocIdSet.has(id));
  let shared: any[] = [];
  if (sharedDocIds.length > 0) {
    const { data: sharedDocs, error: sharedError } = await supabase
      .from('documents')
      .select(`
        *,
        users!inner(name)
      `)
      .in('id', sharedDocIds)
      .order('updated_at', { ascending: false });

    if (sharedError) return json({ error: 'Failed to load shared documents' }, 500);
    shared = sharedDocs ?? [];
  }

  const documents = [
    ...(owned ?? []).map((doc) => ({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      owner_id: doc.owner_id,
      owner_name: doc.users.name,
      created_at: doc.created_at,
      updated_at: doc.updated_at,
      shared: sharedDocIdSet.has(doc.id),
      isOwner: true,
    })),
    ...(shared ?? []).map((doc) => ({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      owner_id: doc.owner_id,
      owner_name: doc.users.name,
      created_at: doc.created_at,
      updated_at: doc.updated_at,
      shared: true,
      isOwner: ownedDocIdSet.has(doc.id),
    })),
  ];

  const search = request.nextUrl.searchParams.get('search')?.trim().toLowerCase() ?? '';
  const result = search
    ? documents.filter((doc) => doc.title.toLowerCase().includes(search))
    : documents;

  result.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());

  return json({ documents: result });
}

export async function POST(request: NextRequest) {
  const { userId, error } = await requireDemoUser();
  if (error) return error;

  const supabase = createServerClient();
  const body = await request.json().catch(() => ({}));
  const titleValidation = validateTitle(body?.title ?? '');
  if (titleValidation) return json({ error: titleValidation }, 400);

  const content = body?.content ?? {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }],
  };

  const { data: document, error: insertError } = await supabase
    .from('documents')
    .insert({ title: body.title.trim(), content, owner_id: userId })
    .select(`
      *,
      users!inner(name)
    `)
    .single();

  if (insertError) return json({ error: 'Failed to create document' }, 500);

  return json(
    {
      document: {
        id: document.id,
        title: document.title,
        content: document.content,
        owner_id: document.owner_id,
        owner_name: document.users.name,
        created_at: document.created_at,
        updated_at: document.updated_at,
        shared: false,
        isOwner: true,
      },
    },
    201
  );
}

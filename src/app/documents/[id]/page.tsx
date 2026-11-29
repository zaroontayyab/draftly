import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

import { createServerClient } from '@/lib/supabase/server';
import { getDocumentAccess } from '@/lib/api/helpers';
import { getDemoUserId } from '@/lib/auth/demo';
import Editor from '@/components/editor/editor';

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await getDemoUserId();

  if (!userId) {
    return (
      <div className="flex h-screen flex-col items-center justify-center text-slate-900">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm text-center">
          <h2 className="text-lg font-semibold mb-2">Select a demo account to continue</h2>
          <p className="text-sm text-slate-500 mb-6">Draftly uses demo authentication for this assessment.</p>
          <div className="flex gap-3 justify-center">
            <a
              href={`/api/demo/switch?userId=11111111-1111-1111-1111-111111111111&redirect=/documents/${id}`}
              className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm text-slate-900 shadow-sm hover:bg-slate-50"
            >
              Sign in as Zaroon
            </a>
            <a
              href={`/api/demo/switch?userId=22222222-2222-2222-2222-222222222222&redirect=/documents/${id}`}
              className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm text-slate-900 shadow-sm hover:bg-slate-50"
            >
              Sign in as Asher
            </a>
          </div>
        </div>
      </div>
    );
  }

  const supabase = createServerClient();
  const access = await getDocumentAccess(supabase, id, userId);

  if (!access) {
    notFound();
  }

  return (
    <Editor
      documentId={id}
      initialTitle={access.document.title}
      initialContent={access.document.content}
      role={access.role}
      collaborators={access.document.collaborators ?? []}
      ownerName={access.document.owner_name}
    />
  );
}

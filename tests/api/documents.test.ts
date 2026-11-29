import { describe, expect, it, beforeEach, vi } from 'vitest';

import { GET as listDocuments } from '@/app/api/documents/route';
import { POST as createDocument } from '@/app/api/documents/route';
import { PATCH as updateDocument } from '@/app/api/documents/[id]/route';
import { DELETE as deleteDocument } from '@/app/api/documents/[id]/route';
import { POST as createShare } from '@/app/api/shares/route';
import { DELETE as deleteShare } from '@/app/api/shares/[id]/route';
import { GET as listUsers } from '@/app/api/users/route';
import { __store } from '@/lib/supabase/server';
import { __setCurrent } from '@/lib/auth/demo';

declare module '@/lib/supabase/server' {
  export function __store(): { documents: any[]; shares: any[] };
}
declare module '@/lib/auth/demo' {
  export function __setCurrent(id: string): void;
}

const ZAROON_ID = '11111111-1111-1111-1111-111111111111';
const ASHER_ID = '22222222-2222-2222-2222-222222222222';
const DOC_A = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const DOC_B = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

type Filter = { col: string; op: string; val: unknown };

// Self-contained mock factories (vi.mock is hoisted above all module-level code,
// so factories must not reference anything declared in this test file).
vi.mock('@/lib/supabase/server', () => {
  type Op = 'update' | 'delete' | null;

  const DEMO_USERS = [
    { id: '11111111-1111-1111-1111-111111111111', name: 'Zaroon', email: 'zaroon@example.com' },
    { id: '22222222-2222-2222-2222-222222222222', name: 'Asher', email: 'asher@example.com' },
  ];

  function buildChain(rows: any[]) {
    let filters: Filter[] = [];
    let pending: { op: Op; sets?: Record<string, unknown> } = { op: null };
    let lastInserted: any = null;

    const matches = (row: any) =>
      filters.every((f) => {
        const value = row[f.col];
        if (f.op === 'eq') return value === f.val;
        if (f.op === 'in') return Array.isArray(f.val) && f.val.includes(value);
        return true;
      });

    const applyPending = () => {
      if (pending.op === 'update' && pending.sets) {
        for (const row of rows.filter(matches)) Object.assign(row, pending.sets);
      } else if (pending.op === 'delete') {
        rows.splice(0, rows.length, ...rows.filter((r) => !matches(r)));
      }
      pending = { op: null };
    };

    const chain = {
      select() {
        return chain;
      },
      eq(col: string, val: unknown) {
        filters.push({ col, op: 'eq', val });
        return chain;
      },
      in(col: string, vals: unknown[]) {
        filters.push({ col, op: 'in', val: vals });
        return chain;
      },
      filter() {
        return chain;
      },
      order() {
        return chain;
      },
      maybeSingle() {
        applyPending();
        if (lastInserted && filters.length === 0) {
          const r = lastInserted;
          lastInserted = null;
          return { data: r, error: null };
        }
        const match = rows.filter(matches);
        return { data: match.length ? match[0] : null, error: null };
      },
      async single() {
        applyPending();
        if (lastInserted && filters.length === 0) {
          const r = lastInserted;
          lastInserted = null;
          return { data: r, error: null };
        }
        const match = rows.filter(matches);
        if (!match.length) return { data: null, error: { message: 'Not found' } };
        return { data: match[0], error: null };
      },
      insert(row: any) {
        const owner = DEMO_USERS.find((u) => u.id === row.owner_id);
        const newRow = { ...row, users: { name: owner?.name ?? 'Unknown' } };
        rows.push(newRow);
        lastInserted = newRow;
        return chain;
      },
      update(sets: Record<string, unknown>) {
        pending = { op: 'update', sets };
        return chain;
      },
      delete() {
        pending = { op: 'delete' };
        return chain;
      },
      async then(resolve: any) {
        applyPending();
        resolve({ data: rows.filter(matches), error: null });
      },
    };
    return chain;
  }

  const documents: any[] = [];
  const shares: any[] = [];
  const mockSupabase = {
    from: (table: string) => {
      if (table === 'documents') return buildChain(documents);
      if (table === 'document_shares') return buildChain(shares);
      throw new Error(`Unknown table ${table}`);
    },
  };

  return {
    createServerClient: vi.fn(() => mockSupabase),
    __store: () => ({ documents, shares }),
  };
});

vi.mock('@/lib/auth/demo', () => {
  const users = [
    { id: '11111111-1111-1111-1111-111111111111', name: 'Zaroon', email: 'zaroon@example.com' },
    { id: '22222222-2222-2222-2222-222222222222', name: 'Asher', email: 'asher@example.com' },
  ];
  let current = '11111111-1111-1111-1111-111111111111';
  return {
    DEMO_USERS: users,
    findDemoUser: (id: string) => users.find((u) => u.id === id) ?? null,
    findDemoUserByEmail: (email: string) =>
      users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim()) ?? null,
    getDemoUserId: () => current,
    getDemoUser: async () => users.find((u) => u.id === current) ?? null,
    __setCurrent: (id: string) => {
      current = id;
    },
  };
});

vi.mock('next/headers', () => ({ cookies: vi.fn() }));

const baseDocuments: any[] = [
  {
    id: DOC_A,
    title: 'Welcome to Draftly',
    content: { type: 'doc', content: [] },
    owner_id: ZAROON_ID,
    users: { name: 'Zaroon' },
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
  },
  {
    id: DOC_B,
    title: 'Private notes',
    content: { type: 'doc', content: [] },
    owner_id: ZAROON_ID,
    users: { name: 'Zaroon' },
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-03T00:00:00Z',
  },
];

const baseShares: any[] = [
  {
    id: 'share-1',
    document_id: DOC_A,
    shared_with_user_id: ASHER_ID,
    permission: 'edit',
    created_at: '2026-01-02T00:00:00Z',
    documents: { owner_id: ZAROON_ID },
  },
];

beforeEach(() => {
  const { documents, shares } = __store();
  documents.length = 0;
  documents.push(...baseDocuments.map((d) => ({ ...d })));
  shares.length = 0;
  shares.push(...baseShares.map((s) => ({ ...s })));
  __setCurrent(ZAROON_ID);
});

import { NextRequest } from 'next/server';

function makeRequest(url: string, init: RequestInit = {}) {
  const parsed = new URL(url, 'http://localhost');
  return {
    json: async () => (init.body ? JSON.parse(init.body as string) : {}),
    nextUrl: parsed,
  } as unknown as NextRequest;
}

async function json(res: Response) {
  return res.json();
}

describe('GET /api/documents', () => {
  it('returns owned documents for Zaroon with sharing flags', async () => {
    const res = await listDocuments(makeRequest('http://localhost/api/documents'));
    const body = await json(res);
    expect(res.status).toBe(200);
    const titles = body.documents.map((d: any) => d.title);
    expect(titles).toContain('Welcome to Draftly');
    expect(titles).toContain('Private notes');
    const welcome = body.documents.find((d: any) => d.id === DOC_A);
    expect(welcome.isOwner).toBe(true);
    expect(welcome.shared).toBe(true);
    expect(welcome.owner_name).toBe('Zaroon');
  });

  it('returns only shared documents for Asher', async () => {
    __setCurrent(ASHER_ID);
    const res = await listDocuments(makeRequest('http://localhost/api/documents'));
    const body = await json(res);
    expect(res.status).toBe(200);
    expect(body.documents).toHaveLength(1);
    expect(body.documents[0].id).toBe(DOC_A);
    expect(body.documents[0].isOwner).toBe(false);
    expect(body.documents[0].shared).toBe(true);
  });

  it('filters by search', async () => {
    const res = await listDocuments(makeRequest('http://localhost/api/documents?search=Private'));
    const body = await json(res);
    expect(body.documents).toHaveLength(1);
    expect(body.documents[0].title).toBe('Private notes');
  });
});

describe('POST /api/documents', () => {
  it('creates a document owned by the current user', async () => {
    __setCurrent(ASHER_ID);
    const res = await createDocument(
      makeRequest('http://localhost/api/documents', { method: 'POST', body: JSON.stringify({ title: 'Asher note' }) })
    );
    const body = await json(res);
    expect(res.status).toBe(201);
    expect(body.document.title).toBe('Asher note');
    expect(body.document.owner_id).toBe(ASHER_ID);
    const { documents } = __store();
    expect(documents.find((d: any) => d.title === 'Asher note')).toBeDefined();
  });

  it('rejects empty titles', async () => {
    const res = await createDocument(
      makeRequest('http://localhost/api/documents', { method: 'POST', body: JSON.stringify({ title: '   ' }) })
    );
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/documents/[id]', () => {
  it('allows the owner to rename', async () => {
    const res = await updateDocument(
      makeRequest(`http://localhost/api/documents/${DOC_A}`, { method: 'PATCH', body: JSON.stringify({ title: 'Renamed' }) }),
      { params: Promise.resolve({ id: DOC_A }) } as any
    );
    const body = await json(res);
    expect(res.status).toBe(200);
    expect(body.document.title).toBe('Renamed');
  });

  it('allows an editor to update content but not the title', async () => {
    __setCurrent(ASHER_ID);
    const res = await updateDocument(
      makeRequest(`http://localhost/api/documents/${DOC_A}`, {
        method: 'PATCH',
        body: JSON.stringify({ title: 'Hacked', content: { type: 'doc', content: [] } }),
      }),
      { params: Promise.resolve({ id: DOC_A }) } as any
    );
    expect(res.status).toBe(403);
  });

  it('rejects access for unrelated users', async () => {
    __setCurrent(ASHER_ID);
    const res = await updateDocument(
      makeRequest(`http://localhost/api/documents/${DOC_B}`, { method: 'PATCH', body: JSON.stringify({ content: { type: 'doc', content: [] } }) }),
      { params: Promise.resolve({ id: DOC_B }) } as any
    );
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/documents/[id]', () => {
  it('allows only the owner to delete', async () => {
    __setCurrent(ASHER_ID);
    let res = await deleteDocument(makeRequest(`http://localhost/api/documents/${DOC_A}`), {
      params: Promise.resolve({ id: DOC_A }),
    } as any);
    expect(res.status).toBe(403);
    const { documents } = __store();
    expect(documents.find((d: any) => d.id === DOC_A)).toBeDefined();

    __setCurrent(ZAROON_ID);
    const res2 = await deleteDocument(makeRequest(`http://localhost/api/documents/${DOC_B}`), {
      params: Promise.resolve({ id: DOC_B }),
    } as any);
    expect(res2.status).toBe(200);
    expect(__store().documents.find((d: any) => d.id === DOC_B)).toBeUndefined();
  });
});

describe('POST /api/shares', () => {
  it('allows the owner to share with another registered user', async () => {
    const res = await createShare(
      makeRequest('http://localhost/api/shares', { method: 'POST', body: JSON.stringify({ documentId: DOC_B, email: 'asher@example.com' }) })
    );
    const body = await json(res);
    expect(res.status).toBe(201);
    expect(body.share.shared_with_user_id).toBe(ASHER_ID);
    const { shares } = __store();
    expect(shares.find((s: any) => s.document_id === DOC_B && s.shared_with_user_id === ASHER_ID)).toBeDefined();
  });

  it('rejects sharing with nonexistent users', async () => {
    const res = await createShare(
      makeRequest('http://localhost/api/shares', { method: 'POST', body: JSON.stringify({ documentId: DOC_B, email: 'nobody@example.com' }) })
    );
    expect(res.status).toBe(404);
  });

  it('rejects sharing with oneself', async () => {
    const res = await createShare(
      makeRequest('http://localhost/api/shares', { method: 'POST', body: JSON.stringify({ documentId: DOC_B, email: 'zaroon@example.com' }) })
    );
    expect(res.status).toBe(400);
  });

  it('rejects duplicate shares', async () => {
    const res = await createShare(
      makeRequest('http://localhost/api/shares', { method: 'POST', body: JSON.stringify({ documentId: DOC_A, email: 'asher@example.com' }) })
    );
    expect(res.status).toBe(400);
  });

  it('rejects sharing by non-owners', async () => {
    __setCurrent(ASHER_ID);
    const res = await createShare(
      makeRequest('http://localhost/api/shares', { method: 'POST', body: JSON.stringify({ documentId: DOC_A, email: 'asher@example.com' }) })
    );
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/shares/[id]', () => {
  it('allows only the document owner to revoke access', async () => {
    __setCurrent(ASHER_ID);
    let res = await deleteShare(makeRequest('http://localhost/api/shares/share-1'), {
      params: Promise.resolve({ id: 'share-1' }),
    } as any);
    expect(res.status).toBe(403);
    const { shares } = __store();
    expect(shares.find((s: any) => s.id === 'share-1')).toBeDefined();

    __setCurrent(ZAROON_ID);
    res = await deleteShare(makeRequest('http://localhost/api/shares/share-1'), {
      params: Promise.resolve({ id: 'share-1' }),
    } as any);
    expect(res.status).toBe(200);
    expect(__store().shares.find((s: any) => s.id === 'share-1')).toBeUndefined();
  });

  it('returns 404 for unknown shares', async () => {
    const res = await deleteShare(makeRequest('http://localhost/api/shares/missing'), {
      params: Promise.resolve({ id: 'missing' }),
    } as any);
    expect(res.status).toBe(404);
  });
});

describe('GET /api/users', () => {
  it('lists demo users and marks the current one', async () => {
    const res = await listUsers(makeRequest('http://localhost/api/users'));
    const body = await json(res);
    expect(body.users).toHaveLength(2);
    expect(body.current.id).toBe(ZAROON_ID);
    expect(body.users.find((u: any) => u.id === ZAROON_ID).current).toBe(true);
    expect(body.users.find((u: any) => u.id === ASHER_ID).current).toBe(false);
  });
});

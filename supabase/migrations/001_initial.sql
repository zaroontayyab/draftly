-- Enable uuid generation
create extension if not exists pgcrypto;

-- Demo users (no real authentication in this assessment; see ARCHITECTURE.md)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  created_at timestamptz not null default now()
);

-- Documents. Content is stored as TipTap JSON document structure in JSONB.
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content jsonb not null default '{}'::jsonb,
  owner_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Document sharing. One row per document recipient.
create table if not exists document_shares (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  shared_with_user_id uuid not null references users(id) on delete cascade,
  permission text not null default 'edit' check (permission in ('edit', 'view')),
  created_at timestamptz not null default now(),
  constraint document_shares_document_id_shared_with_user_id_key unique (document_id, shared_with_user_id)
);

create index if not exists documents_owner_id_idx on documents(owner_id);
create index if not exists documents_updated_at_idx on documents(updated_at desc);
create index if not exists document_shares_document_id_idx on document_shares(document_id);
create index if not exists document_shares_shared_with_user_id_idx on document_shares(shared_with_user_id);

-- Row Level Security. This is a demo app with cookie-based (forgeable)
-- authentication, so auth.uid() is not reliable. All operations are permitted;
-- access control is enforced in the Next.js route handlers instead.
alter table users enable row level security;
alter table documents enable row level security;
alter table document_shares enable row level security;

create policy "users: all" on users for all using (true) with check (true);
create policy "documents: all" on documents for all using (true) with check (true);
create policy "document_shares: all" on document_shares for all using (true) with check (true);

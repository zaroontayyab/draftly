-- Seed data for the Draftly demo application.
-- Two demo accounts:
--   Zaroon  — zaroon@example.com
--   Asher   — asher@example.com
--
-- This is demo authentication only. Any user can switch between accounts
-- from the dashboard. See ARCHITECTURE.md for limitations.

insert into users (id, name, email) values
  ('11111111-1111-1111-1111-111111111111', 'Zaroon', 'zaroon@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'Asher',  'asher@example.com')
on conflict (email) do nothing;

insert into documents (id, title, content, owner_id) values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'Welcome to Draftly',
    '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Welcome to Draftly, your collaborative document workspace."}],"direction":null}]}',
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'Product notes',
    '{"type":"doc","content":[{"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Meeting notes"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Draft rich-text documents"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Share with teammates"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Autosave keeps your work safe"}]}]}]}]}',
    '11111111-1111-1111-1111-111111111111'
  )
on conflict (id) do nothing;

-- Asher has edit access to Zaroon's "Welcome to Draftly" document.
insert into document_shares (document_id, shared_with_user_id, permission) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'edit')
on conflict (document_id, shared_with_user_id) do nothing;

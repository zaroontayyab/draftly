# Architecture

## Overview

Draftly is a Next.js 16 App Router application providing collaborative rich-text document editing. It follows a client-server architecture where Next.js API routes handle all data access, and React client components manage UI state and user interactions.

## System Diagram

```
┌─────────────┐      HTTP/JSON       ┌─────────────────────────┐
│   Browser   │◄────────────────────►│   Next.js API Routes    │
│  (Client)   │                      │   (Server)              │
└─────────────┘                      └─────────────┬───────────┘
                                                  │ Supabase JS
                                                  ▼
                                      ┌─────────────────────────┐
                                      │   Supabase (PostgreSQL) │
                                      │  users / documents /    │
                                      │  document_shares tables │
                                      └─────────────────────────┘
```

## Layer Breakdown

### Presentation Layer (`src/components/`)
- **Editor** — TipTap wrapper with toolbar (bold, italic, underline, headings, lists, undo/redo, save)
- **ShareModal** — Share document via email; list collaborators; revoke access
- **Sidebar** — Navigation, demo account switching
- **UI primitives** — shadcn/ui (Button, Input, Dialog, Card, Badge)

### Application Layer (`src/app/`)
- **Route handlers** — RESTful API endpoints for documents, shares, users, demo auth
- **Pages** — Dashboard (document listing), Document editor (server-validated access)
- **Layout** — Root layout with Geist fonts and metadata

### Data Access Layer (`src/lib/`)
- **supabase/server.ts** — Server-side Supabase client (anonymous key)
- **auth/demo.ts** — Demo cookie-based authentication
- **api/helpers.ts** — `requireDemoUser()`, `json()`, `getDocumentAccess()`
- **documents/import.ts** — Plain text / Markdown → TipTap JSON conversion
- **validation.ts** — Title, email, file validation

### Data Layer (`supabase/`)
- **001_initial.sql** — Schema: users, documents, document_shares with foreign keys
- **seed.sql** — Demo users (Zaroon, Asher) and seed documents

## Data Flow

### Document Creation (POST /api/documents)
1. Client calls `fetch('/api/documents', { method: 'POST', body: { title, content } })`
2. Route handler calls `requireDemoUser()` → validates demo cookie
3. Validates title via `validateTitle()`
4. Inserts into `documents` table with `owner_id = current user`
5. Returns created document with `201`

### Document Editing (PATCH /api/documents/[id])
1. Client calls `fetch('/api/documents/[id]', { method: 'PATCH', body: { title?, content? } })`
2. Route handler calls `requireDemoUser()` then `getDocumentAccess()` → verifies ownership/access
3. If role !== 'owner' and title is being changed → 403
4. Applies updates, returns updated document

### Document Sharing (POST /api/shares)
1. Client calls `fetch('/api/shares', { method: 'POST', body: { documentId, email } })`
2. Validates document ownership (current user must be owner)
3. Resolves email to a demo user via `findDemoUserByEmail()`
4. Rejects self-sharing and duplicates (400), nonexistent users (404), non-owners (403)
5. Inserts into `document_shares` table

### Access Revocation (DELETE /api/shares/[id])
1. Client calls `fetch('/api/shares/[id]', { method: 'DELETE' })`
2. Fetches share record with inner join on `documents.owner_id`
3. Verifies `document.owner_id === current user` → 403 if not owner
4. Deletes share record

### Document Listing (GET /api/documents)
1. Fetches owned documents (`owner_id = current user`)
2. Fetches all share records to build `sharedDocIdSet` (for `shared` flag)
3. Fetches shares where `shared_with_user_id = current user` for the shared-with-me list
4. Merges owned + shared documents, applies search filter and sort

## Security Model

### Authentication
- Demo authentication via `draftly_demo_user` HTTP-only cookie
- Cookie can be forged by the client (demo limitation)
- Every mutating route re-verifies ownership/access before writing

### Authorization
- **Document owners**: Full access (read, write, rename, delete, share, revoke)
- **Editors (shared users)**: Read + content write only (no title change, no delete, no share management)
- **Unauthenticated**: 401 on all API routes
- **Unauthorized**: 403 for owner-only operations, 404 for non-accessible documents

### Row-Level Security
The application layer enforces all access control. Database RLS policies are not used; instead, `getDocumentAccess()` validates ownership and sharing on every request.

## API Design

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/documents` | GET | Demo user | List owned + shared documents |
| `/api/documents` | POST | Demo user | Create a new document |
| `/api/documents/[id]` | GET | Demo user | Get document + collaborators |
| `/api/documents/[id]` | PATCH | Demo user | Update title/content (owner for title) |
| `/api/documents/[id]` | DELETE | Demo user | Delete document (owner only) |
| `/api/shares` | POST | Demo user | Share document with user |
| `/api/shares/[id]` | DELETE | Demo user | Revoke share (owner only) |
| `/api/demo/switch` | GET/POST | None | Switch demo account (sets cookie) |
| `/api/users` | GET | Demo user | List demo users + current |

## Performance Considerations

- **Auto-save**: Debounced 1-second timeout batches rapid editor changes
- **Document listing**: Single query for owned documents + share records; shared documents fetched separately
- **Dynamic rendering**: Document editor page uses `export const dynamic = 'force-dynamic'` to prevent stale caching
- **Static pages**: Landing page and dashboard shell are statically prerendered where possible

## Limitations (Demo Scope)

- Authentication is cookie-based and forgeable (demo only)
- No real-time collaboration (no WebSockets; auto-save is the sync mechanism)
- No file attachments, comments, or revision history
- No password reset, email verification, or user registration

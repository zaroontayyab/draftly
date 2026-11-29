# Draftly

A lightweight collaborative document workspace built with Next.js, TipTap, and Supabase. Draftly lets users create, edit, share, and collaborate on rich-text documents in real time with demo authentication.

## Features

- **Rich-text editing** — TipTap-powered editor with bold, italic, underline, headings, lists, undo/redo
- **Document management** — Create, rename, delete, and search documents
- **Sharing & collaboration** — Share documents with other demo users via email; collaborators get edit access
- **Access control** — Owner-only editing for titles; owners can share and revoke access; editors can modify content but not titles
- **File import** — Import `.txt` and `.md` files (max 5 MB) as new documents
- **Demo authentication** — Switch between demo accounts (Zaroon, Asher) without signing up
- **Auto-save** — Documents save automatically with debounced writes

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Editor**: TipTap (starter-kit, underline, placeholder extensions)
- **Styling**: Tailwind CSS, shadcn/ui components
- **Database**: Supabase (PostgreSQL, Row Level Security)
- **Testing**: Vitest (unit/API tests), Playwright (E2E tests)
- **Language**: TypeScript

## Project Structure

```
draftly/
├── src/
│   ├── app/
│   │   ├── api/                    # API route handlers
│   │   │   ├── documents/          # Document CRUD + listing
│   │   │   ├── shares/             # Document sharing
│   │   │   ├── demo/switch         # Demo auth switching
│   │   │   └── users/              # Demo user listing
│   │   ├── dashboard/              # Document list page
│   │   ├── documents/[id]/         # Document editor page
│   │   ├── layout.tsx              # Root layout
│   │   └── page.tsx                # Landing page (redirects to dashboard)
│   ├── components/
│   │   ├── editor/                 # TipTap editor component
│   │   ├── layout/                 # Sidebar layout
│   │   ├── sharing/                # Share modal
│   │   └── ui/                     # shadcn/ui primitives
│   ├── lib/
│   │   ├── auth/demo.ts            # Demo authentication
│   │   ├── api/helpers.ts          # API helpers (auth, json, access)
│   │   ├── documents/import.ts     # Text/markdown to TipTap conversion
│   │   ├── supabase/server.ts      # Supabase server client
│   │   ├── validation.ts           # Input validation
│   │   └── utils.ts                # Utility functions
│   └── types/
│       └── index.ts                # TypeScript type definitions
├── supabase/
│   ├── migrations/
│   │   └── 001_initial.sql         # Database schema
│   └── seed.sql                    # Seed data
├── tests/
│   ├── api/documents.test.ts       # API route tests (17 tests)
│   ├── e2e/app.spec.ts             # Playwright E2E tests (4 tests)
│   ├── lib/import.test.ts          # TipTap conversion tests (4 tests)
│   └── lib/validation.test.ts      # Validation tests (10 tests)
├── playwright.config.ts            # Playwright configuration
├── vitest.config.ts                # Vitest configuration
└── next.config.ts                  # Next.js configuration
```

## Getting Started

### Prerequisites

- Node.js 20+
- npm (bun not supported due to peer dependency conflicts)

### Installation

```bash
npm install
```

### Supabase Configuration

Draftly requires Supabase environment variables. Create a `.env.local` file:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Database Setup

Apply the migration and seed data:

```bash
# Using Supabase CLI
supabase db reset

# Or manually apply supabase/migrations/001_initial.sql and supabase/seed.sql
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo Accounts

| User | Email |
|------|-------|
| Zaroon | zaroon@example.com |
| Asher | asher@example.com |

Switch between accounts using the sidebar or the `/api/demo/switch?userId=...` endpoint.

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run test` | Run Vitest unit tests |
| `npx playwright test` | Run Playwright E2E tests |

## Testing

### Unit Tests (Vitest)

```bash
npm run test
```

Covers API routes (document CRUD, sharing, access control), TipTap document conversion, and input validation.

### E2E Tests (Playwright)

```bash
npx playwright test
```

Covers dashboard flows: document listing, creation, search, and user switching.

## Database Schema

### `users`
- `id` (UUID, PK) — Demo user identifier
- `name` (text) — Display name
- `email` (text) — Email address

### `documents`
- `id` (UUID, PK) — Document identifier
- `title` (text) — Document title
- `content` (JSONB) — TipTap JSON document content
- `owner_id` (UUID, FK → users.id) — Document owner
- `created_at`, `updated_at` (timestamptz)

### `document_shares`
- `id` (UUID, PK) — Share record identifier
- `document_id` (UUID, FK → documents.id) — Shared document
- `shared_with_user_id` (UUID, FK → users.id) — Recipient user
- `permission` (text) — Access level (edit)
- `created_at` (timestamptz)

## Architecture Notes

- **Demo authentication** uses a client-set cookie (`draftly_demo_user`). All route handlers re-verify document ownership/sharing before mutating data.
- **Auto-save** uses a debounced 1-second timeout to batch rapid edits into single API writes.
- **File import** converts plain text and Markdown headings into TipTap JSON via `textToTipTapDocument`.
- **Access control** is enforced at the API layer: owners can rename/share/delete; editors can modify content only.

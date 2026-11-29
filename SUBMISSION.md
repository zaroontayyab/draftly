# Submission

## Project: Draftly

Draftly is a lightweight collaborative document workspace built with Next.js 16, TipTap, and Supabase. It enables users to create, edit, share, and collaborate on rich-text documents with demo authentication.

## What Was Built

### Core Features
- **Rich-text document editor** — TipTap-based with formatting toolbar (bold, italic, underline, headings, lists, undo/redo)
- **Document CRUD** — Create, read, update, delete documents
- **Sharing & collaboration** — Share documents with other demo users; collaborators get edit access
- **Access control** — Owner-only title editing and share management; editors can modify content only
- **File import** — Import `.txt` and `.md` files as new documents
- **Demo authentication** — Switch between Zaroon and Asher demo accounts
- **Auto-save** — Debounced automatic document saving

### API Routes
| Endpoint | Methods | Auth |
|----------|---------|------|
| `/api/documents` | GET, POST | Demo user |
| `/api/documents/[id]` | GET, PATCH, DELETE | Demo user |
| `/api/shares` | POST | Demo user |
| `/api/shares/[id]` | DELETE | Demo user |
| `/api/demo/switch` | GET, POST | None |
| `/api/users` | GET | Demo user |

### Tests
- **Vitest unit tests**: 31 tests passing (API routes, TipTap conversion, validation)
- **Playwright E2E tests**: 4 tests passing (dashboard flows)
- **TypeScript**: Zero errors in `src/` and `tests/`
- **Production build**: Passes with full type checking

## How to Run

```bash
# Install dependencies
npm install

# Configure Supabase (create .env.local)
echo "NEXT_PUBLIC_SUPABASE_URL=your_url" > .env.local
echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key" >> .env.local

# Set up database
# Apply supabase/migrations/001_initial.sql and supabase/seed.sql

# Run development server
npm run dev

# Run unit tests
npm run test

# Run E2E tests
npx playwright test

# Production build
npm run build
```

## Demo Credentials

| User | Email |
|------|-------|
| Zaroon | zaroon@example.com |
| Asher | asher@example.com |

Switch accounts via the sidebar "Switch to ..." buttons or `/api/demo/switch?userId=<id>`.

## Test Results

```
Vitest:  31 passed, 0 failed (3 test files)
TypeScript: 0 errors in src/ and tests/
Build:   Passes with full type checking
Playwright: 4 passed, 0 failed
```

## Documentation

- `README.md` — Project overview, setup, features, API reference
- `ARCHITECTURE.md` — System design, data flow, security model, API design
- `AI-WORKFLOW.md` — AI-assisted vs manual development breakdown
- `SUBMISSION.md` — This file
- `VIDEO-LINK.md` — Video demo link (pending)

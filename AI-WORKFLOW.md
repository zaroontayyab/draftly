# AI Workflow

## Overview

This document describes how AI assistance was used during the development of Draftly. AI was used as a coding assistant for scaffolding, debugging, and documentation, while architectural decisions and core logic were driven by the developer.

## AI-Assisted Tasks

### Scaffolding & Boilerplate
- Initial Next.js project structure and configuration (`next.config.ts`, `tsconfig.json`, `tailwind.config`)
- shadcn/ui component integration (Button, Input, Dialog, Card, Badge)
- Vitest and Playwright test configuration

### API Route Implementation
- Route handler templates for documents, shares, users, and demo auth
- Mock Supabase chain factory for unit tests (`buildChain` with `select`, `eq`, `insert`, `update`, `delete`, `single`, `then`)
- Input validation functions (title, email, file)

### Debugging & Fixes
- **Build errors**: Identified and fixed TypeScript errors in components (toggle arrow braces, JSX containers)
- **Test mock issues**: Fixed `buildChain` `then()` not calling `resolve` (caused DELETE test timeouts); added `lastInserted` tracking so `insert().single()` returns the inserted row; enriched inserted rows with `users` join data
- **Sharing logic bug**: Fixed `GET /api/documents` to filter shared documents by `shared_with_user_id = current user` instead of returning all shared documents to all users
- **TypeScript errors**: Fixed `Request` vs `NextRequest` type mismatch in test `makeRequest` helper; replaced `Record<string, unknown>` with typed `TipTapBlock` interface in `import.ts`
- **Playwright E2E**: Fixed route mocking patterns (`**/api/documents**` vs `**/api/documents`); replaced `getByRole('dialog')` with `getByRole('heading')` (custom Dialog component lacks `role="dialog"`); replaced `getByLabel` with `getByPlaceholder` (Label/Input lack `htmlFor`/`id` association)

### Documentation
- README.md, ARCHITECTURE.md, AI-WORKFLOW.md, SUBMISSION.md, VIDEO-LINK.md

## Manual Development (No AI)

- Database schema design (`supabase/migrations/001_initial.sql`, `seed.sql`)
- Access control logic (`getDocumentAccess` in `src/lib/api/helpers.ts`)
- Owner/editor permission model (title editing restricted to owners)
- TipTap editor configuration and toolbar
- Auto-save debounce logic
- Test assertions and edge case coverage
- E2E test scenarios and assertions

## AI Tools Used

- **Kilo** (AI coding assistant) — code generation, debugging, refactoring, test writing, documentation

## Lessons Learned

1. **Mock `then()` must call `resolve`**: When mocking chainable query builders for `await`, the `then()` method must invoke the resolve callback, otherwise `await` hangs indefinitely.
2. **Custom UI components may lack accessibility roles**: The shadcn/ui Dialog wrapper doesn't set `role="dialog"`, so Playwright's `getByRole('dialog')` doesn't work. Use text/heading selectors instead.
3. **Label/Input association requires `htmlFor`/`id`**: shadcn/ui's Label and Input components don't link via `for`/`id`, so `getByLabel` doesn't work in Playwright. Use `getByPlaceholder` or direct input selectors.
4. **Route glob patterns in Playwright**: `**/api/documents` doesn't match URLs with query strings; use `**/api/documents**` to match paths with `?search=...`.

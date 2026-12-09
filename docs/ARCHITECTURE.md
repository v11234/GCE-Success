# GCE Success — System Architecture

## Architectural Principles

1. **Server-First Next.js App Router:** Server Components by default; Client Components only where browser interactivity is required.
2. **Modular Domain Boundaries:** Business logic lives in `modules/` and external integrations in `services/`, keeping UI components focused on presentation.
3. **Server-Enforced Security:** Every Server Action and API route validates input with Zod, authenticates via Clerk, checks PostgreSQL RBAC (`UserRole`), and enforces DB-driven subscription entitlements.
4. **Strict Answer-Key Isolation:** Confidential answer keys and marking schemes live in the `AnswerKey` table and are never selected in student-facing question payloads before submission.
5. **Immutable Examination Snapshots:** Starting a mock exam persists an `ExamAttemptSnapshot` and server-controlled `expiresAt`. Expiry is enforced server-side via hybrid lazy finalization + scheduled sweep.
6. **Graceful Degradation:** Optional infrastructure (Upstash Redis, Resend, Sentry, Gemini, CamPay, R2) exposes runtime capability flags in `lib/env.ts` so local development never crashes on missing optional keys, while never simulating fake payments or fake auth in production.

## Directory Layout

- `app/` — App Router route groups: `(marketing)`, `(auth)`, `(student)`, `teacher`, `admin`, `api`
- `components/` — Reusable UI primitives (`ui/`), shared helpers (`shared/`), and feature UIs (`marketing/`, `dashboard/`, etc.)
- `modules/` — Server-side domain logic (added progressively per phase)
- `services/` — External service adapters (`ai/`, `payments/`, `storage/`, `email/`)
- `lib/` — Prisma client (`prisma.ts`), environment validation (`env.ts`), utilities (`utils.ts`), auth/RBAC/entitlement helpers
- `prisma/` — Relational schema (`schema.prisma`), migrations, and clearly labeled sample seed (`seed.ts`)
- `tests/` — Vitest unit/integration tests and Playwright E2E tests

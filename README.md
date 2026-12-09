# GCE Success

**Learn. Practise. Improve.**

GCE Success is a web-based learning and examination preparation platform built for Cameroon GCE **Ordinary Level (O Level)** and **Advanced Level (A Level)** students.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling:** Tailwind CSS v4, Radix UI primitives, Lucide icons, `next-themes`
- **Database:** PostgreSQL (Neon) with Prisma ORM
- **Authentication:** Clerk (`@clerk/nextjs`) + PostgreSQL multi-role RBAC
- **Storage:** Cloudflare R2 (private/signed PDFs & question diagrams)
- **AI Tutor:** Google Gemini behind a provider-agnostic adapter
- **Payments:** CamPay (MTN Mobile Money & Orange Money prepaid passes in XAF)
- **Testing:** Vitest (unit/integration) & Playwright (E2E)

## Getting Started

1. Copy `.env.example` to `.env.local` and configure your environment variables:
   ```bash
   cp .env.example .env.local
   ```
2. Generate the Prisma client and apply migrations (requires `DATABASE_URL`):
   ```bash
   npx prisma generate
   npx prisma migrate dev
   npx tsx prisma/seed.ts
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run lint` — Run ESLint
- `npx tsc --noEmit` — TypeScript check
- `npm test` — Run Vitest unit/integration tests

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [Implementation Progress](docs/IMPLEMENTATION_PROGRESS.md)

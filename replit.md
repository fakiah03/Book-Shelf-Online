# Shelfwood Books

A literary independent-bookstore website with a public storefront, customer cart/checkout/orders, and admin catalog/order management.

## Architecture

- **Monorepo**: pnpm workspace.
- **Frontend** (`artifacts/bookstore`): React + Vite + TanStack Query + Wouter + Framer Motion + shadcn/ui. Theme uses a warm bookstore palette with Playfair Display + DM Sans typography. Path-routed under `/`.
- **Backend** (`artifacts/api-server`): Express 5, Drizzle ORM, PostgreSQL. Logs via pino.
- **Generated client/zod** (`lib/api-client-react`, `lib/api-zod`): Auto-generated from `lib/api-spec/openapi.yaml` via orval. Run `pnpm --filter @workspace/api-spec run codegen` after spec changes.
- **DB schema** (`lib/db/src/schema`): `books`, `users`, `cart_items`, `orders`, `order_items`. Push with `pnpm --filter @workspace/db run push`.

## Authentication & roles

- **Clerk** (Replit-managed). Frontend uses `@clerk/react` with a custom shadcn-themed appearance; backend uses `@clerk/express`.
- `/me` endpoint bootstraps a row in `users` from Clerk on first call and returns `{ signedIn, role }`.
- Roles are `customer` (default) or `admin`. To make a user an admin, set the `ADMIN_EMAILS` environment variable on the API server (comma-separated email allowlist) — the matching user becomes admin on next `/me` call.
- Customer-only routes: `/cart`, `/checkout`, `/orders`, `/orders/:id`. Admin-only routes: `/admin`, `/admin/books`, `/admin/orders`. Backend enforces with `requireUser` / `requireAdmin` middleware.

## Pages

- `/` — public hero + featured / new arrivals / genre browse (signed-in users redirect to `/shop` or `/admin`).
- `/shop` — searchable, genre-filterable book grid.
- `/books/:id` — book detail with add-to-cart.
- `/cart`, `/checkout`, `/orders`, `/orders/:id` — customer flow.
- `/sign-in`, `/sign-up` — Clerk path-routed inside a branded layout.
- `/admin` — sales / orders / low-stock dashboard.
- `/admin/books` — full CRUD over the catalog.
- `/admin/orders` — order list with status filter and inline status updates.

## Seed data

10 hand-written books with AI-generated cover art live in `artifacts/bookstore/public/covers/`. Re-run with `pnpm exec tsx artifacts/api-server/src/scripts/seed.ts` (skips if books already exist).

## Common commands

```bash
pnpm --filter @workspace/api-spec run codegen        # regenerate client + zod after openapi.yaml changes
pnpm --filter @workspace/db run push                 # push schema changes
pnpm exec tsx artifacts/api-server/src/scripts/seed.ts  # seed books
pnpm --filter @workspace/bookstore exec tsc --noEmit # typecheck frontend
pnpm --filter @workspace/api-server run typecheck    # typecheck backend
```

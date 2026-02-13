# KidsBank

## Overview

KidsBank is a kid-friendly personal finance app that lets parents manage virtual bank accounts for their children. Each child gets an account with customizable "buckets" (Spend, Save, Give categories) and the ability to track deposits and withdrawals. The app features a colorful, playful UI designed for families.

The stack is a full-stack TypeScript monorepo: React frontend with shadcn/ui components, Express backend, PostgreSQL database with Drizzle ORM, and Zod for shared validation.

## User Preferences

Preferred communication style: Simple, everyday language.

Additional coding conventions:
- All money values are stored as integer cents (`amountCents`) in the database/API, but displayed as dollars in the UI
- All fetch calls must include `credentials: "include"`
- API routes must use the shared route definitions from `@shared/routes` (e.g., `api.accounts.list.path`) and `buildUrl` for parameterized routes with `:id`
- Add `data-testid` attributes to interactive elements and key text displays
- Use existing shadcn/ui components from `client/src/components/ui/` — don't install new UI libraries unless truly needed
- Validate API responses on the client using Zod schemas defined in the shared routes

## System Architecture

### Directory Structure
- `client/` — React SPA (Vite-based)
- `server/` — Express API server
- `shared/` — Shared TypeScript types, Zod schemas, and route definitions used by both client and server
- `migrations/` — Drizzle-generated database migrations

### Frontend (`client/src/`)
- **Framework**: React 18 with TypeScript, bundled by Vite
- **Routing**: Wouter (lightweight client-side router) with 4 pages: Dashboard (`/`), Transactions (`/transactions`), Buckets (`/buckets`), Accounts (`/accounts`)
- **State Management**: TanStack React Query for server state; no global client state library
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives with Tailwind CSS
- **Styling**: Tailwind CSS with CSS variables for theming, supports light/dark mode. Custom kid-friendly design using Fraunces (display) and Nunito (body) fonts
- **Path aliases**: `@/` → `client/src/`, `@shared/` → `shared/`, `@assets/` → `attached_assets/`

### Backend (`server/`)
- **Framework**: Express 5 on Node.js with TypeScript (run via `tsx`)
- **API Pattern**: RESTful JSON API under `/api/*` prefix. Route definitions and Zod validation schemas are shared between client and server via `shared/routes.ts`
- **Storage Layer**: `server/storage.ts` defines an `IStorage` interface abstracting all database operations. The implementation uses Drizzle ORM queries against PostgreSQL
- **Dev Server**: Vite dev server is middleware-mounted on Express in development for HMR. In production, the built static files are served from `dist/public/`
- **Build**: Custom build script (`script/build.ts`) uses Vite for client and esbuild for server, outputting to `dist/`

### Database
- **Database**: PostgreSQL (required, connection via `DATABASE_URL` environment variable)
- **ORM**: Drizzle ORM with `drizzle-zod` for automatic Zod schema generation from table definitions
- **Schema** (`shared/schema.ts`): Four tables:
  - `users` — UUID primary key, display name (for both parents and kids)
  - `accounts` — Serial ID, name, owner reference to users
  - `buckets` — Serial ID, account reference, category (spend/save/give), name, sort order
  - `transactions` — Serial ID, account reference, optional bucket reference, amount in cents, description, timestamps
- **Migrations**: Use `drizzle-kit push` (`npm run db:push`) to sync schema to database
- **Seeding**: Auto-seeds sample data (2 kids with accounts and default buckets) on first request if database is empty

### Shared Layer (`shared/`)
- `schema.ts` — Drizzle table definitions, relations, insert schemas (via `drizzle-zod`), and TypeScript types
- `routes.ts` — Typed API route contract with method, path, input validation schema, and response schemas for each endpoint. Includes a `buildUrl` helper for parameterized paths

### Key Custom Hooks (Client)
- `use-accounts.ts` — CRUD for accounts + dashboard summary endpoint
- `use-buckets.ts` — CRUD for buckets scoped to an account
- `use-transactions.ts` — CRUD for transactions scoped to an account
- `use-users.ts` — List and create users

### Key Custom Components (Client)
- `KidsBankShell` — App shell with sidebar navigation and theme toggle
- `MoneyField` — Dollar input that converts to/from cents
- `StatPill` — Gradient stat display card
- `EmptyState` — Friendly empty state with icon and optional action
- `ConfirmDialog` — Reusable confirmation modal

## External Dependencies

### Required Services
- **PostgreSQL Database**: Connected via `DATABASE_URL` environment variable. Used with `pg` (node-postgres) Pool and Drizzle ORM. Session storage also uses `connect-pg-simple`

### Key NPM Packages
- **Frontend**: React, Wouter, TanStack React Query, Radix UI (full suite), Tailwind CSS, class-variance-authority, recharts, react-day-picker, embla-carousel-react, react-hook-form, vaul (drawer)
- **Backend**: Express 5, drizzle-orm, drizzle-zod, pg, zod, nanoid, express-session
- **Shared**: Zod (validation), drizzle-zod (schema generation)
- **Dev**: Vite, esbuild, tsx, TypeScript, drizzle-kit, Replit Vite plugins

### Replit-Specific
- `@replit/vite-plugin-runtime-error-modal` — Runtime error overlay in dev
- `@replit/vite-plugin-cartographer` and `@replit/vite-plugin-dev-banner` — Dev-only Replit integration plugins
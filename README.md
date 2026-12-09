# UniklifeOps — Event Operations Management Platform

**Multi-tenant SaaS platform for end-to-end event operations management.** Built for organizations that run recurring, multi-city event programs (conferences, exhibitions, workshops, corporate events). Covers every stage from pre-event planning through on-site execution to post-event financial analysis.

> Live at: [Cloudflare Pages](https://uniklife-ops.pages.dev) · Repo: [VenkateshG00/Uniklife_Ops](https://github.com/VenkateshG00/Uniklife_Ops)

---

## Features

### Core Event Management
- **Event CRUD** — Create, edit, cancel events with categories, venues, dates, and assigned managers
- **Operation Plans** — Per-event plans with setup/dispatch deadlines, reporting times, and overall readiness tracking
- **Material Checklists** — Track 11 quantity stages per item (required → reserved → packed → dispatched → received → venue-verified → returned), with photo uploads
- **Shortage Workflow** — Request/approve/reject material shortages with an immutable audit trail
- **Task Management** — Prioritized tasks with deadlines, assignees, escalation states, and dependency chains
- **Staff Assignments** — Assign staff to events by role (manager, coordinator, tech lead, volunteer, security, other)

### Financial Operations
- **Budget Module** — Line-item budgets with categories (venue, logistics, marketing, food, decor, equipment, staffing, misc), vendor tracking, and GST support (CGST+SGST intra-state, IGST inter-state, all 5 rate slabs)
- **Budget Approvals** — Request/approve/reject workflow with cascade status updates
- **Revenue Tracking** — Ticket tier pricing with seats available/sold, GST, and revenue adjustments (refunds, discounts, fees, sponsorships)
- **P&L Dashboard** — Real-time profit & loss with gross/net revenue, expense breakdown by category, margin calculation, break-even analysis, and Recharts visualizations
- **Ad Campaign / Lead Funnel** — Track spend, leads generated, contacts, payment links, and paid registrations per platform (Google, Meta, LinkedIn, Instagram, YouTube, Twitter, Other)

### Multi-City Tour Operations
- **Tour Grouping** — Group events into tours by program and year (supports BOSS, UBM, MSGB, VK-M programs)
- **Tour P&L Rollup** — Aggregate financial data across all events in a tour
- **Shared Costs** — Tour-level expenses split across events (equal, proportional-to-revenue, or manual allocation)
- **Program History** — Cross-edition comparison with margin, CPL, conversion rate trends

### Post-Event & Analytics
- **Upsell Tracking** — Track cross-event purchases and downstream revenue
- **Attendee Management** — Registration tracking with QR ticket codes and check-in functionality
- **Payment Collection** — Track on-site payments (cash, UPI, card, bank transfer, other)
- **Excel Export** — Single-sheet and multi-sheet Excel export via XLSX
- **Activity Log** — Immutable audit trail with auto-triggers on checklist status, shortage, plan phase, and event close

### Organization & Team
- **Multi-Tenancy** — Full organization isolation via `organization_id` on every table + Supabase RLS
- **Role-Based Access (RBAC)** — 6 roles: `super_admin`, `event_manager`, `office_staff`, `onsite_staff`, `procurement_staff`, `read_only`
- **Staff Onboarding** — Invite links with 7-day expiry via Supabase Edge Functions
- **Vendor Management** — Supplier directory with categories and contact info
- **Templates** — Reusable operation templates and task templates by program

### Real-Time & PWA
- **Real-Time Sync** — Supabase Realtime subscriptions on 9 tables with automatic React Query cache invalidation
- **Progressive Web App** — Installable with offline caching (NetworkFirst for API, CacheFirst for fonts), iOS/Android support
- **Notifications** — 7 notification types (issues, shortages, overdue tasks, assigned tasks, updated tasks, shortage responses)
- **Online/Offline Indicator** — Tracks connectivity with pending sync count display

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TypeScript 7, Vite 8 |
| **Styling** | Tailwind CSS 3.4, custom design tokens (brand/accent/gold/status palettes), Urbanist font |
| **State** | Zustand 5 (auth + UI), TanStack React Query 5 (server state) |
| **Backend** | Supabase (PostgreSQL 15, Auth, RLS, Realtime, Storage, Edge Functions) |
| **Charts** | Recharts 3 |
| **Forms** | React Hook Form 7 + Zod 4 validation |
| **Icons** | Lucide React |
| **Export** | XLSX (SheetJS) |
| **Testing** | Vitest 5, Testing Library |
| **Linting** | oxlint |
| **CI/CD** | GitHub Actions (lint → type-check → test → build) |
| **Hosting** | Cloudflare Pages |
| **PWA** | vite-plugin-pwa + Workbox |

---

## Project Structure

```
src/
├── App.tsx                    # Router with 21 lazy-loaded routes + AuthGate
├── main.tsx                   # Entry point, React Query + PWA registration
├── index.css                  # Tailwind base + custom component classes
│
├── components/
│   ├── layout/                # AppLayout, Header (notifications), Sidebar (role-filtered nav)
│   ├── ui/                    # ActivityFeed, Badge, KpiCard, Modal, ReadinessGauge
│   ├── ErrorBoundary.tsx      # Global error boundary
│   ├── PwaUpdatePrompt.tsx    # Service worker update banner
│   └── RoleGuard.tsx          # Route-level RBAC wrapper
│
├── hooks/                     # 25 React Query hooks wrapping services
│   ├── useAuth.ts             # Session init + auth state listener
│   ├── usePnL.ts              # Computed P&L from budget + revenue queries
│   ├── useRealtimeSync.ts     # App-wide realtime → cache invalidation bridge
│   └── ...                    # useEvents, useBudget, useRevenue, useTasks, etc.
│
├── services/                  # 17+ Supabase service modules (raw DB calls)
│   ├── activity.ts            # Activity log + realtime subscription
│   ├── approval.ts            # Budget approval workflow
│   ├── programHistory.ts      # Cross-event analytics + edition P&L
│   └── ...                    # events, budget, revenue, checklist, shortage, etc.
│
├── stores/
│   ├── authStore.ts           # Zustand: session, profile, role helpers (persisted)
│   └── uiStore.ts             # Zustand: sidebar, active event, online status (persisted)
│
├── lib/
│   ├── supabase.ts            # Typed Supabase client
│   ├── database.types.ts      # Generated Supabase types
│   ├── utils.ts               # Formatting, date helpers, readiness calc, INR currency
│   ├── rbac.ts                # Role definitions + hasRole checker
│   └── exportExcel.ts         # Single/multi-sheet Excel export
│
├── types/index.ts             # 548 lines of TypeScript interfaces
│
└── pages/                     # 22+ page components
    ├── DashboardPage.tsx       # KPIs, upcoming events, activity feed
    ├── LoginPage.tsx           # Supabase auth
    ├── JoinPage.tsx            # Staff invite acceptance
    ├── events/                 # Event list, create, edit modal
    ├── operations/             # Budget, Revenue, P&L, Checklist, Lead Funnel,
    │                           # Tour P&L, Upsell, Shortage, Approval, Control Center
    └── reports/                # Reports dashboard, Program History comparison
```

---

## Database Schema

**22 tables** across 28 migrations on Supabase PostgreSQL 15.

### Core Entities
- `organizations` — Multi-tenant root with JSONB settings
- `profiles` — User accounts (extends `auth.users`) with role + org_id
- `events` — Central event entity with status, phase, tour linkage
- `event_operation_plans` — 1:1 per event with readiness tracking

### Operations
- `event_checklist_items` — Material tracking (11 quantity columns)
- `event_tasks` — Task management with dependencies and escalation
- `event_staff_assignments` — Staff-to-event mapping
- `shortage_requests` / `shortage_request_actions` — Shortage workflow + audit trail
- `event_activity_log` — Immutable event audit trail with auto-triggers

### Financial
- `event_budget_items` — Cost line items with GST (CGST+SGST/IGST)
- `budget_approvals` — Approval workflow
- `event_revenue_tiers` — Ticket pricing and seat tracking
- `event_revenue_adjustments` — Refunds, discounts, fees, sponsorships
- `event_ad_campaigns` — Lead funnel spend and conversion tracking
- `event_tours` / `tour_shared_costs` — Multi-city tour grouping
- `event_upsells` — Cross-event purchase tracking

### Supporting
- `material_categories` / `material_catalog` — Reusable item definitions
- `inventory_catalog` / `inventory_stock_movements` — Warehouse stock ledger
- `operation_templates` — Reusable event templates
- `task_templates` / `task_template_items` — Reusable task sets by program
- `vendors` — Supplier directory
- `event_attendees` — Attendee registration + QR check-in
- `event_payments` — On-site payment collection
- `staff_invites` — Onboarding invite links

### Security
- **RLS on every table** via `get_auth_org_id()` / `get_auth_role()` SECURITY DEFINER functions
- **28 performance indexes** on common query patterns
- **CHECK constraints** on all quantity, percentage, and amount columns
- **Enums** for status fields (event, task, shortage, payment, budget categories)

---

## Getting Started

### Prerequisites
- Node.js 22+
- npm
- Supabase project (or local Supabase CLI)

### Installation

```bash
git clone https://github.com/VenkateshG00/Uniklife_Ops.git
cd Uniklife_Ops
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Database Setup

Apply all migrations to your Supabase project:

```bash
supabase db push
```

### Development

```bash
npm run dev          # Start dev server (Vite, port 5173)
npm run build        # Production build (tsc + vite build)
npm run preview      # Preview production build locally
```

### Testing & Quality

```bash
npm run test         # Run Vitest in watch mode
npm run test:ci      # Run tests once (CI mode)
npm run lint         # oxlint
npx tsc -b --noEmit  # Type check
```

---

## CI/CD Pipeline

**GitHub Actions** runs on every push/PR to `main`:

1. **Lint** — oxlint static analysis
2. **Type Check** — `tsc -b --noEmit` (zero tolerance)
3. **Test** — Vitest (90 tests covering P&L, GST, utilities, program history)
4. **Build** — Full production build

**Deployment** — Cloudflare Pages auto-deploys on push to `main`.

---

## Architecture Decisions

- **Supabase as BaaS** — Auth, Postgres, RLS, Realtime, Storage, and Edge Functions eliminate a custom backend
- **React Query for server state** — All domain data lives in the query cache with hierarchical keys and staleTime tuning (10s–5min by freshness needs)
- **Zustand for client state** — Only auth session/profile and UI preferences (sidebar, online status) in global stores
- **Realtime → cache invalidation bridge** — `useRealtimeSync` subscribes to Postgres changes on 9 tables and invalidates matching React Query keys, so components auto-refresh without polling
- **India GST compliance** — Full CGST+SGST (intra-state) / IGST (inter-state) support at all 5 rate slabs (0%, 5%, 12%, 18%, 28%) with HSN codes
- **Lazy routing** — All 21 routes use `React.lazy()` + `Suspense` for code splitting
- **PWA-first** — Installable app with Workbox caching strategies (NetworkFirst for API, CacheFirst for static assets and fonts)

---

## Programs Supported

| Code | Program |
|------|---------|
| BOSS | BOSS events |
| UBM | UBM events |
| MSGB | MSGB events |
| VK-M | VK-M events |

Each program supports multi-city tours with edition-over-edition comparison analytics.

---

## Stats

| Metric | Value |
|--------|-------|
| Source files | ~108 |
| Lines of code | ~21,600 |
| Database tables | 22 |
| Migrations | 28 |
| Hooks | 25 |
| Services | 17+ |
| Pages/Routes | 22 |
| Test cases | 90 |
| Dependencies | 18 runtime + 12 dev |

---

## License

Private — All rights reserved.

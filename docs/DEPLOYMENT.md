# MachineIQ Deployment Guide (GitHub + Supabase + Vercel)

## 1. Local Development

```bash
cd machineiq
npm install
cp .env.example .env.local
npm run dev
```

By default, MachineIQ boots cleanly in **Persistent Demo Mode** (`.data/machineiq-store.json`) with seeded multi-tenant data for **Acme Manufacturing Pvt. Ltd.** and **Bharat Precision Works Ltd.** No physical sensors or external credentials are required to explore every module.

### Demo Login Credentials
| Role | Email | Password | Organisation |
| --- | --- | --- | --- |
| Platform Super Admin | `superadmin@machineiq.demo` | `MachineIQ@2026` | Platform + Acme |
| Organisation Owner | `owner@acmemfg.demo` | `MachineIQ@2026` | Acme Manufacturing Pvt. Ltd. |
| Maintenance Manager | `maintenance@acmemfg.demo` | `MachineIQ@2026` | Acme Manufacturing Pvt. Ltd. |
| Production Manager | `production@acmemfg.demo` | `MachineIQ@2026` | Acme Manufacturing Pvt. Ltd. |
| Operator | `operator@acmemfg.demo` | `MachineIQ@2026` | Acme Manufacturing Pvt. Ltd. |
| Tenant B Owner (RLS test) | `owner@bharatprecision.demo` | `MachineIQ@2026` | Bharat Precision Works Ltd. |

## 2. Supabase Production Setup

1. Create a new project in [Supabase](https://supabase.com).
2. Run the SQL migrations in order via the Supabase SQL Editor or Supabase CLI (`supabase db push`):
   - `supabase/migrations/0001_schema.sql`
   - `supabase/migrations/0002_rls.sql`
   - `supabase/migrations/0003_functions.sql`
3. Optionally load demo seed records:
   - `supabase/seed.sql`
4. Configure environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side only — never expose to the browser)
   - `MACHINEIQ_DEMO_MODE=false`

## 3. Vercel Deployment

1. Push the repository to GitHub.
2. Import the repository in Vercel and select the `machineiq` root directory.
3. Add all variables from `.env.example` in **Project Settings → Environment Variables**.
4. Deploy. Production build command: `npm run build`.

## 4. Security Checklist

- Row Level Security (RLS) enabled on all 25 PostgreSQL tables.
- Strict tenant isolation verified by automated tests (`npm test`).
- Passwords hashed with Node `scryptSync` + per-user random salt in Demo Mode, or delegated to Supabase Auth in production.
- `SUPABASE_SERVICE_ROLE_KEY` is never referenced in client components.
- Payment gateway integrations (Razorpay / Stripe) remain in `demo_test` mode — no fake card processing is performed.

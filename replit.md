# PrognosAI Outreach CRM

Internal CRM for PrognosAI, a preventive health AI startup in India, managing data partnership outreach to ~72 pre-seeded target organisations across hospitals, labs, research institutions, and government bodies.

## Architecture

**Monorepo (pnpm workspaces):**
- `artifacts/crm` — React + Vite frontend (port 22444, base path `/`)
- `artifacts/api-server` — Express + Node.js API server (port 8080, path prefix `/api`)
- `lib/db` — Drizzle ORM schema + PostgreSQL client
- `lib/api-spec` — OpenAPI 3.0 spec
- `lib/api-zod` — Zod schemas generated from OpenAPI spec
- `lib/api-client-react` — React Query hooks generated from OpenAPI spec
- `scripts` — Database seeding scripts

## Key Features

1. **Auth System** — Cookie-based JWT (httpOnly `crm_token`), roles: `master`, `editor`, `viewer`
2. **Public Login Page** — PrognosAI branded split-layout with logo, "Request Access" link, "Forgot password?" link
3. **Forgot Password Flow** — `/forgot-password` page → sends JWT-based reset email (1hr expiry, single-use via password-hash binding) → `/reset-password` page. Uses server-side origin for reset URL (APP_PUBLIC_URL or REPLIT_DEV_DOMAIN).
4. **Access Request Flow** — Public `/request-access` page; visitors submit name, emails, role, org, reason. Admin reviews in Admin panel. Email notification sent to personal email on approve/deny.
4. **Dashboard** — Follow-up actions panel, pipeline funnel chart (Recharts), activity log
5. **Lead Finder** — Browse 72 pre-seeded orgs/contacts + Discovery mode with Hunter.io email lookup
6. **Outreach Composer** — Gemini AI email drafting, Hostinger SMTP sending, DOCX formal letters
7. **Thread Tracker** — Full communication timeline per contact (email, call, meeting, letter), with "Back to Leads" navigation
8. **Admin** — User management, template management, follow-up config, API status, Access Requests tab (approve/deny with email notification)

## Database Schema

Tables: `users`, `organisations`, `contacts`, `contact_status_log`, `communications`, `templates`, `follow_up_config`, `notifications`, `access_requests`

Org categories: `research`, `government`, `hospital`, `lab`
Contact statuses: `identified`, `contacted`, `responded`, `in_discussion`, `closed_won`, `closed_lost`
Communication types: `email_sent`, `email_received`, `call`, `meeting`, `message`, `letter_sent`

## Environment Variables / Secrets

- `DATABASE_URL` — PostgreSQL connection string (auto-provided)
- `JWT_SECRET` — JWT signing secret
- `GEMINI_API_KEY` — Google Gemini 1.5 Flash for email drafting
- `HOSTINGER_SMTP_HOST` — smtp.hostinger.com
- `HOSTINGER_SMTP_PORT` — 465
- `HOSTINGER_SMTP_PASSWORD` — Hostinger SMTP password
- `HUNTER_API_KEY` — Hunter.io for email discovery
- `HOSTINGER_IMAP_HOST` — imap.hostinger.com (future use)

## Default Credentials

- Admin: `admin@prognosai.in` / `prognosai2024` (role: master)

## Running

```bash
# Start API server (auto-builds then starts)
pnpm --filter @workspace/api-server run dev

# Start frontend
pnpm --filter @workspace/crm run dev

# Re-seed database (safe — checks if already seeded)
pnpm --filter @workspace/scripts run seed

# Push schema changes
pnpm --filter @workspace/db run push

# Regenerate API client from OpenAPI spec
pnpm --filter @workspace/api-zod run codegen
pnpm --filter @workspace/api-client-react run codegen
```

## API Routes

```
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/me
POST   /api/auth/forgot-password
POST   /api/auth/reset-password

GET    /api/users              (master only)
POST   /api/users              (master only)
PUT    /api/users/:id          (master only)
DELETE /api/users/:id          (master only)
GET    /api/users/activity     (master only)

GET    /api/dashboard/actions
GET    /api/dashboard/pipeline
GET    /api/dashboard/activity

GET    /api/organisations
POST   /api/organisations      (editor+)
GET    /api/organisations/:id
PUT    /api/organisations/:id  (editor+)
DELETE /api/organisations/:id  (editor+)

GET    /api/contacts
POST   /api/contacts           (editor+)
GET    /api/contacts/:id
PUT    /api/contacts/:id       (editor+)
DELETE /api/contacts/:id       (editor+)
PUT    /api/contacts/:id/status (editor+)

POST   /api/communications     (editor+)
DELETE /api/communications/:id (editor+)

GET    /api/templates
POST   /api/templates          (editor+)
PUT    /api/templates/:id      (editor+)
DELETE /api/templates/:id      (master only)

POST   /api/composer/draft     (editor+) — Gemini AI email drafting
POST   /api/composer/send      (editor+) — Send via Hostinger SMTP
POST   /api/composer/letter    (editor+) — Generate DOCX letter (download)
POST   /api/composer/letter/confirm (editor+) — Log letter as sent

POST   /api/discovery/search   (editor+) — Org discovery with Hunter.io

GET    /api/notifications
PUT    /api/notifications/:id/read
PUT    /api/notifications/read-all

GET    /api/config/followup
PUT    /api/config/followup    (master only)
GET    /api/config/api-status

GET    /api/export/leads       (master only, CSV download)
```

## Notes

- Vite dev proxy: `/api/*` → `http://localhost:8080`
- IMAP inbox tracking is a v2 scope item (not yet implemented)
- Discovery uses SerpAPI for web search (configure API key for live results); Hunter.io for email lookup
- Letters are generated as DOCX via the `docx` npm library

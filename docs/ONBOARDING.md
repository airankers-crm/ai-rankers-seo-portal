# Client Onboarding Guide

Welcome to The AI Rankers SEO Dashboard. This guide walks you through setting up a new client workspace.

---

## 1. Create the Client Workspace

1. Sign in at `/login?audience=admin`
2. Navigate to **Clients** → **Add new client**
3. Fill in the business details:
   - **Business name** — the client's brand name
   - **Domain** — their primary website (e.g. `example.com`)
   - **Brand accent** — hex color for their portal theme
   - **Brand mark** — 1–2 letter abbreviation shown in the sidebar
4. Click **Create workspace**

## 2. Configure Services

Each client can have different services enabled:

| Service | What it tracks |
|---------|---------------|
| Website SEO | Google Search Console rankings, clicks, impressions |
| Analytics | GA4 traffic, sessions, page views |
| Google Business Profile | Local reviews, map views, calls |

Go to the client's workspace → **Settings** → toggle services on/off.

## 3. Connect Google Integrations

1. Navigate to **Admin** → **Integrations**
2. Click **Connect Google** for the client
3. Sign in with the Google account that has access to the client's GSC/GA4/GBP
4. Select the properties to sync
5. Save the configuration

Data syncs automatically every 24 hours via the cron job. Manual sync is available from **Admin** → **Sync Health**.

## 4. Import Historical Data (Optional)

If you have existing metric data:

1. Go to the client workspace → **Metrics**
2. Click **Import CSV**
3. Download the template to see the expected format
4. Upload your CSV file
5. Review the preview and confirm import

## 5. Invite Client Users

1. Go to the client workspace → **Users** tab
2. Click **Invite user**
3. Enter their work email and select a role:
   - **Viewer** — read-only access to portal
   - **Editor** — can submit feedback and manage preferences
   - **Admin** — full client workspace access
4. The user receives an email invitation with a secure link

## 6. Publish Reports

1. Go to **Admin** → **Reports**
2. Click **Create report**
3. Select the client, upload the report PDF, and add a title
4. Click **Publish** — the report appears in the client's portal
5. Optionally click **Send notification** to alert the client

## 7. Set Goals

1. Go to the client workspace → **Goals**
2. Click **Add goal**
3. Select a metric, set the target value and deadline
4. Goals show progress bars in the client portal overview

---

## Client Portal Features

Once set up, clients can:

- **Overview** — see key metrics with sparklines and trends
- **Website SEO** — drill into ranking and click data
- **Analytics** — view traffic and engagement metrics
- **Google Business Profile** — track local search performance
- **Reports** — download published PDF reports
- **Feedback** — submit questions or requests to the agency
- **Settings** — update personal preferences

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+K` / `⌘K` | Open command palette |
| `↑` `↓` | Navigate command palette |
| `Enter` | Select command |
| `Esc` | Close command palette |

---

## Environment Setup (Development)

### Prerequisites

- Node.js >= 24.0.0
- pnpm 11.25.0
- PostgreSQL (or Neon serverless)

### Local Setup

```bash
# Clone the repository
git clone https://github.com/airankers-crm/ai-rankers-seo-portal.git
cd ai-rankers-seo-portal

# Install dependencies
pnpm install

# Copy environment template
cp .env.example .env.local

# Configure your .env.local:
# DATABASE_URL=postgresql://...
# NEON_AUTH_BASE_URL=...
# NEON_AUTH_COOKIE_SECRET=...
# APP_ORIGIN=http://localhost:3000

# Generate Prisma client
pnpm db:generate

# Push schema to database
npx prisma db push

# Seed demo data
pnpm db:seed

# Start dev server
pnpm dev
```

### Running Tests

```bash
pnpm test          # Run all tests
npx vitest         # Watch mode
npx vitest run --reporter=verbose  # Verbose output
```

### Type Checking & Linting

```bash
pnpm typecheck     # TypeScript strict check
pnpm lint          # ESLint
```

### CI/CD

The GitHub Actions pipeline (`security.yml`) runs on every push to `main` and all PRs:

1. **Dependency review** — flags known vulnerabilities on PRs
2. **Prisma validation** — ensures schema is valid
3. **Type checking** — TypeScript strict mode
4. **Linting** — ESLint rules
5. **Tests** — Vitest suite
6. **Build** — Full production build
7. **Staging deploy** — auto-deploys to Vercel staging on main

Production deployment happens via Vercel's Git integration on merge to `main`.

---

## Support

- **Technical issues**: support@theairankers.com
- **Client feedback**: Use the in-portal feedback form
- **Admin questions**: Contact your agency workspace administrator

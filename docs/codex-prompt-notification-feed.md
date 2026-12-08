# Codex Prompt: Real Notification Feed + Persistent Read Status

## Project Context

This is a Next.js 16 (App Router) SEO dashboard portal built with TypeScript strict, Prisma 7.10, and Neon Postgres. It serves two audiences: **clients** (portal) and **admins** (agency workspace). The app uses `@neon/auth` for authentication.

**CRITICAL: Do NOT delete any demo/dummy data in the portal.**

## The Problem

The `NotificationCenter` component (`components/notification-center.tsx`) renders a bell icon in the top bar on every page. It fetches from:
- `/api/portal/notification-feed` (for clients)
- `/api/admin/notification-feed` (for admins)

**Neither endpoint exists.** The component catches the fetch error and falls back to hardcoded demo notifications every time. The "Mark all read" and per-item read actions only update React state — nothing is persisted to the database. On page refresh, all notifications reset to unread.

## What to Build

### 1. Database Schema — Add a Notification model

Add to `prisma/schema.prisma`:

```prisma
model Notification {
  id        String   @id @default(cuid())
  userId    String?
  clientId  String?
  type      String   // "report" | "sync" | "goal" | "milestone"
  title     String
  body      String
  read      Boolean  @default(false)
  createdAt DateTime @default(now())

  user   User?   @relation(fields: [userId], references: [id], onDelete: Cascade)
  client Client? @relation(fields: [clientId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([clientId])
  @@index([createdAt])
}
```

Add the reverse relations to the existing `User` and `Client` models:
- On `User`: `notifications Notification[]`
- On `Client`: `notifications Notification[]`

Run `npx prisma db push` to apply (this project uses db push, not migrations).

### 2. Portal Notification Feed — `app/api/portal/notification-feed/route.ts`

```
GET /api/portal/notification-feed
```

- Authenticate with `requirePortalAccess()` from `lib/auth/access`
- Query notifications where `clientId` matches the authenticated user's client
- Also include notifications where `userId` matches the authenticated user
- Order by `createdAt` desc, limit 20
- Return `{ items: NotificationItem[] }` matching this shape:

```typescript
type NotificationItem = {
  id: string;
  type: "report" | "sync" | "goal" | "milestone";
  title: string;
  body: string;
  time: string;      // ISO string from createdAt
  read: boolean;
};
```

- If the user is in preview mode or has no clientId, return `{ items: [] }`
- Set `Cache-Control: no-store` header

### 3. Admin Notification Feed — `app/api/admin/notification-feed/route.ts`

```
GET /api/admin/notification-feed
```

- Authenticate with `requireAdminAccess()` from `lib/auth/access`
- If the admin has `allClients: true`, query all notifications (no client filter)
- Otherwise, query notifications for clients the admin is assigned to (via `ClientAdmin` join table)
- Also include notifications where `userId` matches the admin
- Order by `createdAt` desc, limit 30
- Return same `{ items: NotificationItem[] }` shape
- Set `Cache-Control: no-store` header

### 4. Mark Read Endpoint — `app/api/notifications/read/route.ts`

```
POST /api/notifications/read
Body: { id: string } | { all: true }
```

- Authenticate (accept both portal and admin users via `getCurrentAppUser()` from `lib/auth/access`)
- If `{ id }`: update that single notification to `read: true`, but only if it belongs to the user's client or userId (tenant isolation!)
- If `{ all: true }`: update all unread notifications for the user's client/userId to `read: true`
- Return `{ ok: true }`

### 5. Update NotificationCenter Component

In `components/notification-center.tsx`:

**markRead function** (line 94): After updating React state, also POST to the API:
```typescript
fetch("/api/notifications/read", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ id }),
});
```

**markAllRead function** (line 90): Same pattern:
```typescript
fetch("/api/notifications/read", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ all: true }),
});
```

Keep the fire-and-forget pattern (no await needed) so the UI stays snappy.

### 6. Create Notifications When Events Happen

Add notification creation calls in these existing files:

**When a report is published** — in `app/api/admin/reports/[reportId]/send/route.ts`:
```typescript
await prisma.notification.create({
  data: {
    clientId: report.clientId,
    type: "report",
    title: "New report published",
    body: `Your ${report.title} report is ready to view.`,
  },
});
```

**When Google data syncs** — in `app/api/cron/google-sync/route.ts` (after successful sync):
```typescript
await prisma.notification.create({
  data: {
    clientId: client.id,
    type: "sync",
    title: "Data synced",
    body: "Your SEO performance data has been updated.",
  },
});
```

**When a goal is achieved** — if there's goal progress checking logic, add:
```typescript
await prisma.notification.create({
  data: {
    clientId: goal.clientId,
    type: "goal",
    title: "Goal achieved",
    body: `Your "${goal.metric.label}" target has been reached.`,
  },
});
```

## File Structure

```
prisma/schema.prisma                          — Add Notification model
app/api/portal/notification-feed/route.ts     — NEW: portal feed endpoint
app/api/admin/notification-feed/route.ts      — NEW: admin feed endpoint
app/api/notifications/read/route.ts           — NEW: mark-read endpoint
components/notification-center.tsx            — UPDATE: persist read status
app/api/admin/reports/[reportId]/send/route.ts — UPDATE: create notification
app/api/cron/google-sync/route.ts             — UPDATE: create notification
```

## Auth Helpers Available (import from `lib/auth/access`)

- `requirePortalAccess()` — returns `{ user, preview }` for portal routes
- `requireAdminAccess()` — returns `{ user, preview }` for admin routes
- `getCurrentAppUser()` — returns the current user without role enforcement

## Tech Stack

- Next.js 16.4.6 (App Router) — uses `proxy.ts` not `middleware.ts`
- TypeScript strict mode
- Prisma 7.10 with `@ai-rankers/db` workspace package (import as `import { prisma } from "@ai-rankers/db"`)
- pnpm 11.25.0, Node >= 24
- All API routes use `export const dynamic = "force-dynamic"`

## Testing

After implementation, verify:
1. `npx prisma db push` succeeds
2. `GET /api/portal/notification-feed` returns `{ items: [] }` (empty until events fire)
3. `GET /api/admin/notification-feed` returns `{ items: [] }`
4. `POST /api/notifications/read` with `{ all: true }` returns `{ ok: true }`
5. The NotificationCenter falls back to demo data gracefully if feed is empty (existing behavior)
6. `pnpm typecheck` passes
7. `pnpm test` passes (87 existing tests)

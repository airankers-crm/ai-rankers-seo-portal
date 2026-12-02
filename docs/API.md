# AI Rankers Dashboard — API Reference

## Authentication

All API routes require authentication via Neon Auth session cookies. Admin routes require `ADMIN` or `SUPER_ADMIN` role.

---

## Portal API (Client-facing)

### GET `/api/portal/feedback`
Returns feedback threads for the authenticated client.

### POST `/api/portal/feedback`
Submit new feedback. Body: `{ message: string }`.

### GET `/api/portal/services`
Returns the services enabled for the authenticated client.

### GET `/api/portal/reports/read`
Returns published reports for the authenticated client.

### GET `/api/portal/analytics/trend`
Returns analytics trend data for the authenticated client. Query: `?period=7d|30d|90d`.

### GET `/api/portal/analytics/realtime`
Returns real-time analytics data (proxied from GA4).

### GET `/api/portal/notifications`
Returns unread notifications for the authenticated user.

### PATCH `/api/portal/account`
Update the authenticated user's account settings. Body: `{ name?: string }`.

### GET `/api/portal/sync`
Returns the last sync status for the authenticated client.

---

## Admin API

### GET `/api/admin/clients`
List all clients. Supports `?search=` query parameter.

### POST `/api/admin/clients`
Create a new client. Body: `{ businessName, domain, ... }`.

### GET `/api/admin/clients/[id]`
Get a single client by ID.

### PATCH `/api/admin/clients/[id]`
Update a client. Body: partial client fields.

### DELETE `/api/admin/clients/[id]`
Soft-delete a client workspace.

### POST `/api/admin/clients/[id]/reset`
Reset a client workspace to defaults.

### GET `/api/admin/clients/[id]/metrics`
List all metrics for a client.

### POST `/api/admin/clients/[id]/metrics`
Create a new metric. Body: `{ key, label, category, ... }`.

### PATCH `/api/admin/clients/[id]/metrics/[metricId]`
Update a metric.

### POST `/api/admin/clients/[id]/import-csv`
Import metrics from CSV. Multipart form with `file` field.

### GET `/api/admin/clients/[id]/import-csv/template`
Download a CSV import template.

### GET `/api/admin/clients/[id]/goals`
List goals for a client.

### POST `/api/admin/clients/[id]/goals`
Create a goal. Body: `{ metricId, targetValue, deadline, ... }`.

### GET `/api/admin/clients/[id]/versions`
List version history for a client workspace.

### POST `/api/admin/clients/[id]/versions/[versionId]/rollback`
Rollback a client to a previous version.

### POST `/api/admin/clients/[id]/versions/[versionId]/baseline`
Set a version as the baseline.

### GET `/api/admin/clients/[id]/invitations`
List pending invitations for a client.

### POST `/api/admin/clients/[id]/invitations`
Invite a user to a client workspace. Body: `{ email, role }`.

### GET `/api/admin/users`
List all users. Scoped by admin's client access.

### PATCH `/api/admin/users/[id]`
Update a user's role or status.

### PATCH `/api/admin/users/[id]/password`
Reset a user's password (admin action).

### GET `/api/admin/reports`
List all reports across clients.

### POST `/api/admin/reports`
Create/publish a report. Multipart form with file.

### POST `/api/admin/reports/[reportId]/send`
Send a report notification to the client.

### GET `/api/admin/feedback/[id]/reply`
Reply to client feedback. Body: `{ message: string }`.

### GET `/api/admin/settings`
Get workspace settings.

### PATCH `/api/admin/settings`
Update workspace settings.

### GET `/api/admin/notifications`
List admin notifications.

### GET `/api/admin/sales-intake`
List sales intake submissions.

### PATCH `/api/admin/sales-intake/[id]`
Update intake status. Body: `{ status: string }`.

---

## Integration API

### GET `/api/integrations/google/connect`
Initiate Google OAuth flow for a client.

### GET `/api/integrations/google/callback`
OAuth callback handler.

### GET `/api/integrations/google/properties`
List available Google properties after connection.

### POST `/api/integrations/google/config`
Save Google integration configuration. Body: `{ propertyId, ... }`.

### POST `/api/integrations/google/sync`
Trigger a manual sync for a client.

### DELETE `/api/integrations/google/disconnect`
Disconnect Google integration for a client.

---

## Public / Unauthenticated

### GET `/api/health/db`
Health check endpoint. Returns `{ status: "ok" }` or error.

### POST `/api/client-intake`
Public intake form submission. Body: `{ businessName, email, ... }`.

### POST `/api/onboarding`
Accept an invitation and complete onboarding.

### POST `/api/invitations/[token]/accept`
Accept a workspace invitation by token.

---

## Cron

### GET `/api/cron/google-sync`
Triggered by Vercel Cron. Syncs all connected Google integrations.

---

## Error Responses

All endpoints return JSON errors in the format:
```json
{ "error": "Human-readable message" }
```

Standard HTTP status codes: `400` (bad request), `401` (unauthenticated), `403` (forbidden), `404` (not found), `429` (rate limited), `500` (server error).

## Rate Limiting

- Auth endpoints: 15 requests/minute per IP
- API mutations: 60 requests/minute per IP
- Rate-limited responses include a `Retry-After` header

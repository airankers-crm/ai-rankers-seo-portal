import { NextResponse } from "next/server";
import { prisma } from "@ai-rankers/db";
import { z } from "zod";
import { requireAdminAccess } from "../../../../lib/auth/access";
import { DEFAULT_WORKSPACE_SETTINGS, getWorkspaceSettings, serializeWorkspaceSettings } from "../../../../lib/admin-settings";
import { withErrorHandler } from "../../../../lib/monitoring/api-handler";
import { parseBody } from "../../../../lib/validation/parse-body";

export const dynamic = "force-dynamic";

const timezones = new Set([
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Australia/Sydney",
]);
const reportingWindows = new Set(["3m", "6m", "12m"]);
const portalVisibilities = new Set(["published", "approved"]);
const brandingModes = new Set(["default", "client"]);

const updateSettingsSchema = z.object({
  workspaceName: z.string().trim().min(2, "Workspace name must be between 2 and 80 characters.").max(80, "Workspace name must be between 2 and 80 characters."),
  defaultTimezone: z.string().trim(),
  defaultReportingWindow: z.string().trim(),
  portalVisibility: z.string().trim(),
  brandingMode: z.string().trim(),
  notifyClientFeedback: z.boolean({ message: "Notification settings must be true or false." }),
  notifyReportPublishing: z.boolean({ message: "Notification settings must be true or false." }),
  notifySyncWarnings: z.boolean({ message: "Notification settings must be true or false." }),
});

type SettingsBody = z.infer<typeof updateSettingsSchema>;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function asBoolean(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

function validateSettings(body: SettingsBody) {
  const workspaceName = text(body.workspaceName);
  if (workspaceName.length < 2 || workspaceName.length > 80) return { error: "Workspace name must be between 2 and 80 characters." };

  const defaultTimezone = text(body.defaultTimezone);
  if (!timezones.has(defaultTimezone)) return { error: "Choose a supported reporting timezone." };

  const defaultReportingWindow = text(body.defaultReportingWindow);
  if (!reportingWindows.has(defaultReportingWindow)) return { error: "Choose a valid default reporting window." };

  const portalVisibility = text(body.portalVisibility);
  if (!portalVisibilities.has(portalVisibility)) return { error: "Choose a valid client portal visibility rule." };

  const brandingMode = text(body.brandingMode);
  if (!brandingModes.has(brandingMode)) return { error: "Choose a valid branding mode." };

  const notifyClientFeedback = asBoolean(body.notifyClientFeedback);
  const notifyReportPublishing = asBoolean(body.notifyReportPublishing);
  const notifySyncWarnings = asBoolean(body.notifySyncWarnings);
  if (notifyClientFeedback === null || notifyReportPublishing === null || notifySyncWarnings === null) return { error: "Notification settings must be true or false." };

  return { value: { workspaceName, defaultTimezone, defaultReportingWindow, portalVisibility, brandingMode, notifyClientFeedback, notifyReportPublishing, notifySyncWarnings } };
}

const _GET = async () => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ settings: { ...DEFAULT_WORKSPACE_SETTINGS, updatedAt: new Date(0).toISOString() }, preview: true });
  return NextResponse.json({ settings: await getWorkspaceSettings(), preview: false });
};
export const GET = withErrorHandler(_GET);

const _PATCH = async (request: Request) => {
  const access = await requireAdminAccess();
  if (access.preview || !access.user) return NextResponse.json({ error: "Admin authentication is required to update workspace settings." }, { status: 401 });

  const parsed = await parseBody(request, updateSettingsSchema);
  if (!parsed.success) return parsed.response;
  const validated = validateSettings(parsed.data);
  if ("error" in validated) return NextResponse.json({ error: validated.error }, { status: 400 });

  const existing = await prisma.workspaceSettings.findUnique({ where: { id: DEFAULT_WORKSPACE_SETTINGS.id } });
  const saved = await prisma.$transaction(async (transaction) => {
    const settings = await transaction.workspaceSettings.upsert({
      where: { id: DEFAULT_WORKSPACE_SETTINGS.id },
      create: { id: DEFAULT_WORKSPACE_SETTINGS.id, ...validated.value },
      update: validated.value,
    });
    await transaction.auditLog.create({
      data: {
        actorId: access.user!.id,
        action: "WORKSPACE_SETTINGS_UPDATED",
        entityType: "WorkspaceSettings",
        entityId: settings.id,
        before: existing ? serializeWorkspaceSettings(existing) : undefined,
        after: serializeWorkspaceSettings(settings),
      },
    });
    return settings;
  });

  return NextResponse.json({ settings: serializeWorkspaceSettings(saved) });
};
export const PATCH = withErrorHandler(_PATCH);

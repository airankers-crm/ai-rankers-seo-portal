import { prisma } from "@ai-rankers/db";
import { Prisma } from "@prisma/client";
import type { NotificationType, User } from "@prisma/client";

export type NotificationFeedItem = {
  id: string;
  type: "report" | "sync" | "goal" | "milestone";
  title: string;
  body: string;
  time: string;
  read: boolean;
};

type NotificationScope = {
  userId: string;
  clientIds: string[] | null;
};

function notificationScopeWhere(scope: NotificationScope): Prisma.NotificationWhereInput {
  const clauses: Prisma.NotificationWhereInput[] = [{ userId: scope.userId }];

  if (scope.clientIds === null) {
    clauses.push({ clientId: { not: null }, userId: null });
  } else if (scope.clientIds.length > 0) {
    clauses.push({ clientId: { in: scope.clientIds }, userId: null });
  }

  return { OR: clauses };
}

async function getNotificationScope(user: User): Promise<NotificationScope> {
  if (user.role === "CLIENT") {
    return { userId: user.id, clientIds: user.clientId ? [user.clientId] : [] };
  }

  if (user.allClients) return { userId: user.id, clientIds: null };

  const assignments = await prisma.clientAdmin.findMany({
    where: { userId: user.id },
    select: { clientId: true },
  });

  return { userId: user.id, clientIds: assignments.map((assignment) => assignment.clientId) };
}

export async function listNotifications(user: User, limit = 30): Promise<NotificationFeedItem[]> {
  const scope = await getNotificationScope(user);
  const notifications = await prisma.notification.findMany({
    where: notificationScopeWhere(scope),
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(limit, 1), 100),
    include: {
      reads: {
        where: { userId: user.id },
        select: { readAt: true },
        take: 1,
      },
    },
  });

  return notifications.map((notification) => ({
    id: notification.id,
    type: notification.type.toLowerCase() as NotificationFeedItem["type"],
    title: notification.title,
    body: notification.body,
    time: notification.createdAt.toISOString(),
    read: notification.reads.length > 0,
  }));
}

export async function markNotificationRead(user: User, notificationId: string) {
  const scope = await getNotificationScope(user);
  const notification = await prisma.notification.findFirst({
    where: { AND: [{ id: notificationId }, notificationScopeWhere(scope)] },
    select: { id: true },
  });
  if (!notification) return false;

  await prisma.notificationRead.upsert({
    where: { notificationId_userId: { notificationId: notification.id, userId: user.id } },
    create: { notificationId: notification.id, userId: user.id },
    update: { readAt: new Date() },
  });
  return true;
}

export async function markAllNotificationsRead(user: User) {
  const scope = await getNotificationScope(user);
  const notifications = await prisma.notification.findMany({
    where: {
      AND: [
        notificationScopeWhere(scope),
        { reads: { none: { userId: user.id } } },
      ],
    },
    select: { id: true },
  });
  if (notifications.length === 0) return 0;

  const result = await prisma.notificationRead.createMany({
    data: notifications.map((notification) => ({ notificationId: notification.id, userId: user.id })),
    skipDuplicates: true,
  });
  return result.count;
}

export async function createNotification(input: {
  clientId?: string;
  userId?: string;
  type: NotificationType;
  title: string;
  body: string;
  dedupeKey?: string;
}, database: Prisma.TransactionClient | typeof prisma = prisma) {
  if (!input.clientId && !input.userId) throw new Error("A notification must target a client or user.");

  if (input.dedupeKey) {
    return database.notification.upsert({
      where: { dedupeKey: input.dedupeKey },
      update: {},
      create: {
        clientId: input.clientId,
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        dedupeKey: input.dedupeKey,
      },
    });
  }

  return database.notification.create({
    data: {
      clientId: input.clientId,
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
    },
  });
}

function goalIsSatisfied(condition: string, current: number, target: number) {
  if (condition === "LESS_THAN_OR_EQUAL") return current <= target;
  if (condition === "EQUALS") return current === target;
  return current >= target;
}

/**
 * Promote active goals when a current-period metric value reaches the target.
 * The conditional update makes the transition idempotent when a sync and an
 * admin edit happen close together.
 */
export async function evaluateGoalAchievements(clientId: string) {
  const client = await prisma.client.findUnique({ where: { id: clientId }, select: { dataMode: true } });
  if (!client) return 0;

  const now = new Date();
  const goals = await prisma.goal.findMany({
    where: {
      clientId,
      status: "ACTIVE",
      metricId: { not: null },
      startDate: { lte: now },
      endDate: { gte: now },
    },
    include: {
      metric: {
        include: {
          values: {
            where: { dataOrigin: client.dataMode },
            orderBy: [{ periodEnd: "desc" }, { periodStart: "desc" }],
            take: 1,
          },
        },
      },
    },
  });

  let achievedCount = 0;
  for (const goal of goals) {
    const currentValue = goal.metric?.values[0]?.value;
    if (!currentValue || !goalIsSatisfied(goal.condition, currentValue.toNumber(), goal.target.toNumber())) continue;

    const changed = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.goal.updateMany({
        where: { id: goal.id, status: "ACTIVE" },
        data: { status: "ACHIEVED" },
      });
      if (updated.count !== 1) return false;

      await createNotification({
        clientId,
        type: "GOAL",
        title: "Goal achieved",
        body: `Your goal “${goal.name}” reached its target of ${goal.target.toString()}.`,
        dedupeKey: `goal:${goal.id}:achieved`,
      }, transaction);
      return true;
    });

    if (changed) achievedCount += 1;
  }

  return achievedCount;
}

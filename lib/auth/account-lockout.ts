import { prisma } from "@ai-rankers/db";
import { notifyAccountLocked } from "../email/notify";

const MAX_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export async function isAccountLocked(email: string): Promise<{ locked: boolean; minutesRemaining: number }> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { lockedUntil: true },
  });

  if (!user?.lockedUntil) return { locked: false, minutesRemaining: 0 };

  if (user.lockedUntil > new Date()) {
    const remaining = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    return { locked: true, minutesRemaining: remaining };
  }

  await prisma.user.update({
    where: { email },
    data: { failedLoginAttempts: 0, lockedUntil: null },
  });
  return { locked: false, minutesRemaining: 0 };
}

export async function recordFailedLogin(email: string): Promise<{ locked: boolean; attemptsRemaining: number }> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, failedLoginAttempts: true },
  });

  if (!user) return { locked: false, attemptsRemaining: MAX_ATTEMPTS };

  const attempts = user.failedLoginAttempts + 1;

  if (attempts >= MAX_ATTEMPTS) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: attempts,
        lockedUntil: new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000),
      },
    });
    void notifyAccountLocked({ email, lockDurationMinutes: LOCKOUT_MINUTES }).catch(() => undefined);
    return { locked: true, attemptsRemaining: 0 };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginAttempts: attempts },
  });
  return { locked: false, attemptsRemaining: MAX_ATTEMPTS - attempts };
}

export async function resetFailedLogins(email: string): Promise<void> {
  await prisma.user.updateMany({
    where: { email, failedLoginAttempts: { gt: 0 } },
    data: { failedLoginAttempts: 0, lockedUntil: null },
  });
}

export async function adminUnlockAccount(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { failedLoginAttempts: 0, lockedUntil: null },
  });
}

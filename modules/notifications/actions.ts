"use server";

import { revalidatePath } from "next/cache";
import { NotificationType, RoleType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRole } from "@/lib/auth/session";

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const user = await requireAuth();
  if (user.dbUnavailable) return;

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.notification.updateMany({
    where: { id, userId: user.id },
    data: { isRead: true, readAt: new Date() },
  });

  revalidatePath("/notifications");
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const user = await requireAuth();
  if (user.dbUnavailable) return;

  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });

  revalidatePath("/notifications");
}

const announcementSchema = z.object({
  title: z.string().trim().min(3).max(150),
  body: z.string().trim().min(5).max(1000),
  linkUrl: z.string().trim().optional(),
});

export async function broadcastAnnouncementAction(formData: FormData): Promise<void> {
  const actor = await requireRole([RoleType.ADMIN]);
  if (actor.dbUnavailable) return;

  const parsed = announcementSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    linkUrl: formData.get("linkUrl") || undefined,
  });
  if (!parsed.success) return;

  const users = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true },
  });

  if (users.length > 0) {
    await prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        type: NotificationType.ANNOUNCEMENT,
        title: parsed.data.title,
        body: parsed.data.body,
        linkUrl: parsed.data.linkUrl || "/dashboard",
      })),
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: "ANNOUNCEMENT_BROADCAST",
      entityType: "Notification",
      metadata: { title: parsed.data.title, recipientCount: users.length },
    },
  });

  revalidatePath("/admin/announcements");
  revalidatePath("/notifications");
}

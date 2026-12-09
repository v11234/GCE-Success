"use server";

import { revalidatePath } from "next/cache";
import { RoleType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRole } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";
import { normalizeCameroonPhone } from "@/lib/utils";

export type SettingsActionResult = {
  ok: boolean;
  error?: string;
  message?: string;
};

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  phoneNumber: z.string().trim().max(30).optional(),
  examYear: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().int().min(2025).max(2035).optional(),
  ),
});

export async function updateProfileSettingsAction(
  formData: FormData,
): Promise<SettingsActionResult> {
  const user = await requireAuth();
  if (user.dbUnavailable) return { ok: false, error: "Database unavailable." };

  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName"),
    phoneNumber: formData.get("phoneNumber") || undefined,
    examYear: formData.get("examYear"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid profile settings.",
    };
  }

  let normalizedPhone: string | null = null;
  if (parsed.data.phoneNumber) {
    normalizedPhone = normalizeCameroonPhone(parsed.data.phoneNumber);
    if (!normalizedPhone) {
      return {
        ok: false,
        error:
          "Enter a valid Cameroon mobile number (e.g. 677123456 or +237 677123456).",
      };
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        fullName: parsed.data.fullName,
        phoneNumber: normalizedPhone,
      },
    });

    if (parsed.data.examYear) {
      await tx.studentProfile.upsert({
        where: { userId: user.id },
        update: { examYear: parsed.data.examYear },
        create: {
          userId: user.id,
          examYear: parsed.data.examYear,
          onboardingCompleted: false,
        },
      });
    }
  });

  await recordAuditLog({
    actorId: user.id,
    action: "USER_STATUS_UPDATED",
    entityType: "User",
    entityId: user.id,
    metadata: { updated: "profile_settings" },
  });

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { ok: true, message: "Profile settings saved." };
}

export async function updateNotificationPreferencesAction(
  formData: FormData,
): Promise<SettingsActionResult> {
  const user = await requireAuth();
  if (user.dbUnavailable) return { ok: false, error: "Database unavailable." };

  const emailAnnouncements = formData.get("emailAnnouncements") === "on";
  const emailPayments = formData.get("emailPayments") === "on";
  const emailStudyReminders = formData.get("emailStudyReminders") === "on";
  const inAppAll = formData.get("inAppAll") === "on";

  await prisma.notificationPreference.upsert({
    where: { userId: user.id },
    update: {
      emailAnnouncements,
      emailPayments,
      emailStudyReminders,
      inAppAll,
    },
    create: {
      userId: user.id,
      emailAnnouncements,
      emailPayments,
      emailStudyReminders,
      inAppAll,
    },
  });

  revalidatePath("/settings");
  return { ok: true, message: "Notification preferences updated." };
}

const platformSettingsSchema = z.object({
  gceExamDate: z.string().trim().max(40),
  freeDailyPracticeLimit: z.coerce.number().int().min(1).max(200),
  freeAiDailyLimit: z.coerce.number().int().min(0).max(50),
  premiumAiDailyLimit: z.coerce.number().int().min(5).max(500),
  maintenanceMode: z.boolean(),
  allowNewSignups: z.boolean(),
});

export async function updatePlatformSettingsAction(
  formData: FormData,
): Promise<SettingsActionResult> {
  const actor = await requireRole([RoleType.ADMIN]);
  if (actor.dbUnavailable) return { ok: false, error: "Database unavailable." };

  const parsed = platformSettingsSchema.safeParse({
    gceExamDate: formData.get("gceExamDate") || "2027-05-25",
    freeDailyPracticeLimit: formData.get("freeDailyPracticeLimit") || 15,
    freeAiDailyLimit: formData.get("freeAiDailyLimit") || 5,
    premiumAiDailyLimit: formData.get("premiumAiDailyLimit") || 60,
    maintenanceMode: formData.get("maintenanceMode") === "on",
    allowNewSignups: formData.get("allowNewSignups") === "on",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid platform settings.",
    };
  }

  const entries: { key: string; value: string | number | boolean; description: string }[] = [
    {
      key: "gce_exam_date",
      value: parsed.data.gceExamDate,
      description: "Target Cameroon GCE examination start date",
    },
    {
      key: "free_daily_practice_limit",
      value: parsed.data.freeDailyPracticeLimit,
      description: "Default daily practice questions for Free plan",
    },
    {
      key: "free_ai_daily_limit",
      value: parsed.data.freeAiDailyLimit,
      description: "Daily AI Tutor messages for Free plan",
    },
    {
      key: "premium_ai_daily_limit",
      value: parsed.data.premiumAiDailyLimit,
      description: "Daily AI Tutor messages for Premium plan",
    },
    {
      key: "maintenance_mode",
      value: parsed.data.maintenanceMode,
      description: "Enable maintenance banner across student routes",
    },
    {
      key: "allow_new_signups",
      value: parsed.data.allowNewSignups,
      description: "Allow new student registrations",
    },
  ];

  await prisma.$transaction(
    entries.map((entry) =>
      prisma.platformSetting.upsert({
        where: { key: entry.key },
        update: { value: entry.value, description: entry.description },
        create: {
          key: entry.key,
          value: entry.value,
          description: entry.description,
        },
      }),
    ),
  );

  await recordAuditLog({
    actorId: actor.id,
    action: "PLATFORM_SETTINGS_UPDATED",
    entityType: "PlatformSetting",
    metadata: parsed.data,
  });

  revalidatePath("/admin/settings");
  return { ok: true, message: "System settings saved to PostgreSQL." };
}

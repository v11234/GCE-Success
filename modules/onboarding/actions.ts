"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";

const onboardingSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  examLevelId: z.string().min(1, "Please select an examination level"),
  examYear: z.coerce
    .number()
    .int()
    .min(2025, "Select a valid examination year")
    .max(2035, "Select a valid examination year"),
  subjectIds: z
    .array(z.string().min(1))
    .min(1, "Select at least one subject")
    .max(15, "You can select up to 15 subjects"),
  learningGoals: z
    .array(z.string().min(1))
    .min(1, "Select at least one learning goal"),
});

export type OnboardingActionState = {
  error?: string;
};

export async function completeOnboardingAction(
  input: z.input<typeof onboardingSchema>,
): Promise<OnboardingActionState> {
  const user = await requireAuth();

  if (user.dbUnavailable) {
    return {
      error:
        "PostgreSQL is not connected or migrated yet. Add DATABASE_URL & DIRECT_URL to .env and run `pnpm db:migrate` and `pnpm db:seed`.",
    };
  }

  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid onboarding details.",
    };
  }

  const { fullName, examLevelId, examYear, subjectIds, learningGoals } =
    parsed.data;

  const validSubjects = await prisma.subject.findMany({
    where: {
      id: { in: subjectIds },
      examLevelId,
      isActive: true,
    },
    select: { id: true },
  });

  if (validSubjects.length === 0) {
    return {
      error:
        "Selected subjects do not match the chosen examination level. Please re-select your subjects.",
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { fullName },
    });

    const profile = await tx.studentProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        examLevelId,
        examYear,
        learningGoals,
        onboardingCompleted: true,
      },
      update: {
        examLevelId,
        examYear,
        learningGoals,
        onboardingCompleted: true,
      },
    });

    await tx.studentSubject.deleteMany({
      where: { studentProfileId: profile.id },
    });

    await tx.studentSubject.createMany({
      data: validSubjects.map((s) => ({
        studentProfileId: profile.id,
        subjectId: s.id,
      })),
      skipDuplicates: true,
    });
  });

  await recordAuditLog({
    actorId: user.id,
    action: "ONBOARDING_COMPLETED",
    entityType: "StudentProfile",
    entityId: user.id,
    metadata: { examLevelId, examYear, subjectCount: validSubjects.length },
  });

  revalidatePath("/dashboard");
  revalidatePath("/subjects");
  revalidatePath("/settings");
  redirect("/dashboard");
}

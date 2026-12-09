"use server";

import { revalidatePath } from "next/cache";
import {
  ContentStatus,
  DifficultyLevel,
  QuestionType,
  RoleType,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";

export type QuestionActionResult = {
  ok: boolean;
  error?: string;
  message?: string;
};

const questionSchema = z.object({
  examLevelId: z.string().min(1, "Select an examination level"),
  subjectId: z.string().min(1, "Select a subject"),
  topicId: z.string().optional(),
  type: z.nativeEnum(QuestionType),
  difficulty: z.nativeEnum(DifficultyLevel).default(DifficultyLevel.MEDIUM),
  marks: z.coerce.number().min(0.5).max(100).default(2),
  statementMd: z.string().trim().min(5, "Enter the question statement").max(4000),
  source: z.string().trim().max(200).optional(),
  examYear: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().int().min(1980).max(2035).optional(),
  ),
  isSample: z.boolean().default(false),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
  optionA: z.string().trim().optional(),
  optionB: z.string().trim().optional(),
  optionC: z.string().trim().optional(),
  optionD: z.string().trim().optional(),
  correctOptionLabel: z.enum(["A", "B", "C", "D"]).default("A"),
  acceptedAnswersRaw: z.string().trim().optional(),
  numericalValue: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().optional(),
  ),
  numericalTolerance: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().min(0).optional(),
  ),
  explanationMd: z.string().trim().max(4000).optional(),
  markingSchemeMd: z.string().trim().max(4000).optional(),
});

export async function createQuestionAction(
  formData: FormData,
): Promise<QuestionActionResult> {
  const actor = await requireRole([
    RoleType.ADMIN,
    RoleType.CONTENT_MANAGER,
    RoleType.TEACHER,
  ]);
  if (actor.dbUnavailable) {
    return { ok: false, error: "Database is not connected." };
  }

  const canPublish =
    actor.roles.includes(RoleType.ADMIN) ||
    actor.roles.includes(RoleType.CONTENT_MANAGER);

  const parsed = questionSchema.safeParse({
    examLevelId: formData.get("examLevelId"),
    subjectId: formData.get("subjectId"),
    topicId: formData.get("topicId") || undefined,
    type: formData.get("type") || QuestionType.MCQ,
    difficulty: formData.get("difficulty") || DifficultyLevel.MEDIUM,
    marks: formData.get("marks") || 2,
    statementMd: formData.get("statementMd"),
    source: formData.get("source") || undefined,
    examYear: formData.get("examYear"),
    isSample: formData.get("isSample") === "on",
    status: canPublish
      ? formData.get("status") || ContentStatus.PUBLISHED
      : ContentStatus.IN_REVIEW,
    optionA: formData.get("optionA") || undefined,
    optionB: formData.get("optionB") || undefined,
    optionC: formData.get("optionC") || undefined,
    optionD: formData.get("optionD") || undefined,
    correctOptionLabel: formData.get("correctOptionLabel") || "A",
    acceptedAnswersRaw: formData.get("acceptedAnswersRaw") || undefined,
    numericalValue: formData.get("numericalValue"),
    numericalTolerance: formData.get("numericalTolerance"),
    explanationMd: formData.get("explanationMd") || undefined,
    markingSchemeMd: formData.get("markingSchemeMd") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid question input.",
    };
  }

  const d = parsed.data;
  const optionEntries: { label: string; contentMd: string; sortOrder: number }[] =
    [];

  if (d.type === QuestionType.TRUE_FALSE) {
    optionEntries.push(
      { label: "A", contentMd: "True", sortOrder: 1 },
      { label: "B", contentMd: "False", sortOrder: 2 },
    );
  } else if (d.type === QuestionType.MCQ) {
    const rawOpts = [
      { label: "A", contentMd: d.optionA ?? "" },
      { label: "B", contentMd: d.optionB ?? "" },
      { label: "C", contentMd: d.optionC ?? "" },
      { label: "D", contentMd: d.optionD ?? "" },
    ].filter((o) => o.contentMd.length > 0);

    if (rawOpts.length < 2) {
      return { ok: false, error: "MCQ questions require at least 2 options." };
    }
    rawOpts.forEach((o, idx) =>
      optionEntries.push({ ...o, sortOrder: idx + 1 }),
    );
  }

  const acceptedAnswers = d.acceptedAnswersRaw
    ? d.acceptedAnswersRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const created = await prisma.$transaction(async (tx) => {
    const q = await tx.question.create({
      data: {
        examLevelId: d.examLevelId,
        subjectId: d.subjectId,
        topicId: d.topicId || null,
        authorId: actor.id,
        type: d.type,
        difficulty: d.difficulty,
        marks: d.marks,
        statementMd: d.statementMd,
        source: d.source ?? null,
        examYear: d.examYear ?? null,
        isSample: d.isSample,
        status: d.status,
        options:
          optionEntries.length > 0 ? { create: optionEntries } : undefined,
      },
      include: { options: true },
    });

    const correctOpt = q.options.find(
      (o) => o.label === d.correctOptionLabel,
    );

    await tx.answerKey.create({
      data: {
        questionId: q.id,
        correctOptionId: correctOpt?.id ?? null,
        acceptedAnswers,
        numericalValue: d.numericalValue ?? null,
        numericalTolerance: d.numericalTolerance ?? 0.01,
        explanationMd: d.explanationMd ?? null,
        markingSchemeMd: d.markingSchemeMd ?? null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "QUESTION_CREATED",
        entityType: "Question",
        entityId: q.id,
        metadata: { type: q.type, status: q.status },
      },
    });

    return q;
  });

  revalidatePath("/admin/questions");
  revalidatePath("/teacher/questions");
  revalidatePath("/practice");
  revalidatePath("/admin");

  return {
    ok: true,
    message:
      created.status === ContentStatus.PUBLISHED
        ? "Question published to the Question Bank."
        : "Question submitted for review.",
  };
}

export async function toggleQuestionStatusAction(
  id: string,
  nextStatus: ContentStatus,
): Promise<QuestionActionResult> {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  if (actor.dbUnavailable) return { ok: false, error: "Database unavailable." };

  await prisma.question.update({
    where: { id },
    data: { status: nextStatus },
  });

  await recordAuditLog({
    actorId: actor.id,
    action: "QUESTION_STATUS_UPDATED",
    entityType: "Question",
    entityId: id,
    metadata: { status: nextStatus },
  });

  revalidatePath("/admin/questions");
  revalidatePath("/practice");
  return { ok: true, message: `Question status updated to ${nextStatus}.` };
}

export async function deleteQuestionAction(
  id: string,
): Promise<QuestionActionResult> {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  if (actor.dbUnavailable) return { ok: false, error: "Database unavailable." };

  await prisma.question.delete({ where: { id } });

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: "QUESTION_DELETED",
      entityType: "Question",
      entityId: id,
    },
  });

  revalidatePath("/admin/questions");
  revalidatePath("/practice");
  revalidatePath("/admin");
  return { ok: true, message: "Question deleted." };
}

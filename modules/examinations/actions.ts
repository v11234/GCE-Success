"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ContentStatus, ExamAttemptStatus, RoleType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRole } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";
import { gradeResponse } from "@/modules/grading/grade";

export interface SnapshotQuestion {
  questionId: string;
  type: string;
  difficulty: string;
  marks: number;
  statementMd: string;
  subjectName: string;
  topicName: string | null;
  options: { id: string; label: string; contentMd: string }[];
}

const createMockSchema = z.object({
  examLevelId: z.string().min(1),
  subjectId: z.string().min(1),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(1000).optional(),
  durationMinutes: z.coerce.number().int().min(5).max(300).default(45),
  isPremium: z.boolean().default(false),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
  questionIds: z.array(z.string().min(1)).min(1, "Select at least 1 question"),
});

export async function createMockExamAction(formData: FormData): Promise<{
  ok: boolean;
  error?: string;
  message?: string;
}> {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  if (actor.dbUnavailable) return { ok: false, error: "Database unavailable." };

  const questionIds = formData.getAll("questionIds").map(String).filter(Boolean);
  const parsed = createMockSchema.safeParse({
    examLevelId: formData.get("examLevelId"),
    subjectId: formData.get("subjectId"),
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    durationMinutes: formData.get("durationMinutes") || 45,
    isPremium: formData.get("isPremium") === "on",
    status: formData.get("status") || ContentStatus.PUBLISHED,
    questionIds,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid mock exam configuration.",
    };
  }

  const questions = await prisma.question.findMany({
    where: { id: { in: parsed.data.questionIds }, status: "PUBLISHED" },
    select: { id: true, marks: true },
  });

  if (questions.length === 0) {
    return { ok: false, error: "Selected questions must be published." };
  }

  const totalMarks = questions.reduce((sum, q) => sum + Number(q.marks), 0);

  const createdExam = await prisma.mockExam.create({
    data: {
      examLevelId: parsed.data.examLevelId,
      subjectId: parsed.data.subjectId,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      durationMinutes: parsed.data.durationMinutes,
      totalMarks,
      isPremium: parsed.data.isPremium,
      status: parsed.data.status,
      questions: {
        create: questions.map((q, idx) => ({
          questionId: q.id,
          sortOrder: idx + 1,
          marks: q.marks,
        })),
      },
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    action: "MOCK_EXAM_CREATED",
    entityType: "MockExam",
    entityId: createdExam.id,
    metadata: { title: createdExam.title, questionCount: questions.length },
  });

  revalidatePath("/admin/mock-exams");
  revalidatePath("/examinations");
  revalidatePath("/admin");
  return { ok: true, message: "Mock examination created successfully." };
}

export async function deleteMockExamAction(id: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  if (actor.dbUnavailable) return { ok: false, error: "Database unavailable." };

  const existing = await prisma.mockExam.findUnique({ where: { id } });
  await prisma.mockExam.delete({ where: { id } });

  await recordAuditLog({
    actorId: actor.id,
    action: "MOCK_EXAM_DELETED",
    entityType: "MockExam",
    entityId: id,
    metadata: { title: existing?.title ?? id },
  });

  revalidatePath("/admin/mock-exams");
  revalidatePath("/examinations");
  revalidatePath("/admin");
  return { ok: true };
}

export async function startMockExamAttemptAction(
  formData: FormData,
): Promise<void> {
  const user = await requireAuth();
  if (user.dbUnavailable) redirect("/examinations");

  const mockExamId = String(formData.get("mockExamId") ?? "").trim();
  if (!mockExamId) redirect("/examinations");

  const exam = await prisma.mockExam.findUnique({
    where: { id: mockExamId },
    include: {
      questions: {
        orderBy: { sortOrder: "asc" },
        include: {
          question: {
            select: {
              id: true,
              type: true,
              difficulty: true,
              statementMd: true,
              subject: { select: { name: true } },
              topic: { select: { name: true } },
              options: {
                orderBy: { sortOrder: "asc" },
                select: { id: true, label: true, contentMd: true },
              },
            },
          },
        },
      },
    },
  });

  if (!exam || exam.status !== "PUBLISHED" || exam.questions.length === 0) {
    redirect("/examinations");
  }

  // Resume existing in-progress attempt if not expired
  const active = await prisma.examAttempt.findFirst({
    where: {
      userId: user.id,
      mockExamId: exam.id,
      status: ExamAttemptStatus.IN_PROGRESS,
    },
    orderBy: { createdAt: "desc" },
  });

  if (active && active.expiresAt > new Date()) {
    redirect(`/exams/attempt/${active.id}`);
  }

  const prevCount = await prisma.examAttempt.count({
    where: { userId: user.id, mockExamId: exam.id },
  });

  const now = new Date();
  const expiresAt = new Date(now.getTime() + exam.durationMinutes * 60 * 1000);

  const snapshotQuestions: SnapshotQuestion[] = exam.questions.map((mq) => ({
    questionId: mq.question.id,
    type: mq.question.type,
    difficulty: mq.question.difficulty,
    marks: Number(mq.marks),
    statementMd: mq.question.statementMd,
    subjectName: mq.question.subject.name,
    topicName: mq.question.topic?.name ?? null,
    options: mq.question.options,
  }));

  const attempt = await prisma.examAttempt.create({
    data: {
      mockExamId: exam.id,
      userId: user.id,
      attemptNumber: prevCount + 1,
      status: ExamAttemptStatus.IN_PROGRESS,
      startedAt: now,
      expiresAt,
      totalMarks: exam.totalMarks,
      snapshot: {
        create: {
          questionsJson: JSON.parse(JSON.stringify(snapshotQuestions)),
        },
      },
      responses: {
        create: exam.questions.map((mq) => ({
          questionId: mq.questionId,
          maxMarks: mq.marks,
        })),
      },
    },
  });

  redirect(`/exams/attempt/${attempt.id}`);
}

export async function finalizeExamAttempt(attemptId: string, userId: string) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      responses: {
        include: {
          question: { include: { answerKey: true } },
        },
      },
    },
  });

  if (!attempt || attempt.userId !== userId) return null;
  if (attempt.status !== ExamAttemptStatus.IN_PROGRESS) return attempt;

  const isExpired = new Date() > attempt.expiresAt;
  let totalObtained = 0;
  let totalPossible = 0;

  await prisma.$transaction(async (tx) => {
    for (const resp of attempt.responses) {
      const maxMarks = Number(resp.maxMarks);
      totalPossible += maxMarks;
      const key = resp.question.answerKey;

      const graded = gradeResponse({
        type: resp.question.type,
        maxMarks,
        submittedAnswer: resp.submittedAnswer,
        answerKey: key
          ? {
              correctOptionId: key.correctOptionId,
              acceptedAnswers: key.acceptedAnswers,
              numericalValue:
                key.numericalValue !== null ? Number(key.numericalValue) : null,
              numericalTolerance:
                key.numericalTolerance !== null
                  ? Number(key.numericalTolerance)
                  : null,
            }
          : null,
      });

      totalObtained += graded.marksAwarded;

      await tx.examResponse.update({
        where: { id: resp.id },
        data: {
          isCorrect: graded.isCorrect,
          marksAwarded: graded.marksAwarded,
          requiresReview: graded.requiresReview,
        },
      });
    }

    const percentage =
      totalPossible > 0
        ? Math.round((totalObtained / totalPossible) * 10000) / 100
        : 0;

    await tx.examAttempt.update({
      where: { id: attempt.id },
      data: {
        status: isExpired
          ? ExamAttemptStatus.AUTO_SUBMITTED
          : ExamAttemptStatus.GRADED,
        submittedAt: new Date(),
        marksObtained: totalObtained,
        totalMarks: totalPossible,
        percentage,
      },
    });
  });

  await recordAuditLog({
    actorId: userId,
    action: "MOCK_EXAM_SUBMITTED",
    entityType: "ExamAttempt",
    entityId: attempt.id,
    metadata: { mockExamId: attempt.mockExamId, isExpired },
  });

  revalidatePath("/results");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  return attempt;
}

export async function saveExamAnswerAction(input: {
  attemptId: string;
  questionId: string;
  answer: string;
  flaggedForReview?: boolean;
}): Promise<{ ok: boolean; expired?: boolean }> {
  const user = await requireAuth();
  if (user.dbUnavailable) return { ok: false };

  const attempt = await prisma.examAttempt.findUnique({
    where: { id: input.attemptId },
    select: { id: true, userId: true, status: true, expiresAt: true },
  });

  if (!attempt || attempt.userId !== user.id) return { ok: false };

  if (attempt.status !== ExamAttemptStatus.IN_PROGRESS) {
    return { ok: false, expired: true };
  }

  if (new Date() > attempt.expiresAt) {
    await finalizeExamAttempt(attempt.id, user.id);
    return { ok: false, expired: true };
  }

  const existing = await prisma.examResponse.findFirst({
    where: { examAttemptId: attempt.id, questionId: input.questionId },
  });

  if (existing) {
    await prisma.examResponse.update({
      where: { id: existing.id },
      data: {
        submittedAnswer: input.answer,
        ...(input.flaggedForReview !== undefined
          ? { flaggedForReview: input.flaggedForReview }
          : {}),
      },
    });
  }

  return { ok: true };
}

export async function submitExamAttemptAction(
  attemptId: string,
): Promise<void> {
  const user = await requireAuth();
  await finalizeExamAttempt(attemptId, user.id);
  redirect(`/results/${attemptId}`);
}

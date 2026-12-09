"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  ContentStatus,
  DifficultyLevel,
  PracticeMode,
  PracticeStatus,
  QuestionType,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";
import { gradeResponse } from "@/modules/grading/grade";
import {
  generateGcePracticeExam,
  generateProvisionalStructuredFeedback,
} from "@/services/ai/exam-generator";

const startPracticeSchema = z.object({
  mode: z.nativeEnum(PracticeMode).default(PracticeMode.RANDOM),
  subjectId: z.string().optional(),
  difficulty: z.nativeEnum(DifficultyLevel).optional(),
  questionCount: z.coerce.number().int().min(1).max(30).default(5),
  durationMinutes: z.coerce.number().int().min(5).max(180).default(30),
});

export async function startPracticeSessionAction(
  input: z.input<typeof startPracticeSchema>,
): Promise<{ error?: string }> {
  const user = await requireAuth();
  if (user.dbUnavailable) {
    return { error: "Database is not connected." };
  }

  const parsed = startPracticeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid practice configuration." };
  }

  const { mode, subjectId, difficulty, questionCount, durationMinutes } =
    parsed.data;

  const whereClause = {
    status: "PUBLISHED" as const,
    ...(subjectId ? { subjectId } : {}),
    ...(difficulty ? { difficulty } : {}),
  };

  const candidates = await prisma.question.findMany({
    where: whereClause,
    select: { id: true, marks: true },
    take: 100,
  });

  if (candidates.length === 0) {
    return {
      error:
        "No manual questions in the bank match those filters yet. Use 'Generate Timed AI GCE Exam' to create MCQ + Structured questions automatically!",
    };
  }

  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, Math.min(questionCount, shuffled.length));
  const totalMarks = picked.reduce((sum, q) => sum + Number(q.marks), 0);
  const expiresAt = new Date(
    Date.now() + durationMinutes * 60 * 1000,
  ).toISOString();

  const session = await prisma.practiceSession.create({
    data: {
      userId: user.id,
      subjectId: subjectId || null,
      mode,
      status: PracticeStatus.IN_PROGRESS,
      questionCount: picked.length,
      totalMarks,
      config: {
        difficulty: difficulty ?? "ALL",
        durationMinutes,
        expiresAt,
        aiGenerated: false,
      },
      responses: {
        create: picked.map((q) => ({
          questionId: q.id,
          maxMarks: q.marks,
        })),
      },
    },
  });

  redirect(`/practice/${session.id}`);
}

const generateAiExamSchema = z.object({
  subjectId: z.string().min(1, "Please select a GCE subject"),
  difficulty: z.nativeEnum(DifficultyLevel).default(DifficultyLevel.MEDIUM),
  durationMinutes: z.coerce.number().int().min(10).max(180).default(30),
  mcqCount: z.coerce.number().int().min(1).max(15).default(5),
  structuredCount: z.coerce.number().int().min(1).max(5).default(2),
});

export async function generateAiPracticeExamAction(
  input: z.input<typeof generateAiExamSchema>,
): Promise<{ error?: string }> {
  const user = await requireAuth();
  if (user.dbUnavailable) {
    return { error: "Database is not connected." };
  }

  const parsed = generateAiExamSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Invalid AI practice exam settings.",
    };
  }

  const { subjectId, difficulty, durationMinutes, mcqCount, structuredCount } =
    parsed.data;

  const subject = await prisma.subject.findUnique({
    where: { id: subjectId },
    include: {
      examLevel: true,
      topics: {
        where: { status: "PUBLISHED" },
        select: { id: true, name: true },
        take: 15,
      },
      pastPapers: {
        orderBy: { year: "desc" },
        take: 5,
        select: {
          title: true,
          year: true,
          paperNumber: true,
          description: true,
          paperFileKey: true,
        },
      },
    },
  });

  if (!subject) {
    return { error: "Selected subject not found." };
  }

  const generated = await generateGcePracticeExam({
    examLevelName: subject.examLevel.name,
    subjectName: subject.name,
    subjectCode: subject.code,
    topicNames: subject.topics.map((t) => t.name),
    difficulty,
    mcqCount,
    structuredCount,
    uploadedPastPapers: subject.pastPapers,
  });

  if (!generated.ok) {
    return { error: generated.error };
  }

  const defaultTopicId = subject.topics[0]?.id ?? null;
  const sourceLabel =
    generated.studiedPdfCount > 0
      ? `AI-Generated GCE-Style Practice (Studied uploaded ${subject.name} past paper PDF & syllabus)`
      : `AI-Generated GCE-Style Practice (${subject.examLevel.shortName} ${subject.name} syllabus)`;

  const createdQuestionIds: { id: string; marks: number }[] = [];

  for (const mcq of generated.exam.mcqs) {
    const validOpts = mcq.options.slice(0, 4);
    if (validOpts.length < 2) continue;

    const q = await prisma.question.create({
      data: {
        examLevelId: subject.examLevelId,
        subjectId: subject.id,
        topicId: defaultTopicId,
        authorId: user.id,
        type: QuestionType.MCQ,
        difficulty,
        marks: mcq.marks || 2,
        statementMd: mcq.statementMd,
        source: sourceLabel,
        isSample: true,
        status: ContentStatus.PUBLISHED,
        options: {
          create: validOpts.map((opt, idx) => ({
            label: opt.label,
            contentMd: opt.contentMd,
            sortOrder: idx + 1,
          })),
        },
      },
      include: { options: true },
    });

    const correctOpt =
      q.options.find((o) => o.label === mcq.correctLabel) ?? q.options[0];

    await prisma.answerKey.create({
      data: {
        questionId: q.id,
        correctOptionId: correctOpt?.id ?? null,
        explanationMd: mcq.explanationMd,
      },
    });

    createdQuestionIds.push({ id: q.id, marks: Number(q.marks) });
  }

  for (const st of generated.exam.structured) {
    const q = await prisma.question.create({
      data: {
        examLevelId: subject.examLevelId,
        subjectId: subject.id,
        topicId: defaultTopicId,
        authorId: user.id,
        type: QuestionType.STRUCTURED,
        difficulty,
        marks: st.marks || 8,
        statementMd: st.statementMd,
        source: sourceLabel,
        isSample: true,
        status: ContentStatus.PUBLISHED,
      },
    });

    await prisma.answerKey.create({
      data: {
        questionId: q.id,
        explanationMd: st.explanationMd,
        markingSchemeMd: st.markingSchemeMd,
      },
    });

    createdQuestionIds.push({ id: q.id, marks: Number(q.marks) });
  }

  if (createdQuestionIds.length === 0) {
    return { error: "Could not save generated questions. Please try again." };
  }

  const totalMarks = createdQuestionIds.reduce((sum, q) => sum + q.marks, 0);
  const expiresAt = new Date(
    Date.now() + durationMinutes * 60 * 1000,
  ).toISOString();

  const session = await prisma.practiceSession.create({
    data: {
      userId: user.id,
      subjectId: subject.id,
      mode: PracticeMode.PAST_PAPER,
      status: PracticeStatus.IN_PROGRESS,
      questionCount: createdQuestionIds.length,
      totalMarks,
      config: {
        difficulty,
        durationMinutes,
        expiresAt,
        aiGenerated: true,
        studiedPdfCount: generated.studiedPdfCount,
        mcqCount: generated.exam.mcqs.length,
        structuredCount: generated.exam.structured.length,
      },
      responses: {
        create: createdQuestionIds.map((q) => ({
          questionId: q.id,
          maxMarks: q.marks,
        })),
      },
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: "AI_PRACTICE_EXAM_GENERATED",
    entityType: "PracticeSession",
    entityId: session.id,
    metadata: {
      subject: subject.name,
      mcqCount: generated.exam.mcqs.length,
      structuredCount: generated.exam.structured.length,
      studiedPdfCount: generated.studiedPdfCount,
    },
  });

  revalidatePath("/practice");
  redirect(`/practice/${session.id}`);
}

export async function submitPracticeSessionAction(
  sessionId: string,
  answers: Record<string, string>,
): Promise<{ error?: string }> {
  const user = await requireAuth();
  if (user.dbUnavailable) {
    return { error: "Database is not connected." };
  }

  const session = await prisma.practiceSession.findUnique({
    where: { id: sessionId },
    include: {
      responses: {
        include: {
          question: {
            include: { answerKey: true },
          },
        },
      },
    },
  });

  if (!session || session.userId !== user.id) {
    return { error: "Practice session not found." };
  }

  if (session.status === PracticeStatus.COMPLETED) {
    redirect(`/practice/results/${sessionId}`);
  }

  // Generate provisional AI feedback for any answered Structured/Essay questions before DB tx
  const provisionalNotes = new Map<string, string | null>();
  await Promise.all(
    session.responses.map(async (resp) => {
      const submitted = (answers[resp.questionId] ?? "").trim();
      if (
        (resp.question.type === QuestionType.STRUCTURED ||
          resp.question.type === QuestionType.ESSAY) &&
        submitted.length > 0 &&
        resp.question.answerKey?.markingSchemeMd
      ) {
        const note = await generateProvisionalStructuredFeedback({
          questionMd: resp.question.statementMd,
          markingSchemeMd: resp.question.answerKey.markingSchemeMd,
          studentAnswer: submitted,
          maxMarks: Number(resp.maxMarks),
        });
        provisionalNotes.set(resp.id, note);
      }
    }),
  );

  let totalObtained = 0;
  let totalPossible = 0;

  const perfDeltas = new Map<
    string,
    {
      subjectId: string;
      topicId: string | null;
      attempted: number;
      correct: number;
      marksPossible: number;
      marksEarned: number;
    }
  >();

  await prisma.$transaction(async (tx) => {
    for (const resp of session.responses) {
      const submitted = answers[resp.questionId] ?? "";
      const maxMarks = Number(resp.maxMarks);
      totalPossible += maxMarks;

      const key = resp.question.answerKey;
      const graded = gradeResponse({
        type: resp.question.type,
        maxMarks,
        submittedAnswer: submitted,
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

      await tx.practiceResponse.update({
        where: { id: resp.id },
        data: {
          submittedAnswer: submitted,
          isCorrect: graded.isCorrect,
          marksAwarded: graded.marksAwarded,
          requiresReview: graded.requiresReview,
          aiProvisionalNote: provisionalNotes.get(resp.id) ?? null,
          answeredAt: new Date(),
        },
      });

      const mapKey = `${resp.question.subjectId}::${resp.question.topicId ?? "NONE"}`;
      const curr = perfDeltas.get(mapKey) ?? {
        subjectId: resp.question.subjectId,
        topicId: resp.question.topicId,
        attempted: 0,
        correct: 0,
        marksPossible: 0,
        marksEarned: 0,
      };
      curr.attempted += 1;
      if (graded.isCorrect === true) curr.correct += 1;
      curr.marksPossible += maxMarks;
      curr.marksEarned += graded.marksAwarded;
      perfDeltas.set(mapKey, curr);
    }

    const percentage =
      totalPossible > 0
        ? Math.round((totalObtained / totalPossible) * 10000) / 100
        : 0;

    await tx.practiceSession.update({
      where: { id: session.id },
      data: {
        status: PracticeStatus.COMPLETED,
        marksObtained: totalObtained,
        totalMarks: totalPossible,
        percentage,
        completedAt: new Date(),
      },
    });

    for (const delta of perfDeltas.values()) {
      const existing = await tx.performanceRecord.findFirst({
        where: {
          userId: user.id,
          subjectId: delta.subjectId,
          topicId: delta.topicId,
        },
      });

      if (existing) {
        const nextAttempted = existing.questionsAttempted + delta.attempted;
        const nextCorrect = existing.questionsCorrect + delta.correct;
        const nextPossible =
          Number(existing.totalMarksPossible) + delta.marksPossible;
        const nextEarned = Number(existing.totalMarksEarned) + delta.marksEarned;
        const nextAcc =
          nextAttempted > 0
            ? Math.round((nextCorrect / nextAttempted) * 10000) / 100
            : 0;

        await tx.performanceRecord.update({
          where: { id: existing.id },
          data: {
            questionsAttempted: nextAttempted,
            questionsCorrect: nextCorrect,
            totalMarksPossible: nextPossible,
            totalMarksEarned: nextEarned,
            accuracyPercent: nextAcc,
            lastPractisedAt: new Date(),
          },
        });
      } else {
        const acc =
          delta.attempted > 0
            ? Math.round((delta.correct / delta.attempted) * 10000) / 100
            : 0;
        await tx.performanceRecord.create({
          data: {
            userId: user.id,
            subjectId: delta.subjectId,
            topicId: delta.topicId,
            questionsAttempted: delta.attempted,
            questionsCorrect: delta.correct,
            totalMarksPossible: delta.marksPossible,
            totalMarksEarned: delta.marksEarned,
            accuracyPercent: acc,
            lastPractisedAt: new Date(),
          },
        });
      }
    }
  });

  await recordAuditLog({
    actorId: user.id,
    action: "PRACTICE_SESSION_SUBMITTED",
    entityType: "PracticeSession",
    entityId: session.id,
    metadata: { totalObtained, totalPossible },
  });

  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  revalidatePath("/practice");
  redirect(`/practice/results/${sessionId}`);
}

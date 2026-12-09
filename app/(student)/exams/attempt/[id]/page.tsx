import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ExamAttemptStatus } from "@prisma/client";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  finalizeExamAttempt,
  type SnapshotQuestion,
} from "@/modules/examinations/actions";
import { ExamRunner } from "@/components/examinations/exam-runner";

export const metadata: Metadata = {
  title: "Timed Examination Attempt",
};

async function ExamAttemptContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();

  const attempt = await prisma.examAttempt.findUnique({
    where: { id },
    include: {
      mockExam: { select: { title: true } },
      snapshot: true,
      responses: {
        select: {
          questionId: true,
          submittedAnswer: true,
          flaggedForReview: true,
        },
      },
    },
  });

  if (!attempt || attempt.userId !== user.id) {
    notFound();
  }

  if (attempt.status !== ExamAttemptStatus.IN_PROGRESS) {
    redirect(`/results/${attempt.id}`);
  }

  // Hybrid server-side expiry check
  if (new Date() > attempt.expiresAt) {
    await finalizeExamAttempt(attempt.id, user.id);
    redirect(`/results/${attempt.id}`);
  }

  const questions = (attempt.snapshot?.questionsJson ??
    []) as unknown as SnapshotQuestion[];

  const initialAnswers: Record<string, string> = {};
  const initialFlagged: Record<string, boolean> = {};
  for (const r of attempt.responses) {
    if (r.submittedAnswer !== null && r.submittedAnswer !== undefined) {
      initialAnswers[r.questionId] = String(r.submittedAnswer);
    }
    if (r.flaggedForReview) {
      initialFlagged[r.questionId] = true;
    }
  }

  return (
    <ExamRunner
      attemptId={attempt.id}
      examTitle={attempt.mockExam.title}
      expiresAtIso={attempt.expiresAt.toISOString()}
      questions={questions}
      initialAnswers={initialAnswers}
      initialFlagged={initialFlagged}
    />
  );
}

export default function ExamAttemptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <ExamAttemptContent params={params} />
    </Suspense>
  );
}

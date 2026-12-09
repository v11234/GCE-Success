import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import {
  PracticeRunner,
  type PracticeQuestionItem,
} from "@/components/practice/practice-runner";

export const metadata: Metadata = {
  title: "Active Practice Session",
};

async function PracticeSessionContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();

  // Strictly DO NOT select AnswerKey here!
  const session = await prisma.practiceSession.findUnique({
    where: { id },
    include: {
      subject: true,
      responses: {
        orderBy: { id: "asc" },
        include: {
          question: {
            select: {
              id: true,
              type: true,
              difficulty: true,
              marks: true,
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

  if (!session || session.userId !== user.id) {
    notFound();
  }

  if (session.status === "COMPLETED") {
    redirect(`/practice/results/${session.id}`);
  }

  const questions: PracticeQuestionItem[] = session.responses.map((r) => ({
    id: r.question.id,
    type: r.question.type,
    difficulty: r.question.difficulty,
    marks: Number(r.maxMarks),
    statementMd: r.question.statementMd,
    subjectName: r.question.subject.name,
    topicName: r.question.topic?.name ?? null,
    options: r.question.options,
  }));

  const config = (session.config ?? {}) as {
    expiresAt?: string;
    aiGenerated?: boolean;
    studiedPdfCount?: number;
  };

  return (
    <div>
      <PageHeader
        badge={
          config.aiGenerated
            ? config.studiedPdfCount
              ? "AI GCE Exam · Studied Uploaded Past Paper"
              : "AI GCE Exam · MCQ + Structured"
            : session.mode.replaceAll("_", " ")
        }
        title={session.subject?.name ?? "Timed Practice Examination"}
        description="Complete Section A (MCQ) and Section B (Structured) before the timer expires. Full solutions & marking schemes unlock on submission."
      />
      <PracticeRunner
        sessionId={session.id}
        questions={questions}
        expiresAtIso={config.expiresAt ?? null}
      />
    </div>
  );
}

export default function PracticeSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <PracticeSessionContent params={params} />
    </Suspense>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import {
  QuestionsManager,
  type QuestionLevelOption,
  type QuestionRow,
} from "@/components/admin/questions-manager";

export const metadata: Metadata = {
  title: "Question Bank",
};

async function AdminQuestionsContent() {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);

  const [dbLevels, dbQuestions] = actor.dbUnavailable
    ? [[], []]
    : await Promise.all([
        prisma.examLevel
          .findMany({
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
            include: {
              subjects: {
                where: { isActive: true },
                orderBy: { sortOrder: "asc" },
                include: {
                  topics: {
                    orderBy: { sortOrder: "asc" },
                    select: { id: true, name: true },
                  },
                },
              },
            },
          })
          .catch(() => []),
        prisma.question
          .findMany({
            orderBy: { createdAt: "desc" },
            include: {
              subject: true,
              topic: true,
              examLevel: true,
              _count: { select: { options: true } },
            },
            take: 100,
          })
          .catch(() => []),
      ]);

  const levels: QuestionLevelOption[] = dbLevels.map((l) => ({
    id: l.id,
    shortName: l.shortName,
    name: l.name,
    subjects: l.subjects.map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      topics: s.topics,
    })),
  }));

  const questions: QuestionRow[] = dbQuestions.map((q) => ({
    id: q.id,
    examLevelShortName: q.examLevel.shortName,
    subjectName: q.subject.name,
    topicName: q.topic?.name ?? null,
    type: q.type,
    difficulty: q.difficulty,
    marks: Number(q.marks),
    statementMd: q.statementMd,
    isSample: q.isSample,
    status: q.status,
    optionCount: q._count.options,
  }));

  return (
    <div>
      <PageHeader
        badge="Content Management"
        title="Question Bank"
        description="Author, publish, archive, or delete O Level and A Level questions with isolated AnswerKey storage."
      />
      <QuestionsManager levels={levels} questions={questions} />
    </div>
  );
}

export default function AdminQuestionsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminQuestionsContent />
    </Suspense>
  );
}

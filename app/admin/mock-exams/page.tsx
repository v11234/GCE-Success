import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { MockExamsManager } from "@/components/admin/mock-exams-manager";

export const metadata: Metadata = { title: "Manage Mock Exams" };

async function AdminMockExamsContent() {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);

  const [dbLevels, dbQuestions, dbExams] = actor.dbUnavailable
    ? [[], [], []]
    : await Promise.all([
        prisma.examLevel
          .findMany({
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
            include: {
              subjects: {
                where: { isActive: true },
                orderBy: { sortOrder: "asc" },
                select: { id: true, code: true, name: true },
              },
            },
          })
          .catch(() => []),
        prisma.question
          .findMany({
            where: { status: "PUBLISHED" },
            orderBy: { createdAt: "desc" },
            include: { subject: true },
            take: 100,
          })
          .catch(() => []),
        prisma.mockExam
          .findMany({
            orderBy: { createdAt: "desc" },
            include: {
              examLevel: true,
              subject: true,
              _count: { select: { attempts: true, questions: true } },
            },
            take: 50,
          })
          .catch(() => []),
      ]);

  return (
    <div>
      <PageHeader
        badge="Assessments"
        title="Mock Examinations"
        description="Assemble, configure timers, publish, or delete O Level and A Level mock examinations."
      />
      <MockExamsManager
        levels={dbLevels}
        questions={dbQuestions.map((q) => ({
          id: q.id,
          subjectId: q.subjectId,
          subjectName: q.subject.name,
          statementMd: q.statementMd,
          marks: Number(q.marks),
        }))}
        exams={dbExams.map((e) => ({
          id: e.id,
          title: e.title,
          levelShort: e.examLevel.shortName,
          subjectName: e.subject.name,
          durationMinutes: e.durationMinutes,
          totalMarks: Number(e.totalMarks),
          status: e.status,
          attemptCount: e._count.attempts,
          questionCount: e._count.questions,
        }))}
      />
    </div>
  );
}

export default function AdminMockExamsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminMockExamsContent />
    </Suspense>
  );
}

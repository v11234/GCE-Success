import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { getServiceStatus } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import {
  PracticeConfigurator,
  type PracticeSubjectOption,
} from "@/components/practice/practice-configurator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Timed GCE Practice",
};

async function PracticeContent() {
  const user = await requireAuth();
  const services = getServiceStatus();

  const [publishedCount, subjects, recentSessions] = user.dbUnavailable
    ? [0, [], []]
    : await Promise.all([
        prisma.question.count({ where: { status: "PUBLISHED" } }).catch(() => 0),
        prisma.subject
          .findMany({
            where: { isActive: true },
            orderBy: [{ examLevel: { sortOrder: "asc" } }, { name: "asc" }],
            include: {
              examLevel: true,
              _count: {
                select: {
                  questions: { where: { status: "PUBLISHED" } },
                  pastPapers: true,
                },
              },
            },
          })
          .catch(() => []),
        prisma.practiceSession
          .findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
            include: { subject: true },
            take: 10,
          })
          .catch(() => []),
      ]);

  const subjectOptions: PracticeSubjectOption[] = subjects.map((s) => ({
    id: s.id,
    name: s.name,
    code: s.code,
    levelShort: s.examLevel.shortName,
    questionCount: s._count.questions,
    pastPaperCount: s._count.pastPapers,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        badge="MCQ + Structured · Timed"
        title="Interactive GCE Practice"
        description="Generate timed GCE-style exams from uploaded past papers & syllabus (MCQ + Structured), or practise from the Question Bank."
      />

      <PracticeConfigurator
        subjects={subjectOptions}
        totalPublished={publishedCount}
        geminiConfigured={services.gemini}
      />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Recent Practice Sessions
        </h2>
        {recentSessions.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-6 w-6" />}
            title="No practice sessions yet"
            description="Generate an AI GCE Practice Exam or start a Question Bank session above."
          />
        ) : (
          <div className="grid gap-3">
            {recentSessions.map((session) => (
              <Card key={session.id}>
                <CardHeader className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">
                      {session.subject?.name ?? "Mixed Subjects"} ·{" "}
                      {session.mode.replaceAll("_", " ")}
                    </CardTitle>
                    <CardDescription>
                      {session.questionCount} questions ·{" "}
                      {Number(session.marksObtained)} /{" "}
                      {Number(session.totalMarks)} marks
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        session.status === "COMPLETED" ? "success" : "secondary"
                      }
                    >
                      {session.percentage !== null
                        ? `${Number(session.percentage).toFixed(1)}%`
                        : session.status}
                    </Badge>
                    <Button variant="outline" size="sm" asChild>
                      <Link
                        href={
                          session.status === "COMPLETED"
                            ? `/practice/results/${session.id}`
                            : `/practice/${session.id}`
                        }
                      >
                        {session.status === "COMPLETED"
                          ? "View Results"
                          : "Resume"}
                      </Link>
                    </Button>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <PracticeContent />
    </Suspense>
  );
}

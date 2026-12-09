import { Suspense } from "react";
import type { Metadata } from "next";
import { Clock, Play } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { startMockExamAttemptAction } from "@/modules/examinations/actions";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Mock Examinations",
};

async function ExaminationsContent() {
  const user = await requireAuth();

  const mockExams = user.dbUnavailable
    ? []
    : await prisma.mockExam
        .findMany({
          where: { status: "PUBLISHED" },
          orderBy: { createdAt: "desc" },
          include: {
            examLevel: true,
            subject: true,
            _count: { select: { questions: true } },
          },
          take: 30,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Timed Exam Engine"
        title="Mock Examinations"
        description="Sit realistic timed examinations with server-enforced deadlines, autosave, and immutable attempt snapshots."
      />

      {mockExams.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-6 w-6" />}
          title="No mock examinations published yet"
          description="Administrators and Content Managers can assemble and publish timed O Level and A Level mock exams from /admin/mock-exams."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mockExams.map((exam) => (
            <Card key={exam.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">{exam.examLevel.shortName}</Badge>
                  {exam.isPremium && <Badge>Premium</Badge>}
                </div>
                <CardTitle className="pt-2">{exam.title}</CardTitle>
                <CardDescription>
                  {exam.subject.name} · {exam.durationMinutes} min ·{" "}
                  {exam._count.questions} questions · {Number(exam.totalMarks)} marks
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form action={startMockExamAttemptAction}>
                  <input type="hidden" name="mockExamId" value={exam.id} />
                  <Button type="submit" className="w-full">
                    <Play className="h-4 w-4" />
                    Start Mock Exam
                  </Button>
                </form>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ExaminationsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <ExaminationsContent />
    </Suspense>
  );
}

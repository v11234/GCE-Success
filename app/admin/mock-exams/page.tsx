import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { Clock } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Manage Mock Exams" };

async function AdminMockExamsContent() {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  const exams = actor.dbUnavailable
    ? []
    : await prisma.mockExam
        .findMany({
          orderBy: { createdAt: "desc" },
          include: { examLevel: true, subject: true, _count: { select: { attempts: true } } },
          take: 50,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Assessments"
        title="Mock Examinations"
        description="Assemble, configure timers, and publish O Level and A Level mock examinations."
      />
      {exams.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-6 w-6" />}
          title="No mock examinations created yet"
          description="Mock exam authoring and snapshot-based timed exam delivery are built in Phase 6."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exams.map((exam) => (
            <Card key={exam.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">{exam.examLevel.shortName}</Badge>
                  <Badge variant={exam.status === "PUBLISHED" ? "success" : "warning"}>
                    {exam.status}
                  </Badge>
                </div>
                <CardTitle className="pt-2 text-base">{exam.title}</CardTitle>
                <CardDescription>
                  {exam.subject.name} · {exam.durationMinutes} min · {exam._count.attempts} attempt(s)
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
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

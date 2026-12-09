import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { HelpCircle } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Teacher Questions" };

async function TeacherQuestionsContent() {
  const user = await requireRole([RoleType.TEACHER, RoleType.ADMIN]);
  const questions = user.dbUnavailable
    ? []
    : await prisma.question
        .findMany({
          where: { authorId: user.id },
          orderBy: { createdAt: "desc" },
          include: { subject: true },
          take: 30,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Teacher Portal"
        title="My Authored Questions"
        description="Draft questions you have created and submitted for editorial review."
      />
      {questions.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="h-6 w-6" />}
          title="No authored questions yet"
          description="Question authoring with Markdown + KaTeX live preview is built in Phase 4."
        />
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <Card key={q.id}>
              <CardHeader className="py-4">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{q.subject.name}</Badge>
                  <Badge variant="outline">{q.status}</Badge>
                </div>
                <CardTitle className="pt-2 text-sm">{q.statementMd}</CardTitle>
                <CardDescription>{q.type} · {q.difficulty}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TeacherQuestionsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <TeacherQuestionsContent />
    </Suspense>
  );
}

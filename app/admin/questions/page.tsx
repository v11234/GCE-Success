import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { HelpCircle } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Question Bank",
};

async function AdminQuestionsContent() {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);

  const questions = actor.dbUnavailable
    ? []
    : await prisma.question
        .findMany({
          orderBy: { createdAt: "desc" },
          include: { subject: true, topic: true, examLevel: true },
          take: 50,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Content Management"
        title="Question Bank"
        description="Manage O Level and A Level questions with separate confidential AnswerKey storage."
      />

      {questions.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="h-6 w-6" />}
          title="No questions in the bank yet"
          description="Run `pnpm db:seed` for a clearly labeled sample question, or author questions in Phase 4's Question Editor."
        />
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <Card key={q.id}>
              <CardHeader className="py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{q.examLevel.shortName}</Badge>
                  <Badge variant="secondary">{q.subject.name}</Badge>
                  <Badge variant="outline">{q.type}</Badge>
                  <Badge variant={q.status === "PUBLISHED" ? "success" : "warning"}>
                    {q.status}
                  </Badge>
                  {q.isSample && <Badge variant="warning">Sample</Badge>}
                </div>
                <CardTitle className="pt-2 text-sm font-medium">
                  {q.statementMd}
                </CardTitle>
                <CardDescription>
                  {q.topic?.name ?? "No topic"} · {Number(q.marks)} mark(s) ·{" "}
                  {q.difficulty}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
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

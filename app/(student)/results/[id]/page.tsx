import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lightbulb,
  XCircle,
} from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { MarkdownMath } from "@/components/shared/markdown-math";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Examination Result",
};

async function ExamResultDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();

  const attempt = await prisma.examAttempt.findUnique({
    where: { id },
    include: {
      mockExam: { include: { subject: true, examLevel: true } },
      responses: {
        include: {
          question: {
            include: {
              options: { orderBy: { sortOrder: "asc" } },
              answerKey: true,
            },
          },
        },
      },
    },
  });

  if (!attempt || attempt.userId !== user.id) {
    notFound();
  }

  const pct = Number(attempt.percentage ?? 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/results">
          <ArrowLeft className="h-4 w-4" />
          Back to Results
        </Link>
      </Button>

      <PageHeader
        badge={`${attempt.mockExam.examLevel.shortName} · Attempt #${attempt.attemptNumber}`}
        title={`${attempt.mockExam.title} — ${pct.toFixed(1)}%`}
        description={`${attempt.mockExam.subject.name} · ${Number(attempt.marksObtained ?? 0)} / ${Number(attempt.totalMarks)} marks · Status: ${attempt.status}`}
        action={
          <Button asChild>
            <Link href="/examinations">Take Another Mock</Link>
          </Button>
        }
      />

      <div className="space-y-5">
        {attempt.responses.map((resp, idx) => {
          const submittedStr = String(resp.submittedAnswer ?? "");
          const key = resp.question.answerKey;
          const correctOpt = resp.question.options.find(
            (o) => o.id === key?.correctOptionId,
          );
          const submittedOpt = resp.question.options.find(
            (o) => o.id === submittedStr,
          );
          const isCorrect = resp.isCorrect === true;

          return (
            <Card
              key={resp.id}
              className={
                isCorrect
                  ? "border-l-4 border-l-success"
                  : resp.requiresReview
                    ? "border-l-4 border-l-warning"
                    : "border-l-4 border-l-destructive"
              }
            >
              <CardHeader className="space-y-3 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">Question {idx + 1}</Badge>
                  {isCorrect ? (
                    <Badge variant="success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Correct · {Number(resp.marksAwarded ?? 0)}/{Number(resp.maxMarks)}
                    </Badge>
                  ) : resp.requiresReview ? (
                    <Badge variant="warning">
                      <Clock className="h-3.5 w-3.5" />
                      Subjective Review
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-destructive/40 bg-destructive/10 text-destructive"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Incorrect
                    </Badge>
                  )}
                </div>

                <div className="rounded-xl bg-muted/40 p-4">
                  <MarkdownMath
                    content={resp.question.statementMd}
                    className="text-base font-medium [&_p]:mb-0"
                  />
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Your Answer
                    </p>
                    {submittedOpt ? (
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-xs font-bold text-primary">
                          {submittedOpt.label}
                        </span>
                        <MarkdownMath
                          content={submittedOpt.contentMd}
                          className="[&_p]:mb-0"
                        />
                      </div>
                    ) : (
                      <p className="text-sm font-medium">
                        {submittedStr || "Unanswered"}
                      </p>
                    )}
                  </div>

                  {correctOpt && (
                    <div className="rounded-xl border border-success/30 bg-success/5 p-3.5">
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-success">
                        Correct Answer
                      </p>
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-success text-xs font-bold text-white">
                          {correctOpt.label}
                        </span>
                        <MarkdownMath
                          content={correctOpt.contentMd}
                          className="[&_p]:mb-0"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {key?.explanationMd && (
                  <div className="rounded-xl border border-primary/20 bg-primary/[0.04] p-4">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                      <Lightbulb className="h-4 w-4" />
                      Explanation
                    </div>
                    <MarkdownMath content={key.explanationMd} />
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default function ExamResultDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <ExamResultDetailContent params={params} />
    </Suspense>
  );
}

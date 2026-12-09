import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpenCheck,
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Practice Results",
};

async function PracticeResultsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();

  const session = await prisma.practiceSession.findUnique({
    where: { id },
    include: {
      subject: true,
      responses: {
        orderBy: { id: "asc" },
        include: {
          question: {
            include: {
              subject: true,
              topic: true,
              options: { orderBy: { sortOrder: "asc" } },
              answerKey: true,
            },
          },
        },
      },
    },
  });

  if (!session || session.userId !== user.id) {
    notFound();
  }

  const pct = Number(session.percentage ?? 0);
  const correctCount = session.responses.filter((r) => r.isCorrect === true).length;
  const incorrectCount = session.responses.filter((r) => r.isCorrect === false).length;
  const reviewCount = session.responses.filter((r) => r.requiresReview).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/practice">
          <ArrowLeft className="h-4 w-4" />
          Back to Practice
        </Link>
      </Button>

      <PageHeader
        badge="Practice Completed"
        title={`${session.subject?.name ?? "Mixed Practice"} — ${pct.toFixed(1)}%`}
        description="Server-graded results with formatted solutions and marking guidelines."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/analytics">View Analytics</Link>
            </Button>
            <Button asChild>
              <Link href="/practice">New Practice</Link>
            </Button>
          </div>
        }
      />

      {/* Score Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-primary/30 bg-primary/[0.04]">
          <CardHeader className="pb-2">
            <CardDescription>Final Score</CardDescription>
            <CardTitle className="text-3xl text-primary">
              {pct.toFixed(1)}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {Number(session.marksObtained)} / {Number(session.totalMarks)} marks
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Correct</CardDescription>
            <CardTitle className="text-3xl text-success">
              {correctCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Full marks earned
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Incorrect</CardDescription>
            <CardTitle className="text-3xl text-destructive">
              {incorrectCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Review explanations below
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Needs Review</CardDescription>
            <CardTitle className="text-3xl text-warning">
              {reviewCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Subjective / marking scheme
          </CardContent>
        </Card>
      </div>

      {/* Per-Question Breakdown */}
      <div className="space-y-5">
        {session.responses.map((resp, idx) => {
          const submittedStr = String(resp.submittedAnswer ?? "");
          const key = resp.question.answerKey;
          const correctOption = resp.question.options.find(
            (o) => o.id === key?.correctOptionId,
          );
          const submittedOption = resp.question.options.find(
            (o) => o.id === submittedStr,
          );

          const isCorrect = resp.isCorrect === true;
          const borderAccent = isCorrect
            ? "border-l-4 border-l-success"
            : resp.requiresReview
              ? "border-l-4 border-l-warning"
              : "border-l-4 border-l-destructive";

          return (
            <Card key={resp.id} className={borderAccent}>
              <CardHeader className="space-y-3 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">Question {idx + 1}</Badge>
                    <Badge variant="secondary">{resp.question.subject.name}</Badge>
                    {resp.question.topic && (
                      <Badge variant="outline">{resp.question.topic.name}</Badge>
                    )}
                  </div>

                  {isCorrect ? (
                    <Badge variant="success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Correct · {Number(resp.marksAwarded ?? 0)}/{Number(resp.maxMarks)} marks
                    </Badge>
                  ) : resp.requiresReview ? (
                    <Badge variant="warning">
                      <Clock className="h-3.5 w-3.5" />
                      Self-Review
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-destructive/40 bg-destructive/10 text-destructive"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Incorrect · 0/{Number(resp.maxMarks)} marks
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
                {/* Side-by-side Your Answer vs Correct Answer */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div
                    className={
                      isCorrect
                        ? "rounded-xl border border-success/30 bg-success/5 p-3.5"
                        : "rounded-xl border border-border bg-muted/30 p-3.5"
                    }
                  >
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Your Answer
                    </p>
                    {submittedOption ? (
                      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-xs font-bold text-primary">
                          {submittedOption.label}
                        </span>
                        <MarkdownMath
                          content={submittedOption.contentMd}
                          className="[&_p]:mb-0"
                        />
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-foreground">
                        {submittedStr || "Unanswered"}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-success/30 bg-success/5 p-3.5">
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-success">
                      Correct Answer
                    </p>
                    {correctOption ? (
                      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-success text-xs font-bold text-white">
                          {correctOption.label}
                        </span>
                        <MarkdownMath
                          content={correctOption.contentMd}
                          className="[&_p]:mb-0"
                        />
                      </div>
                    ) : key?.numericalValue !== null &&
                      key?.numericalValue !== undefined ? (
                      <p className="text-sm font-medium text-foreground">
                        {Number(key.numericalValue)} (±
                        {Number(key.numericalTolerance ?? 0.01)})
                      </p>
                    ) : key && key.acceptedAnswers.length > 0 ? (
                      <p className="text-sm font-medium text-foreground">
                        {key.acceptedAnswers.join(", ")}
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        See marking scheme below
                      </p>
                    )}
                  </div>
                </div>

                {/* Explanation Callout */}
                {key?.explanationMd && (
                  <div className="rounded-xl border border-primary/20 bg-primary/[0.04] p-4">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                      <Lightbulb className="h-4 w-4" />
                      Step-by-Step Explanation
                    </div>
                    <MarkdownMath content={key.explanationMd} />
                  </div>
                )}

                {/* Provisional AI Study Feedback for Structured / Essay answers */}
                {resp.aiProvisionalNote && (
                  <div className="rounded-xl border border-secondary/30 bg-secondary/5 p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                        Provisional AI Study Feedback
                      </span>
                      <Badge variant="outline">Not an official GCE grade</Badge>
                    </div>
                    <MarkdownMath content={resp.aiProvisionalNote} />
                  </div>
                )}

                {/* Marking Scheme Callout */}
                {key?.markingSchemeMd && (
                  <div className="rounded-xl border border-border bg-muted/30 p-4">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-secondary">
                      <BookOpenCheck className="h-4 w-4" />
                      Marking Scheme
                    </div>
                    <MarkdownMath content={key.markingSchemeMd} />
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

export default function PracticeResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <PracticeResultsContent params={params} />
    </Suspense>
  );
}

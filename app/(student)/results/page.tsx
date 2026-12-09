import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Examination Results",
};

async function ResultsContent() {
  const user = await requireAuth();

  const attempts = user.dbUnavailable
    ? []
    : await prisma.examAttempt
        .findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          include: {
            mockExam: { include: { subject: true, examLevel: true } },
          },
          take: 30,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Assessment History"
        title="Results"
        description="Review your completed mock examination attempts, marks obtained, and topic breakdowns."
      />

      {attempts.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-6 w-6" />}
          title="No examination results yet"
          description="Complete a mock examination to view your marks, percentage score, and detailed corrections here."
          action={
            <Button asChild>
              <Link href="/examinations">Browse Mock Exams</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {attempts.map((attempt) => (
            <Card key={attempt.id}>
              <CardHeader className="flex flex-row items-center justify-between py-4">
                <div>
                  <CardTitle className="text-base">
                    {attempt.mockExam.title} (Attempt #{attempt.attemptNumber})
                  </CardTitle>
                  <CardDescription>
                    {attempt.mockExam.examLevel.shortName} ·{" "}
                    {attempt.mockExam.subject.name}
                  </CardDescription>
                </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={attempt.status === "GRADED" ? "success" : "secondary"}>
                      {attempt.percentage !== null
                        ? `${Number(attempt.percentage).toFixed(1)}%`
                        : attempt.status}
                    </Badge>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/results/${attempt.id}`}>View</Link>
                    </Button>
                  </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <ResultsContent />
    </Suspense>
  );
}

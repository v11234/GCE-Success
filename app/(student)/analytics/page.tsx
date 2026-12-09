import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import {
  StudentCharts,
  type ActivityTrendPoint,
  type SubjectChartPoint,
  type TopicChartPoint,
} from "@/components/analytics/student-charts";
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
  title: "Performance Analytics",
};

async function AnalyticsContent() {
  const user = await requireAuth();

  const [records, recentSessions, recentAttempts] = user.dbUnavailable
    ? [[], [], []]
    : await Promise.all([
        prisma.performanceRecord
          .findMany({
            where: { userId: user.id },
            orderBy: { accuracyPercent: "asc" },
            include: { subject: true, topic: true },
            take: 30,
          })
          .catch(() => []),
        prisma.practiceSession
          .findMany({
            where: {
              userId: user.id,
              status: "COMPLETED",
              percentage: { not: null },
            },
            orderBy: { completedAt: "asc" },
            take: 12,
          })
          .catch(() => []),
        prisma.examAttempt
          .findMany({
            where: { userId: user.id, percentage: { not: null } },
            orderBy: { submittedAt: "asc" },
            take: 12,
          })
          .catch(() => []),
      ]);

  const bySubject = new Map<
    string,
    { sum: number; count: number; attempted: number }
  >();
  for (const rec of records) {
    const key = rec.subject.name;
    const curr = bySubject.get(key) ?? { sum: 0, count: 0, attempted: 0 };
    curr.sum += Number(rec.accuracyPercent);
    curr.count += 1;
    curr.attempted += rec.questionsAttempted;
    bySubject.set(key, curr);
  }

  const subjectData: SubjectChartPoint[] = Array.from(bySubject.entries()).map(
    ([subject, v]) => ({
      subject: subject.length > 14 ? `${subject.slice(0, 12)}…` : subject,
      accuracy: Math.round(v.sum / v.count),
      attempted: v.attempted,
    }),
  );

  const trendData: ActivityTrendPoint[] = [
    ...recentSessions.map((s, idx) => ({
      label: `P${idx + 1}`,
      score: Math.round(Number(s.percentage ?? 0)),
      kind: "Practice" as const,
    })),
    ...recentAttempts.map((a, idx) => ({
      label: `M${idx + 1}`,
      score: Math.round(Number(a.percentage ?? 0)),
      kind: "Mock Exam" as const,
    })),
  ].slice(-12);

  const topicData: TopicChartPoint[] = records
    .filter((r) => Boolean(r.topic))
    .slice(0, 10)
    .map((r) => ({
      topic: r.topic?.name ?? r.subject.name,
      subject: r.subject.name,
      accuracy: Math.round(Number(r.accuracyPercent)),
      attempted: r.questionsAttempted,
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Academic Progress"
        title="Performance Analytics"
        description="Real subject and topic accuracy metrics calculated from your completed practice sessions and mock examinations."
      />

      <StudentCharts
        subjectData={subjectData}
        trendData={trendData}
        topicData={topicData}
        showTopicBreakdown
      />

      {records.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="No topic records yet"
          description="Complete at least one practice session or mock examination to unlock subject accuracy, weak-topic detection, and revision recommendations."
          action={
            <Button asChild>
              <Link href="/practice">Start Practising</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {records.map((rec) => {
            const pct = Number(rec.accuracyPercent);
            const isWeak = pct < 55;
            return (
              <Card key={rec.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={isWeak ? "warning" : "success"}>
                      {pct.toFixed(1)}%
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {rec.questionsCorrect}/{rec.questionsAttempted} correct
                    </span>
                  </div>
                  <CardTitle className="pt-2 text-base">
                    {rec.topic?.name ?? rec.subject.name}
                  </CardTitle>
                  <CardDescription>{rec.subject.name}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={isWeak ? "h-full bg-warning" : "h-full bg-success"}
                      style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Note: Analytics and readiness indicators are internal learning estimates
        based on your platform activity—not official Cameroon GCE Board grade
        predictions.
      </p>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AnalyticsContent />
    </Suspense>
  );
}

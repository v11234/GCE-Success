import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  ClipboardCheck,
  Clock,
  FileText,
  Sparkles,
} from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import {
  StudentCharts,
  type ActivityTrendPoint,
  type SubjectChartPoint,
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
  title: "Student Dashboard",
};

async function DashboardContent() {
  const user = await requireAuth();

  let examLevelName: string | null = null;
  let examYear: number | null = null;
  let onboardingCompleted = user.onboardingCompleted;
  let selectedSubjects: {
    id: string;
    name: string;
    code: string;
    topicCount: number;
    questionCount: number;
  }[] = [];
  let practiceCount = 0;
  let mockExamCount = 0;
  let questionsPractised = 0;
  let avgAccuracy: number | null = null;
  let subjectChartData: SubjectChartPoint[] = [];
  let trendChartData: ActivityTrendPoint[] = [];

  if (!user.dbUnavailable) {
    try {
      const [
        profile,
        practiceAgg,
        completedPractice,
        completedMocks,
        perfAgg,
        perfRecords,
        recentSessions,
        recentAttempts,
      ] = await Promise.all([
          prisma.studentProfile.findUnique({
            where: { userId: user.id },
            include: {
              examLevel: true,
              subjects: {
                include: {
                  subject: {
                    include: {
                      _count: {
                        select: {
                          topics: { where: { status: "PUBLISHED" } },
                          questions: { where: { status: "PUBLISHED" } },
                        },
                      },
                    },
                  },
                },
              },
            },
          }),
          prisma.practiceResponse.count({
            where: { practiceSession: { userId: user.id } },
          }),
          prisma.practiceSession.count({
            where: { userId: user.id, status: "COMPLETED" },
          }),
          prisma.examAttempt.count({
            where: {
              userId: user.id,
              status: { in: ["SUBMITTED", "AUTO_SUBMITTED", "GRADED"] },
            },
          }),
          prisma.performanceRecord.aggregate({
            where: { userId: user.id },
            _avg: { accuracyPercent: true },
          }),
          prisma.performanceRecord.findMany({
            where: { userId: user.id },
            include: { subject: true },
            take: 30,
          }),
          prisma.practiceSession.findMany({
            where: { userId: user.id, status: "COMPLETED", percentage: { not: null } },
            orderBy: { completedAt: "asc" },
            take: 10,
          }),
          prisma.examAttempt.findMany({
            where: { userId: user.id, percentage: { not: null } },
            orderBy: { submittedAt: "asc" },
            take: 10,
          }),
        ]);

      if (profile) {
        onboardingCompleted = profile.onboardingCompleted;
        examLevelName = profile.examLevel?.name ?? null;
        examYear = profile.examYear;
        selectedSubjects = profile.subjects.map((s) => ({
          id: s.subject.id,
          name: s.subject.name,
          code: s.subject.code,
          topicCount: s.subject._count.topics,
          questionCount: s.subject._count.questions,
        }));
      }

      questionsPractised = practiceAgg;
      practiceCount = completedPractice;
      mockExamCount = completedMocks;
      avgAccuracy =
        perfAgg._avg.accuracyPercent !== null
          ? Number(perfAgg._avg.accuracyPercent)
          : null;

      const bySubject = new Map<string, { sum: number; count: number; attempted: number }>();
      for (const rec of perfRecords) {
        const key = rec.subject.name;
        const curr = bySubject.get(key) ?? { sum: 0, count: 0, attempted: 0 };
        curr.sum += Number(rec.accuracyPercent);
        curr.count += 1;
        curr.attempted += rec.questionsAttempted;
        bySubject.set(key, curr);
      }
      subjectChartData = Array.from(bySubject.entries()).map(([subject, v]) => ({
        subject: subject.length > 14 ? `${subject.slice(0, 12)}…` : subject,
        accuracy: Math.round(v.sum / v.count),
        attempted: v.attempted,
      }));

      trendChartData = [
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
    } catch {
      // Handled by dbUnavailable banner in AppShell
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        badge={
          examLevelName
            ? `${examLevelName}${examYear ? ` · ${examYear}` : ""}`
            : "Student Dashboard"
        }
        title={`Welcome, ${user.fullName ?? "Student"}`}
        description="Track your real practice progress, sit timed mock exams, and focus on the topics that matter most."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/onboarding">
                {onboardingCompleted ? "Update Profile" : "Complete Onboarding"}
              </Link>
            </Button>
            <Button asChild>
              <Link href="/practice">
                Start Practice
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        }
      />

      {!onboardingCompleted && (
        <Card className="border-primary/40 bg-primary/[0.04]">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge className="mb-2">
                <Sparkles className="h-3 w-3" />
                Action Recommended
              </Badge>
              <CardTitle>Complete your academic onboarding</CardTitle>
              <CardDescription>
                Select your GCE level (O Level or A Level), target exam year,
                and subjects to personalize your dashboard and practice library.
              </CardDescription>
            </div>
            <Button asChild className="shrink-0">
              <Link href="/onboarding">
                Continue Onboarding
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
        </Card>
      )}

      {/* Real DB Overview Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Questions Practised</CardDescription>
            <CardTitle className="text-3xl">{questionsPractised}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Recorded from completed practice responses
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Practice Sessions</CardDescription>
            <CardTitle className="text-3xl">{practiceCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Completed sessions across all subjects
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Mock Exams Taken</CardDescription>
            <CardTitle className="text-3xl">{mockExamCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Submitted timed mock examinations
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Accuracy</CardDescription>
            <CardTitle className="text-3xl">
              {avgAccuracy !== null ? `${avgAccuracy.toFixed(1)}%` : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {avgAccuracy !== null
              ? "Based on graded practice & exam data"
              : "Complete a practice session to calculate"}
          </CardContent>
        </Card>
      </div>

      {/* Real DB Performance Charts */}
      <StudentCharts
        subjectData={subjectChartData}
        trendData={trendChartData}
      />

      {/* Selected Subjects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            Your Selected Subjects
          </h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/subjects">View all</Link>
          </Button>
        </div>

        {selectedSubjects.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title="No subjects selected yet"
            description="Complete onboarding or visit Settings to choose your O Level or A Level subjects."
            action={
              <Button asChild>
                <Link href="/onboarding">Select Subjects</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {selectedSubjects.map((subject) => (
              <Card key={subject.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">{subject.code}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {subject.topicCount} topics
                    </span>
                  </div>
                  <CardTitle className="pt-2">{subject.name}</CardTitle>
                  <CardDescription>
                    {subject.questionCount} published question(s) available
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" size="sm" asChild className="w-full">
                    <Link href={`/subjects/${subject.id}`}>Open Subject</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Quick Access</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/practice",
              icon: ClipboardCheck,
              title: "Interactive Practice",
              desc: "Practise by subject, topic, or difficulty.",
            },
            {
              href: "/examinations",
              icon: Clock,
              title: "Mock Examinations",
              desc: "Timed exam simulations with autosave.",
            },
            {
              href: "/past-questions",
              icon: FileText,
              title: "Past Papers",
              desc: "Browse O/A Level past papers & schemes.",
            },
            {
              href: "/ai-tutor",
              icon: Bot,
              title: "AI Personal Tutor",
              desc: "Step-by-step help on tricky concepts.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="group">
                <Card className="h-full transition-all group-hover:border-primary/50 group-hover:shadow-md">
                  <CardHeader>
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base">{item.title}</CardTitle>
                    <CardDescription>{item.desc}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      <Card className="bg-muted/40">
        <CardContent className="flex items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <BarChart3 className="h-5 w-5 text-primary shrink-0" />
            <span>
              Want deeper topic accuracy breakdowns and weakness detection?
            </span>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/analytics">Open Analytics</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-10 w-64 animate-pulse rounded bg-muted" />
          <div className="grid gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

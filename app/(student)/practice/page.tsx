import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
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
  title: "Interactive Practice",
};

const PRACTICE_MODES = [
  { key: "BY_SUBJECT", title: "Practice by Subject", desc: "Focus on one O/A Level subject." },
  { key: "BY_TOPIC", title: "Practice by Topic", desc: "Drill a specific syllabus topic." },
  { key: "BY_DIFFICULTY", title: "Practice by Difficulty", desc: "Easy, Medium, or Hard sets." },
  { key: "WEAK_TOPIC", title: "Weak-Topic Practice", desc: "Target topics with lower accuracy." },
  { key: "RANDOM", title: "Random Mixed Practice", desc: "Shuffle published questions across subjects." },
  { key: "PAST_PAPER", title: "Past-Paper Practice", desc: "Work through paper-linked questions." },
];

async function PracticeContent() {
  const user = await requireAuth();

  const [publishedCount, recentSessions] = user.dbUnavailable
    ? [0, []]
    : await Promise.all([
        prisma.question.count({ where: { status: "PUBLISHED" } }).catch(() => 0),
        prisma.practiceSession
          .findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
            include: { subject: true },
            take: 10,
          })
          .catch(() => []),
      ]);

  return (
    <div className="space-y-8">
      <PageHeader
        badge={`${publishedCount} Published Questions`}
        title="Interactive Practice"
        description="Choose a practice mode to sharpen your GCE examination technique with server-side grading and explanations."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PRACTICE_MODES.map((mode) => (
          <Card key={mode.key}>
            <CardHeader>
              <CardTitle className="text-base">{mode.title}</CardTitle>
              <CardDescription>{mode.desc}</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="outline">
                {publishedCount > 0 ? "Ready" : "Add questions in Admin"}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Recent Practice Sessions
        </h2>
        {recentSessions.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-6 w-6" />}
            title="No practice sessions yet"
            description="Your completed and in-progress practice sessions will appear here with scores and topic breakdowns."
            action={
              <Button variant="outline" asChild>
                <Link href="/subjects">Browse Subjects</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-3">
            {recentSessions.map((session) => (
              <Card key={session.id}>
                <CardHeader className="flex flex-row items-center justify-between py-4">
                  <div>
                    <CardTitle className="text-base">
                      {session.subject?.name ?? "Mixed Subjects"} ·{" "}
                      {session.mode.replaceAll("_", " ")}
                    </CardTitle>
                    <CardDescription>
                      {session.questionCount} questions · Status: {session.status}
                    </CardDescription>
                  </div>
                  <Badge variant={session.status === "COMPLETED" ? "success" : "secondary"}>
                    {session.percentage !== null
                      ? `${Number(session.percentage).toFixed(1)}%`
                      : session.status}
                  </Badge>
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

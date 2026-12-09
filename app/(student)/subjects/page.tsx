import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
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
  title: "My Subjects",
};

async function SubjectsContent() {
  const user = await requireAuth();

  let subjects: {
    id: string;
    name: string;
    code: string;
    levelName: string;
    topicCount: number;
    questionCount: number;
    selected: boolean;
  }[] = [];

  if (!user.dbUnavailable) {
    try {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: user.id },
        include: { subjects: true },
      });
      const selectedIds = new Set(profile?.subjects.map((s) => s.subjectId) ?? []);

      const rows = await prisma.subject.findMany({
        where: {
          isActive: true,
          ...(profile?.examLevelId ? { examLevelId: profile.examLevelId } : {}),
        },
        orderBy: { sortOrder: "asc" },
        include: {
          examLevel: true,
          _count: {
            select: {
              topics: { where: { status: "PUBLISHED" } },
              questions: { where: { status: "PUBLISHED" } },
            },
          },
        },
      });

      subjects = rows.map((row) => ({
        id: row.id,
        name: row.name,
        code: row.code,
        levelName: row.examLevel.shortName,
        topicCount: row._count.topics,
        questionCount: row._count.questions,
        selected: selectedIds.has(row.id),
      }));
    } catch {
      // Handled gracefully
    }
  }

  return (
    <div>
      <PageHeader
        badge="Academic Catalog"
        title="My Subjects"
        description="Browse your selected GCE subjects, syllabus topics, and available practice questions."
        action={
          <Button variant="outline" asChild>
            <Link href="/onboarding">Change Selected Subjects</Link>
          </Button>
        }
      />

      {subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No subjects found"
          description="Seed the database with starter O Level & A Level subjects or add them in the Admin portal."
          action={
            <Button asChild>
              <Link href="/onboarding">Open Onboarding</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <Card key={subject.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={subject.selected ? "default" : "outline"}>
                    {subject.levelName} · {subject.code}
                  </Badge>
                  {subject.selected && <Badge variant="success">Enrolled</Badge>}
                </div>
                <CardTitle className="pt-2">{subject.name}</CardTitle>
                <CardDescription>
                  {subject.topicCount} topic(s) · {subject.questionCount} published
                  question(s)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" size="sm" asChild className="w-full">
                  <Link href={`/subjects/${subject.id}`}>Explore Topics</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SubjectsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <SubjectsContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Layers } from "lucide-react";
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
  title: "Subject Details",
};

async function SubjectDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();
  if (user.dbUnavailable) {
    return (
      <EmptyState
        icon={<Layers className="h-6 w-6" />}
        title="Database connection required"
        description="Connect PostgreSQL and run migrations to view subject topics."
      />
    );
  }

  const subject = await prisma.subject.findUnique({
    where: { id },
    include: {
      examLevel: true,
      topics: {
        where: { parentId: null, status: "PUBLISHED" },
        orderBy: { sortOrder: "asc" },
        include: {
          subtopics: {
            where: { status: "PUBLISHED" },
            orderBy: { sortOrder: "asc" },
          },
          _count: {
            select: { questions: { where: { status: "PUBLISHED" } } },
          },
        },
      },
    },
  });

  if (!subject) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/subjects">
          <ArrowLeft className="h-4 w-4" />
          Back to Subjects
        </Link>
      </Button>

      <PageHeader
        badge={`${subject.examLevel.shortName} · Code ${subject.code}`}
        title={subject.name}
        description={
          subject.description ??
          "Explore syllabus topics, subtopics, and practise published questions."
        }
        action={
          <Button asChild>
            <Link href={`/practice?subjectId=${subject.id}`}>
              Practise {subject.name}
            </Link>
          </Button>
        }
      />

      {subject.topics.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title="No published topics yet"
          description="Topics for this subject can be added and published from the Admin Topics manager."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {subject.topics.map((topic) => (
            <Card key={topic.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">{topic.difficulty}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {topic._count.questions} question(s)
                  </span>
                </div>
                <CardTitle className="pt-1">{topic.name}</CardTitle>
                {topic.description && (
                  <CardDescription>{topic.description}</CardDescription>
                )}
              </CardHeader>
              {topic.subtopics.length > 0 && (
                <CardContent>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Subtopics
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {topic.subtopics.map((sub) => (
                      <Badge key={sub.id} variant="secondary">
                        {sub.name}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SubjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <SubjectDetailContent params={params} />
    </Suspense>
  );
}

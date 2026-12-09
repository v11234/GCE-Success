import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { Layers } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { createTopicAction } from "@/modules/admin/actions";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Manage Topics",
};

async function AdminTopicsContent() {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);

  const [subjects, topics] = actor.dbUnavailable
    ? [[], []]
    : await Promise.all([
        prisma.subject
          .findMany({
            orderBy: { name: "asc" },
            include: { examLevel: true },
          })
          .catch(() => []),
        prisma.topic
          .findMany({
            orderBy: { createdAt: "desc" },
            include: {
              subject: { include: { examLevel: true } },
              _count: { select: { questions: true } },
            },
            take: 60,
          })
          .catch(() => []),
      ]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Academic Structure"
        title="Topics & Subtopics"
        description="Organize syllabus topics under each GCE subject."
      />

      {subjects.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Topic</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              action={createTopicAction}
              className="grid gap-3 sm:grid-cols-4"
            >
              <select
                name="subjectId"
                required
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.examLevel.shortName} — {s.name}
                  </option>
                ))}
              </select>
              <Input name="name" placeholder="Topic Name (e.g. Algebra)" required />
              <select
                name="difficulty"
                defaultValue="MEDIUM"
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
              <Button type="submit">Add Topic</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {topics.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title="No topics created yet"
          description="Add topics above so questions and resources can be mapped to the GCE syllabus."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => (
            <Card key={topic.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">
                    {topic.subject.examLevel.shortName} · {topic.subject.name}
                  </Badge>
                  <Badge variant="secondary">{topic.difficulty}</Badge>
                </div>
                <CardTitle className="pt-2 text-base">{topic.name}</CardTitle>
                <CardDescription>
                  {topic._count.questions} question(s) · {topic.status}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminTopicsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminTopicsContent />
    </Suspense>
  );
}

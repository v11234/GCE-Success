import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { BookOpen } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { createSubjectAction } from "@/modules/admin/actions";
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
  title: "Manage Subjects",
};

async function AdminSubjectsContent() {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);

  const [levels, subjects] = actor.dbUnavailable
    ? [[], []]
    : await Promise.all([
        prisma.examLevel.findMany({ orderBy: { sortOrder: "asc" } }).catch(() => []),
        prisma.subject
          .findMany({
            orderBy: [{ examLevel: { sortOrder: "asc" } }, { sortOrder: "asc" }],
            include: {
              examLevel: true,
              _count: { select: { topics: true, questions: true } },
            },
          })
          .catch(() => []),
      ]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Academic Structure"
        title="Subjects"
        description="Configure O Level and A Level subjects and GCE syllabus codes."
      />

      {levels.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Subject</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              action={createSubjectAction}
              className="grid gap-3 sm:grid-cols-4"
            >
              <select
                name="examLevelId"
                required
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.shortName}
                  </option>
                ))}
              </select>
              <Input name="code" placeholder="GCE Code (e.g. 0570)" required />
              <Input name="name" placeholder="Subject Name" required />
              <Button type="submit">Add Subject</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No subjects configured yet"
          description="Create an Examination Level first or run `pnpm db:seed`."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <Card key={subject.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">
                    {subject.examLevel.shortName} · {subject.code}
                  </Badge>
                  <Badge variant={subject.isActive ? "success" : "warning"}>
                    {subject.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <CardTitle className="pt-2 text-base">{subject.name}</CardTitle>
                <CardDescription>
                  {subject._count.topics} topic(s) · {subject._count.questions}{" "}
                  question(s)
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminSubjectsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminSubjectsContent />
    </Suspense>
  );
}

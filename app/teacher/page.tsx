import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Teacher Dashboard" };

async function TeacherOverviewContent() {
  const user = await requireRole([RoleType.TEACHER, RoleType.ADMIN]);

  const [authoredQuestions, authoredResources, assignedSubjects] =
    user.dbUnavailable
      ? [0, 0, 0]
      : await Promise.all([
          prisma.question.count({ where: { authorId: user.id } }).catch(() => 0),
          prisma.learningResource.count({ where: { authorId: user.id } }).catch(() => 0),
          prisma.teacherSubject
            .count({ where: { teacherProfile: { userId: user.id } } })
            .catch(() => 0),
        ]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Teacher Portal"
        title={`Welcome, ${user.fullName ?? "Teacher"}`}
        description="Contribute GCE practice questions, explanations, and syllabus learning resources for your assigned subjects."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Assigned Subjects</CardDescription>
            <CardTitle className="text-3xl">{assignedSubjects}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Authored Questions</CardDescription>
            <CardTitle className="text-3xl">{authoredQuestions}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Learning Resources</CardDescription>
            <CardTitle className="text-3xl">{authoredResources}</CardTitle>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}

export default function TeacherDashboardPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <TeacherOverviewContent />
    </Suspense>
  );
}

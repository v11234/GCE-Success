import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { BookOpen } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Assigned Subjects" };

async function TeacherSubjectsContent() {
  const user = await requireRole([RoleType.TEACHER, RoleType.ADMIN]);
  const assigned = user.dbUnavailable
    ? []
    : await prisma.teacherSubject
        .findMany({
          where: { teacherProfile: { userId: user.id } },
          include: { subject: { include: { examLevel: true } } },
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Teacher Portal"
        title="Assigned Subjects"
        description="GCE subjects assigned to your teaching profile."
      />
      {assigned.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No subjects assigned yet"
          description="An Administrator can assign O Level and A Level subjects to your teacher profile."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assigned.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <Badge variant="outline" className="w-fit">
                  {item.subject.examLevel.shortName} · {item.subject.code}
                </Badge>
                <CardTitle className="pt-2">{item.subject.name}</CardTitle>
                <CardDescription>Assigned subject</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TeacherSubjectsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <TeacherSubjectsContent />
    </Suspense>
  );
}

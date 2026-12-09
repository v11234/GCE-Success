import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { GraduationCap } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { createExamLevelAction } from "@/modules/admin/actions";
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
  title: "Examination Levels",
};

async function AdminLevelsContent() {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);

  const levels = actor.dbUnavailable
    ? []
    : await prisma.examLevel
        .findMany({
          orderBy: { sortOrder: "asc" },
          include: { _count: { select: { subjects: true } } },
        })
        .catch(() => []);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Academic Structure"
        title="Examination Levels"
        description="Manage GCE Ordinary Level, Advanced Level, or additional examination tiers."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Examination Level</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={createExamLevelAction}
            className="grid gap-3 sm:grid-cols-4"
          >
            <Input name="code" placeholder="Code (e.g. O_LEVEL)" required />
            <Input name="name" placeholder="Full Name" required />
            <Input name="shortName" placeholder="Short Name (e.g. O Level)" required />
            <Button type="submit">Add Level</Button>
          </form>
        </CardContent>
      </Card>

      {levels.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-6 w-6" />}
          title="No examination levels yet"
          description="Seed the database (`pnpm db:seed`) or create O Level and A Level above."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {levels.map((level) => (
            <Card key={level.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge>{level.code}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {level._count.subjects} subjects
                  </span>
                </div>
                <CardTitle className="pt-2">{level.name}</CardTitle>
                {level.description && (
                  <CardDescription>{level.description}</CardDescription>
                )}
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminLevelsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminLevelsContent />
    </Suspense>
  );
}

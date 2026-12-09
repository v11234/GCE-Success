import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { CheckSquare } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata: Metadata = { title: "Teacher Submissions" };

async function TeacherSubmissionsContent() {
  await requireRole([RoleType.TEACHER, RoleType.ADMIN]);
  return (
    <div>
      <PageHeader
        badge="Teacher Portal"
        title="Review Submissions"
        description="Track editorial review decisions and feedback from Content Managers."
      />
      <EmptyState
        icon={<CheckSquare className="h-6 w-6" />}
        title="No submissions yet"
        description="Questions you submit for publication review will appear here with reviewer feedback."
      />
    </div>
  );
}

export default function TeacherSubmissionsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <TeacherSubmissionsContent />
    </Suspense>
  );
}

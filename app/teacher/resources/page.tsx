import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { FolderKanban } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata: Metadata = { title: "Teacher Resources" };

async function TeacherResourcesContent() {
  await requireRole([RoleType.TEACHER, RoleType.ADMIN]);
  return (
    <div>
      <PageHeader
        badge="Teacher Portal"
        title="Learning Resources"
        description="Draft revision notes and formula sheets for your assigned GCE subjects."
      />
      <EmptyState
        icon={<FolderKanban className="h-6 w-6" />}
        title="No learning resources created yet"
        description="Resource creation and R2 PDF attachment uploads are built in Phase 4."
      />
    </div>
  );
}

export default function TeacherResourcesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <TeacherResourcesContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { Megaphone } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata: Metadata = { title: "Announcements" };

async function AdminAnnouncementsContent() {
  await requireRole([RoleType.ADMIN]);
  return (
    <div>
      <PageHeader
        badge="Communications"
        title="Platform Announcements"
        description="Broadcast examination notices and platform updates to O Level and A Level students."
      />
      <EmptyState
        icon={<Megaphone className="h-6 w-6" />}
        title="Announcement broadcasting ready for Phase 9"
        description="Broadcast notifications and Resend email dispatches will be wired in Phase 9."
      />
    </div>
  );
}

export default function AdminAnnouncementsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminAnnouncementsContent />
    </Suspense>
  );
}

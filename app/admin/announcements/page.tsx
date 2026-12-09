import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { Send } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { broadcastAnnouncementAction } from "@/modules/notifications/actions";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "Announcements" };

async function AdminAnnouncementsContent() {
  await requireRole([RoleType.ADMIN]);
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        badge="Communications"
        title="Platform Announcements"
        description="Broadcast examination notices and platform updates directly to all active students' notification inboxes."
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Send Announcement</CardTitle>
          <CardDescription>
            Creates an in-app notification for every active user and records an
            audit log entry.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={broadcastAnnouncementAction} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Title *
              </label>
              <Input
                name="title"
                placeholder="e.g. New 2025 O Level Mathematics Mock Exam Published"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Message *
              </label>
              <Textarea
                name="body"
                placeholder="Write your announcement message..."
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Link Path (Optional)
              </label>
              <Input name="linkUrl" placeholder="/examinations" />
            </div>
            <Button type="submit">
              <Send className="h-4 w-4" />
              Broadcast to All Users
            </Button>
          </form>
        </CardContent>
      </Card>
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

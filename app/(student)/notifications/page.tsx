import { Suspense } from "react";
import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Notifications",
};

async function NotificationsContent() {
  const user = await requireAuth();

  const notifications = user.dbUnavailable
    ? []
    : await prisma.notification
        .findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 30,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Inbox"
        title="Notifications"
        description="Announcements, examination reminders, subscription updates, and payment confirmations."
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="You're all caught up"
          description="Platform announcements, study reminders, and Mobile Money payment updates will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card key={n.id} className={n.isRead ? "opacity-80" : "border-primary/40"}>
              <CardHeader className="py-4">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{n.title}</CardTitle>
                  <Badge variant={n.isRead ? "outline" : "default"}>
                    {n.type.replaceAll("_", " ")}
                  </Badge>
                </div>
                <CardDescription>{n.body}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <NotificationsContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { UserSettingsForms } from "@/components/settings/user-settings-forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Account Settings",
};

async function SettingsContent() {
  const user = await requireAuth();

  const [dbUser, profile, notifPref] = user.dbUnavailable
    ? [null, null, null]
    : await Promise.all([
        prisma.user
          .findUnique({
            where: { id: user.id },
            select: { fullName: true, phoneNumber: true },
          })
          .catch(() => null),
        prisma.studentProfile
          .findUnique({
            where: { userId: user.id },
            include: {
              examLevel: true,
              subjects: { include: { subject: true } },
            },
          })
          .catch(() => null),
        prisma.notificationPreference
          .findUnique({ where: { userId: user.id } })
          .catch(() => null),
      ]);

  const isAdmin = user.roles.includes("ADMIN");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        badge="Account & Preferences"
        title="Settings"
        description="Manage your GCE Success profile, Cameroon Mobile Money phone, selected subjects, notifications, and display theme."
        action={
          isAdmin ? (
            <Button variant="outline" asChild>
              <Link href="/admin/settings">Admin System Settings</Link>
            </Button>
          ) : undefined
        }
      />

      <UserSettingsForms
        initialFullName={dbUser?.fullName ?? user.fullName ?? ""}
        initialPhone={dbUser?.phoneNumber ?? ""}
        initialExamYear={profile?.examYear ?? 2027}
        notifications={{
          emailAnnouncements: notifPref?.emailAnnouncements ?? true,
          emailPayments: notifPref?.emailPayments ?? true,
          emailStudyReminders: notifPref?.emailStudyReminders ?? true,
          inAppAll: notifPref?.inAppAll ?? true,
        }}
      />

      {/* Academic Profile Summary */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">
              Academic Level &amp; Subjects
            </CardTitle>
            <CardDescription>
              Assigned roles: {user.roles.join(", ")} · Email: {user.email}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/onboarding">Change Level &amp; Subjects</Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Examination Level</span>
            <span className="font-medium text-foreground">
              {profile?.examLevel?.name ?? "Not selected"}
            </span>
          </div>
          <div>
            <p className="mb-2 text-muted-foreground">Selected Subjects</p>
            {profile && profile.subjects.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.subjects.map((s) => (
                  <Badge key={s.id} variant="outline">
                    {s.subject.name}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No subjects selected yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <SettingsContent />
    </Suspense>
  );
}

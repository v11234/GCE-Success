import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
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

  const profile = user.dbUnavailable
    ? null
    : await prisma.studentProfile
        .findUnique({
          where: { userId: user.id },
          include: {
            examLevel: true,
            subjects: { include: { subject: true } },
          },
        })
        .catch(() => null);

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        badge="Account"
        title="Settings"
        description="Review your account roles, academic profile, and GCE subject selections."
      />

      <Card>
        <CardHeader>
          <CardTitle>Profile Summary</CardTitle>
          <CardDescription>
            Synced with your Clerk authentication account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Full Name</span>
            <span className="font-medium text-foreground">
              {user.fullName ?? "Not set"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Email</span>
            <span className="font-medium text-foreground">{user.email}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Assigned Roles</span>
            <div className="flex flex-wrap gap-1.5">
              {user.roles.map((role) => (
                <Badge key={role} variant="secondary">
                  {role}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Academic Preferences</CardTitle>
            <CardDescription>
              Examination level, target year, subjects, and learning goals.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/onboarding">Edit Academic Profile</Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Examination Level</span>
            <span className="font-medium text-foreground">
              {profile?.examLevel?.name ?? "Not selected"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Target Exam Year</span>
            <span className="font-medium text-foreground">
              {profile?.examYear ?? "Not set"}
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

import { Suspense } from "react";
import { RoleType } from "@prisma/client";
import { requireRole } from "@/lib/auth/session";
import { isClerkConfigured } from "@/lib/env";
import { teacherNavItems } from "@/config/navigation";
import { AppShell } from "@/components/layout/app-shell";

async function TeacherShellWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole([RoleType.TEACHER, RoleType.ADMIN]);

  return (
    <AppShell
      portal="Teacher"
      navItems={teacherNavItems}
      userName={user.fullName ?? user.email}
      userRoles={user.roles}
      clerkEnabled={isClerkConfigured()}
      dbUnavailable={user.dbUnavailable}
    >
      {children}
    </AppShell>
  );
}

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <TeacherShellWrapper>{children}</TeacherShellWrapper>
    </Suspense>
  );
}

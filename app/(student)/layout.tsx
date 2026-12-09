import { Suspense } from "react";
import { requireAuth } from "@/lib/auth/session";
import { isClerkConfigured } from "@/lib/env";
import { studentNavItems } from "@/config/navigation";
import { AppShell } from "@/components/layout/app-shell";

async function StudentShellWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();

  return (
    <AppShell
      portal="Student"
      navItems={studentNavItems}
      userName={user.fullName ?? user.email}
      userRoles={user.roles}
      clerkEnabled={isClerkConfigured()}
      dbUnavailable={user.dbUnavailable}
    >
      {children}
    </AppShell>
  );
}

export default function StudentLayout({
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
      <StudentShellWrapper>{children}</StudentShellWrapper>
    </Suspense>
  );
}

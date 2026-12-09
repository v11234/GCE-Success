import { Suspense } from "react";
import { RoleType } from "@prisma/client";
import { requireRole } from "@/lib/auth/session";
import { isClerkConfigured } from "@/lib/env";
import { adminNavItems } from "@/config/navigation";
import { AppShell } from "@/components/layout/app-shell";

async function AdminShellWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);

  return (
    <AppShell
      portal="Admin"
      navItems={adminNavItems}
      userName={user.fullName ?? user.email}
      userRoles={user.roles}
      clerkEnabled={isClerkConfigured()}
      dbUnavailable={user.dbUnavailable}
    >
      {children}
    </AppShell>
  );
}

export default function AdminLayout({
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
      <AdminShellWrapper>{children}</AdminShellWrapper>
    </Suspense>
  );
}

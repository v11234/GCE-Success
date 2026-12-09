import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { Users } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { toggleUserRoleAction } from "@/modules/admin/actions";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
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
  title: "Users & Roles",
};

const ALL_ROLES: RoleType[] = [
  RoleType.STUDENT,
  RoleType.TEACHER,
  RoleType.CONTENT_MANAGER,
  RoleType.ADMIN,
];

async function AdminUsersContent() {
  const actor = await requireRole([RoleType.ADMIN]);

  const users = actor.dbUnavailable
    ? []
    : await prisma.user
        .findMany({
          orderBy: { createdAt: "desc" },
          include: { roles: true },
          take: 50,
        })
        .catch(() => []);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="RBAC"
        title="Users & Roles"
        description="Assign or remove multi-role permissions. All role changes are recorded in Audit Logs."
      />

      {users.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No users found in PostgreSQL"
          description="Connect PostgreSQL and run migrations to sync Clerk users."
        />
      ) : (
        <div className="space-y-3">
          {users.map((u) => {
            const roleSet = new Set(u.roles.map((r) => r.role));
            return (
              <Card key={u.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">
                        {u.fullName ?? u.email}
                      </CardTitle>
                      <CardDescription>{u.email}</CardDescription>
                    </div>
                    <Badge variant={u.status === "ACTIVE" ? "success" : "warning"}>
                      {u.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {ALL_ROLES.map((role) => {
                    const active = roleSet.has(role);
                    return (
                      <form key={role} action={toggleUserRoleAction}>
                        <input type="hidden" name="userId" value={u.id} />
                        <input type="hidden" name="role" value={role} />
                        <Button
                          type="submit"
                          size="sm"
                          variant={active ? "default" : "outline"}
                        >
                          {active ? "✓ " : "+ "}
                          {role.replaceAll("_", " ")}
                        </Button>
                      </form>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminUsersContent />
    </Suspense>
  );
}

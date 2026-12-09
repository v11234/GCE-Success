import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { Shield } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Audit Logs" };

async function AdminAuditLogsContent() {
  const actor = await requireRole([RoleType.ADMIN]);
  const logs = actor.dbUnavailable
    ? []
    : await prisma.auditLog
        .findMany({
          orderBy: { createdAt: "desc" },
          include: { actor: true },
          take: 50,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Security & Compliance"
        title="Audit Logs"
        description="Immutable log of sensitive administrative actions including role changes and academic structure edits."
      />
      {logs.length === 0 ? (
        <EmptyState
          icon={<Shield className="h-6 w-6" />}
          title="No audit events recorded yet"
          description="Role assignments, level/subject updates, and content publications will be logged here automatically."
        />
      ) : (
        <div className="space-y-2">
          {logs.map((log) => (
            <Card key={log.id}>
              <CardHeader className="flex flex-row items-center justify-between py-3.5">
                <div>
                  <CardTitle className="text-sm">{log.action}</CardTitle>
                  <CardDescription>
                    Actor: {log.actor?.email ?? "System"} · Entity:{" "}
                    {log.entityType} ({log.entityId ?? "—"})
                  </CardDescription>
                </div>
                <Badge variant="outline">
                  {log.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                </Badge>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminAuditLogsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminAuditLogsContent />
    </Suspense>
  );
}

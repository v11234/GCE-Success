import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import {
  AuditLogsViewer,
  type ActiveUserRow,
  type AuditLogRow,
} from "@/components/admin/audit-logs-viewer";

export const metadata: Metadata = { title: "Audit Logs & Live Activity" };

async function loadAuditLogData(): Promise<{
  logs: AuditLogRow[];
  activeUsers: ActiveUserRow[];
}> {
  const rawLogs = await prisma.auditLog
    .findMany({
      orderBy: { createdAt: "desc" },
      include: {
        actor: {
          select: {
            id: true,
            email: true,
            fullName: true,
            roles: { select: { role: true } },
          },
        },
      },
      take: 250,
    })
    .catch(() => []);

  const nowMs = Date.now();
  const fifteenMinsAgo = nowMs - 15 * 60 * 1000;
  const fiveMinsAgo = nowMs - 5 * 60 * 1000;
  const activeByUserId = new Map<string, ActiveUserRow>();

  for (const log of rawLogs) {
    if (!log.actor) continue;
    const ts = log.createdAt.getTime();
    if (ts < fifteenMinsAgo) continue;
    if (activeByUserId.has(log.actor.id)) continue;

    const meta = (log.metadata ?? {}) as {
      activity?: string;
      pathname?: string;
    };

    activeByUserId.set(log.actor.id, {
      userId: log.actor.id,
      name: log.actor.fullName ?? log.actor.email,
      email: log.actor.email,
      roles: log.actor.roles.map((r) => r.role),
      currentActivity: meta.activity ?? log.action.replaceAll("_", " "),
      pathname: meta.pathname ?? null,
      ipAddress: log.ipAddress,
      lastSeenIso: log.createdAt.toISOString(),
      isOnlineNow: ts >= fiveMinsAgo,
    });
  }

  const logs: AuditLogRow[] = rawLogs.map((log) => ({
    id: log.id,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    actorEmail: log.actor?.email ?? "System",
    actorName: log.actor?.fullName ?? null,
    ipAddress: log.ipAddress,
    metadataJson:
      log.metadata !== null && log.metadata !== undefined
        ? JSON.stringify(log.metadata, null, 2)
        : null,
    createdAtIso: log.createdAt.toISOString(),
  }));

  return {
    logs,
    activeUsers: Array.from(activeByUserId.values()),
  };
}

async function AdminAuditLogsContent() {
  const actor = await requireRole([RoleType.ADMIN]);
  const { logs, activeUsers } = actor.dbUnavailable
    ? { logs: [], activeUsers: [] }
    : await loadAuditLogData();

  return (
    <div>
      <PageHeader
        badge="Security & Live Activity"
        title="Audit Logs & Active Users"
        description="See who is logged in and what they are working on right now, plus a full searchable audit trail with CSV export."
      />
      <AuditLogsViewer logs={logs} activeUsers={activeUsers} />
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

"use client";

import * as React from "react";
import { toast } from "react-toastify";
import {
  Activity,
  ChevronDown,
  ChevronRight,
  Download,
  Search,
  Shield,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface ActiveUserRow {
  userId: string;
  name: string;
  email: string;
  roles: string[];
  currentActivity: string;
  pathname: string | null;
  ipAddress: string | null;
  lastSeenIso: string;
  isOnlineNow: boolean;
}

export interface AuditLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorEmail: string;
  actorName: string | null;
  ipAddress: string | null;
  metadataJson: string | null;
  createdAtIso: string;
}

function getActionCategory(action: string): "SESSION" | "SECURITY" | "CONTENT" | "ASSESSMENT" | "OTHER" {
  if (action === "USER_LOGIN" || action === "USER_ACTIVITY") {
    return "SESSION";
  }
  if (action.includes("ROLE") || action.includes("USER_") || action.includes("ONBOARDING")) {
    return "SECURITY";
  }
  if (
    action.includes("PAPER") ||
    action.includes("QUESTION") ||
    action.includes("SUBJECT") ||
    action.includes("TOPIC") ||
    action.includes("LEVEL")
  ) {
    return "CONTENT";
  }
  if (action.includes("EXAM") || action.includes("PRACTICE")) {
    return "ASSESSMENT";
  }
  return "OTHER";
}

function getActionVariant(
  action: string,
): "default" | "secondary" | "success" | "warning" | "outline" {
  if (action.includes("DELETED") || action.includes("REMOVED")) return "warning";
  if (action.includes("CREATED") || action.includes("ASSIGNED") || action.includes("SUBMITTED")) {
    return "success";
  }
  if (action.includes("UPDATED")) return "secondary";
  return "default";
}

export function AuditLogsViewer({
  logs,
  activeUsers = [],
}: {
  logs: AuditLogRow[];
  activeUsers?: ActiveUserRow[];
}) {
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<string>("ALL");
  const [entityFilter, setEntityFilter] = React.useState<string>("ALL");
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  const entityTypes = React.useMemo(
    () => Array.from(new Set(logs.map((l) => l.entityType))).sort(),
    [logs],
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (category !== "ALL" && getActionCategory(log.action) !== category) {
        return false;
      }
      if (entityFilter !== "ALL" && log.entityType !== entityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        log.action.toLowerCase().includes(q) ||
        log.entityType.toLowerCase().includes(q) ||
        (log.entityId ?? "").toLowerCase().includes(q) ||
        log.actorEmail.toLowerCase().includes(q) ||
        (log.actorName ?? "").toLowerCase().includes(q) ||
        (log.ipAddress ?? "").toLowerCase().includes(q) ||
        (log.metadataJson ?? "").toLowerCase().includes(q)
      );
    });
  }, [logs, search, category, entityFilter]);

  const uniqueActors = new Set(logs.map((l) => l.actorEmail)).size;
  const securityCount = logs.filter(
    (l) => getActionCategory(l.action) === "SECURITY",
  ).length;
  const contentCount = logs.filter(
    (l) => getActionCategory(l.action) === "CONTENT",
  ).length;

  function handleExportCsv() {
    if (filtered.length === 0) {
      toast.info("No audit log rows to export.");
      return;
    }

    const header = [
      "Timestamp",
      "Action",
      "EntityType",
      "EntityId",
      "ActorEmail",
      "IPAddress",
      "Metadata",
    ];

    const escapeCell = (val: string) => `"${val.replaceAll('"', '""')}"`;
    const rows = filtered.map((l) =>
      [
        l.createdAtIso,
        l.action,
        l.entityType,
        l.entityId ?? "",
        l.actorEmail,
        l.ipAddress ?? "",
        l.metadataJson ?? "",
      ]
        .map(escapeCell)
        .join(","),
    );

    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gce-success-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} audit log event(s) to CSV.`);
  }

  return (
    <div className="space-y-6">
      {/* Live Who Is Logged In & Working Panel */}
      <Card className="border-primary/30">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-success" />
              Who Is Logged In &amp; Working Right Now
            </CardTitle>
            <Badge variant="success">
              {activeUsers.filter((u) => u.isOnlineNow).length} online (last 5m)
            </Badge>
          </div>
          <CardDescription>
            Live presence and current task for users active in the last 15 minutes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activeUsers.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No active user heartbeats recorded in the last 15 minutes. Navigate
              between pages to see live presence update here.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {activeUsers.map((u) => (
                <div
                  key={u.userId}
                  className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-semibold text-foreground truncate">
                        <span
                          className={
                            u.isOnlineNow
                              ? "h-2.5 w-2.5 shrink-0 rounded-full bg-success animate-pulse"
                              : "h-2.5 w-2.5 shrink-0 rounded-full bg-warning"
                          }
                        />
                        <span className="truncate">{u.name}</span>
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {u.email}
                      </p>
                    </div>
                    <Badge variant={u.isOnlineNow ? "success" : "outline"}>
                      {u.isOnlineNow ? "Online" : "Idle"}
                    </Badge>
                  </div>

                  <div className="rounded-lg bg-card px-2.5 py-1.5 text-xs border border-border/70">
                    <span className="font-medium text-primary">Working on: </span>
                    <span className="text-foreground">{u.currentActivity}</span>
                    {u.pathname && (
                      <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                        ({u.pathname})
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground">
                    <span>{u.roles.join(", ")}</span>
                    <span className="font-mono">
                      {u.lastSeenIso.slice(11, 19)} UTC
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Audit Events</CardDescription>
            <CardTitle className="text-3xl">{logs.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Unique Actors</CardDescription>
            <CardTitle className="text-3xl">{uniqueActors}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Security &amp; RBAC</CardDescription>
            <CardTitle className="text-3xl text-primary">
              {securityCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Content Changes</CardDescription>
            <CardTitle className="text-3xl text-secondary">
              {contentCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters & Export */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor, action, entity ID, IP, or metadata..."
              className="pl-9"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
          >
            <option value="ALL">All Categories</option>
            <option value="SESSION">Logins &amp; Live Activity</option>
            <option value="SECURITY">Security &amp; RBAC</option>
            <option value="CONTENT">Content &amp; Syllabus</option>
            <option value="ASSESSMENT">Exams &amp; Practice</option>
            <option value="OTHER">Other / Broadcasts</option>
          </select>

          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
          >
            <option value="ALL">All Entities</option>
            {entityTypes.map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>
        </div>

        <Button variant="outline" onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          Export CSV ({filtered.length})
        </Button>
      </div>

      {/* Audit Log Rows */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Shield className="h-8 w-8 text-muted-foreground/60" />
            <p className="mt-3 text-sm font-medium text-foreground">
              No matching audit events
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try clearing your search or category filter.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((log) => {
            const expanded = expandedId === log.id;
            return (
              <Card key={log.id} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : log.id)}
                  className="flex w-full flex-col gap-2 px-5 py-3.5 text-left transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {expanded ? (
                      <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={getActionVariant(log.action)}>
                          {log.action}
                        </Badge>
                        <Badge variant="outline">{log.entityType}</Badge>
                        {log.ipAddress && (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            IP: {log.ipAddress}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground truncate">
                        Actor:{" "}
                        <strong className="text-foreground">
                          {log.actorName ? `${log.actorName} (${log.actorEmail})` : log.actorEmail}
                        </strong>
                        {log.entityId ? ` · Target ID: ${log.entityId}` : ""}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {log.createdAtIso.slice(0, 19).replace("T", " ")} UTC
                  </span>
                </button>

                {expanded && (
                  <div className="border-t border-border bg-muted/30 px-5 py-3 text-xs">
                    <p className="mb-1.5 font-semibold uppercase tracking-wider text-muted-foreground">
                      Event Metadata
                    </p>
                    <pre className="overflow-x-auto rounded-lg border border-border bg-card p-3 font-mono text-xs text-foreground">
                      {log.metadataJson ?? "{}"}
                    </pre>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

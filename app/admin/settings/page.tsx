import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { CheckCircle2, XCircle } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getServiceStatus } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import {
  PlatformSettingsForm,
  type PlatformSettingsValues,
} from "@/components/admin/platform-settings-form";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = { title: "System Settings" };

async function AdminSettingsContent() {
  const actor = await requireRole([RoleType.ADMIN]);
  const services = getServiceStatus();

  const rows = actor.dbUnavailable
    ? []
    : await prisma.platformSetting.findMany().catch(() => []);

  const map = new Map<string, unknown>(rows.map((r) => [r.key, r.value]));

  const initial: PlatformSettingsValues = {
    gceExamDate: String(map.get("gce_exam_date") ?? "2027-05-25"),
    freeDailyPracticeLimit: Number(map.get("free_daily_practice_limit") ?? 15),
    freeAiDailyLimit: Number(map.get("free_ai_daily_limit") ?? 5),
    premiumAiDailyLimit: Number(map.get("premium_ai_daily_limit") ?? 60),
    maintenanceMode: Boolean(map.get("maintenance_mode") ?? false),
    allowNewSignups:
      map.has("allow_new_signups") ? Boolean(map.get("allow_new_signups")) : true,
  };

  const serviceItems = [
    { name: "Neon PostgreSQL", enabled: services.database, note: "Core database & Prisma" },
    { name: "Clerk Authentication", enabled: services.clerk, note: "Sign-in, sign-up & webhooks" },
    { name: "Google Gemini AI", enabled: services.gemini, note: "AI Tutor & GCE Exam Generator" },
    { name: "Cloudinary Storage", enabled: services.cloudinary, note: "Past Paper PDFs & diagrams" },
    { name: "CamPay Mobile Money", enabled: services.campay, note: "MTN MoMo & Orange Money (XAF)" },
    { name: "Resend Email", enabled: services.resend, note: "Transactional email receipts" },
    { name: "Upstash Redis", enabled: services.redis, note: "Distributed rate limiting" },
    { name: "Sentry Monitoring", enabled: services.sentry, note: "Production error tracking" },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        badge="Administration"
        title="System Settings"
        description="Configure Cameroon GCE exam session dates, AI & practice quotas, and inspect connected services."
      />

      <PlatformSettingsForm initial={initial} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            External Integrations Health (No Secrets Exposed)
          </CardTitle>
          <CardDescription>
            Live status of environment-configured services.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {serviceItems.map((svc) => (
            <div
              key={svc.name}
              className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{svc.name}</p>
                <p className="text-xs text-muted-foreground">{svc.note}</p>
              </div>
              <Badge variant={svc.enabled ? "success" : "outline"}>
                {svc.enabled ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    Connected
                  </>
                ) : (
                  <>
                    <XCircle className="h-3 w-3" />
                    Not Set
                  </>
                )}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminSettingsContent />
    </Suspense>
  );
}

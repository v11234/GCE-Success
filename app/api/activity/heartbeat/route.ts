import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit/logger";

const heartbeatSchema = z.object({
  pathname: z.string().trim().min(1).max(300),
});

function describeActivity(pathname: string): string {
  if (pathname.startsWith("/practice/results")) return "Reviewing Practice Results";
  if (pathname.startsWith("/practice/")) return "Taking Timed Practice Exam";
  if (pathname === "/practice") return "Configuring Practice Exam";
  if (pathname.startsWith("/exams/attempt")) return "Sitting Timed Mock Exam";
  if (pathname.startsWith("/examinations")) return "Browsing Mock Exams";
  if (pathname.startsWith("/results")) return "Viewing Exam Results";
  if (pathname.startsWith("/ai-tutor")) return "Studying with AI Tutor";
  if (pathname.startsWith("/past-questions")) return "Viewing Past Papers";
  if (pathname.startsWith("/analytics")) return "Reviewing Analytics";
  if (pathname.startsWith("/subjects")) return "Browsing Subjects & Topics";
  if (pathname.startsWith("/resources")) return "Reading Study Resources";
  if (pathname.startsWith("/onboarding")) return "Completing Onboarding";
  if (pathname.startsWith("/subscription")) return "Viewing Subscription Plans";
  if (pathname.startsWith("/admin/past-papers")) return "Admin — Managing Past Papers";
  if (pathname.startsWith("/admin/questions")) return "Admin — Managing Question Bank";
  if (pathname.startsWith("/admin/mock-exams")) return "Admin — Managing Mock Exams";
  if (pathname.startsWith("/admin/users")) return "Admin — Managing Users & Roles";
  if (pathname.startsWith("/admin/audit-logs")) return "Admin — Inspecting Audit Logs";
  if (pathname.startsWith("/admin")) return "Working in Admin Portal";
  if (pathname.startsWith("/teacher")) return "Working in Teacher Portal";
  if (pathname === "/dashboard") return "Viewing Student Dashboard";
  return `Viewing ${pathname}`;
}

export async function POST(req: NextRequest) {
  const user = await ensureDbUser();
  if (!user || user.dbUnavailable) {
    return NextResponse.json({ ok: false }, { status: 200 });
  }

  const body = await req.json().catch(() => null);
  const parsed = heartbeatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const pathname = parsed.data.pathname;
  const activity = describeActivity(pathname);
  const now = Date.now();

  // Check recent login (within last 30 minutes)
  const thirtyMinsAgo = new Date(now - 30 * 60 * 1000);
  const recentLogin = await prisma.auditLog.findFirst({
    where: {
      actorId: user.id,
      action: "USER_LOGIN",
      createdAt: { gte: thirtyMinsAgo },
    },
    select: { id: true },
  });

  if (!recentLogin) {
    await recordAuditLog({
      actorId: user.id,
      action: "USER_LOGIN",
      entityType: "Session",
      entityId: user.id,
      metadata: {
        pathname,
        activity,
        roles: user.roles,
      },
    });
    return NextResponse.json({ ok: true, recorded: "USER_LOGIN" });
  }

  // Throttle USER_ACTIVITY writes: record if page changed OR > 2 minutes elapsed
  const latestActivity = await prisma.auditLog.findFirst({
    where: {
      actorId: user.id,
      action: "USER_ACTIVITY",
    },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true, metadata: true },
  });

  const lastMeta = (latestActivity?.metadata ?? {}) as { pathname?: string };
  const elapsedMs = latestActivity
    ? now - latestActivity.createdAt.getTime()
    : Infinity;

  if (lastMeta.pathname !== pathname || elapsedMs > 2 * 60 * 1000) {
    await recordAuditLog({
      actorId: user.id,
      action: "USER_ACTIVITY",
      entityType: "Session",
      entityId: user.id,
      metadata: {
        pathname,
        activity,
      },
    });
  }

  return NextResponse.json({ ok: true, recorded: "USER_ACTIVITY" });
}

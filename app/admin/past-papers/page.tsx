import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { requireRole } from "@/lib/auth/session";
import { getServiceStatus } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import {
  PastPapersManager,
  type PastPaperLevelOption,
  type PastPaperRow,
} from "@/components/admin/past-papers-manager";

export const metadata: Metadata = { title: "Manage Past Papers" };

async function AdminPastPapersContent() {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  const services = getServiceStatus();

  const [dbLevels, dbPapers] = actor.dbUnavailable
    ? [[], []]
    : await Promise.all([
        prisma.examLevel
          .findMany({
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
            include: {
              subjects: {
                where: { isActive: true },
                orderBy: { sortOrder: "asc" },
                select: { id: true, code: true, name: true },
              },
            },
          })
          .catch(() => []),
        prisma.pastPaper
          .findMany({
            orderBy: [{ year: "desc" }, { createdAt: "desc" }],
            include: { examLevel: true, subject: true },
            take: 100,
          })
          .catch(() => []),
      ]);

  const levels: PastPaperLevelOption[] = dbLevels.map((l) => ({
    id: l.id,
    shortName: l.shortName,
    name: l.name,
    subjects: l.subjects,
  }));

  const papers: PastPaperRow[] = dbPapers.map((p) => ({
    id: p.id,
    examLevelId: p.examLevelId,
    examLevelShortName: p.examLevel.shortName,
    subjectId: p.subjectId,
    subjectName: p.subject.name,
    title: p.title,
    year: p.year,
    paperNumber: p.paperNumber,
    durationMinutes: p.durationMinutes,
    totalMarks: p.totalMarks !== null ? Number(p.totalMarks) : null,
    description: p.description,
    source: p.source,
    paperFileKey: p.paperFileKey,
    markingSchemeKey: p.markingSchemeKey,
    allowDownload: p.allowDownload,
    isSample: p.isSample,
    status: p.status,
  }));

  return (
    <div>
      <PageHeader
        badge="Content Management"
        title="Past Examination Papers"
        description="Add, edit, upload PDFs via Cloudinary, publish, or delete O Level and A Level past papers."
      />
      <PastPapersManager
        levels={levels}
        papers={papers}
        cloudinaryEnabled={services.cloudinary}
      />
    </div>
  );
}

export default function AdminPastPapersPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminPastPapersContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import {
  ResourcesManager,
  type ResourceRow,
  type ResourceSubjectOption,
} from "@/components/resources/resources-manager";

export const metadata: Metadata = { title: "Teacher Resources" };

async function TeacherResourcesContent() {
  const user = await requireRole([RoleType.TEACHER, RoleType.ADMIN]);

  const [dbResources, dbSubjects] = user.dbUnavailable
    ? [[], []]
    : await Promise.all([
        prisma.learningResource
          .findMany({
            where: user.roles.includes("ADMIN") ? {} : { authorId: user.id },
            orderBy: { createdAt: "desc" },
            include: {
              subject: { include: { examLevel: true } },
              topic: true,
            },
            take: 100,
          })
          .catch(() => []),
        prisma.subject
          .findMany({
            where: { isActive: true },
            orderBy: [{ examLevel: { sortOrder: "asc" } }, { name: "asc" }],
            include: {
              examLevel: true,
              topics: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true } },
            },
          })
          .catch(() => []),
      ]);

  const resources: ResourceRow[] = dbResources.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    type: r.type,
    subjectName: r.subject.name,
    levelShort: r.subject.examLevel.shortName,
    topicName: r.topic?.name ?? null,
    isPremium: r.isPremium,
    isSample: r.isSample,
    status: r.status,
    hasContent: Boolean(r.contentMd),
    hasFile: Boolean(r.fileKey),
    hasExternalUrl: Boolean(r.externalUrl),
  }));

  const subjects: ResourceSubjectOption[] = dbSubjects.map((s) => ({
    id: s.id,
    name: s.name,
    levelShort: s.examLevel.shortName,
    topics: s.topics,
  }));

  return (
    <div>
      <PageHeader
        badge="Teacher Portal"
        title="Learning Resources"
        description="Create and manage revision notes, formula sheets, and PDF attachments for GCE students."
      />
      <ResourcesManager resources={resources} subjects={subjects} canManage />
    </div>
  );
}

export default function TeacherResourcesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <TeacherResourcesContent />
    </Suspense>
  );
}

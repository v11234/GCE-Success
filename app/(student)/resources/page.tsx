import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import {
  ResourcesManager,
  type ResourceRow,
  type ResourceSubjectOption,
} from "@/components/resources/resources-manager";

export const metadata: Metadata = {
  title: "Learning Resources",
};

async function ResourcesContent() {
  const user = await requireAuth();
  const canManage =
    user.roles.includes("ADMIN") ||
    user.roles.includes("CONTENT_MANAGER") ||
    user.roles.includes("TEACHER");

  const [dbResources, dbSubjects] = user.dbUnavailable
    ? [[], []]
    : await Promise.all([
        prisma.learningResource
          .findMany({
            where: canManage ? {} : { status: "PUBLISHED" },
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
        badge="Study Library"
        title="Learning Resources"
        description="Searchable revision notes, formula sheets, topic summaries, and PDF guides across O Level and A Level."
      />
      <ResourcesManager
        resources={resources}
        subjects={subjects}
        canManage={canManage}
      />
    </div>
  );
}

export default function ResourcesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <ResourcesContent />
    </Suspense>
  );
}

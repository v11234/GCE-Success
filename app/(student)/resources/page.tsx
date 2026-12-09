import { Suspense } from "react";
import type { Metadata } from "next";
import { FolderKanban } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Learning Resources",
};

async function ResourcesContent() {
  const user = await requireAuth();

  const resources = user.dbUnavailable
    ? []
    : await prisma.learningResource
        .findMany({
          where: { status: "PUBLISHED" },
          orderBy: { createdAt: "desc" },
          include: { subject: true, topic: true },
          take: 50,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Study Library"
        title="Learning Resources"
        description="Revision notes, formula sheets, and topic summaries organized by subject."
      />

      {resources.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="No learning resources published yet"
          description="Teachers and Content Managers can publish syllabus revision notes and formula sheets here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((res) => (
            <Card key={res.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">{res.type}</Badge>
                  {res.isPremium && <Badge>Premium</Badge>}
                </div>
                <CardTitle className="pt-2">{res.title}</CardTitle>
                <CardDescription>
                  {res.subject.name}
                  {res.topic ? ` · ${res.topic.name}` : ""}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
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

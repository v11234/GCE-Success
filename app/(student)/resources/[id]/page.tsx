import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, ExternalLink } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { MarkdownMath } from "@/components/shared/markdown-math";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Resource Reader",
};

async function ResourceDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();

  if (user.dbUnavailable) {
    return (
      <EmptyState
        icon={<BookOpen className="h-6 w-6" />}
        title="Database unavailable"
        description="Connect PostgreSQL to open learning resources."
      />
    );
  }

  const resource = await prisma.learningResource.findUnique({
    where: { id },
    include: {
      subject: { include: { examLevel: true } },
      topic: true,
    },
  });

  const canManage =
    user.roles.includes("ADMIN") ||
    user.roles.includes("CONTENT_MANAGER") ||
    user.roles.includes("TEACHER");

  if (!resource || (resource.status !== "PUBLISHED" && !canManage)) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/resources">
          <ArrowLeft className="h-4 w-4" />
          Back to Resources
        </Link>
      </Button>

      <PageHeader
        badge={`${resource.subject.examLevel.shortName} · ${resource.subject.name}${resource.topic ? ` · ${resource.topic.name}` : ""}`}
        title={resource.title}
        description={resource.description ?? undefined}
        action={
          resource.externalUrl ? (
            <Button asChild>
              <a
                href={resource.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-4 w-4" />
                Open External Link
              </a>
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary">{resource.type.replaceAll("_", " ")}</Badge>
        {resource.isPremium && <Badge>Premium</Badge>}
        {resource.isSample && <Badge variant="warning">Sample Resource</Badge>}
      </div>

      {resource.contentMd && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Study Notes &amp; Formulas</CardTitle>
          </CardHeader>
          <CardContent>
            <MarkdownMath content={resource.contentMd} />
          </CardContent>
        </Card>
      )}

      {resource.fileKey && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Attached PDF Document</CardTitle>
            <Button variant="outline" size="sm" asChild>
              <a
                href={resource.fileKey}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open PDF
              </a>
            </Button>
          </CardHeader>
          <CardContent>
            <iframe
              src={resource.fileKey}
              title={resource.title}
              className="h-[68vh] w-full rounded-xl border border-border bg-muted"
            />
          </CardContent>
        </Card>
      )}

      {!resource.contentMd && !resource.fileKey && !resource.externalUrl && (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Summary resource"
          description={
            resource.description ??
            "This resource currently has a title and description. Teachers or Admins can add full Markdown notes or a PDF attachment."
          }
        />
      )}
    </div>
  );
}

export default function ResourceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <ResourceDetailContent params={params} />
    </Suspense>
  );
}

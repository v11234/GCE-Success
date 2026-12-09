import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, FileText } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Past Paper Viewer",
};

async function PastPaperDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();

  if (user.dbUnavailable) {
    return (
      <EmptyState
        icon={<FileText className="h-6 w-6" />}
        title="Database unavailable"
        description="Connect PostgreSQL to open past examination papers."
      />
    );
  }

  const paper = await prisma.pastPaper.findUnique({
    where: { id },
    include: { examLevel: true, subject: true },
  });

  const canManage =
    user.roles.includes("ADMIN") || user.roles.includes("CONTENT_MANAGER");

  if (!paper || (paper.status !== "PUBLISHED" && !canManage)) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/past-questions">
            <ArrowLeft className="h-4 w-4" />
            Back to Past Papers
          </Link>
        </Button>

        {canManage && (
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/past-papers">Edit in Admin</Link>
          </Button>
        )}
      </div>

      <PageHeader
        badge={`${paper.examLevel.shortName} · ${paper.subject.name} · ${paper.year}`}
        title={paper.title}
        description={
          paper.description ??
          `${paper.paperNumber}${paper.durationMinutes ? ` · ${paper.durationMinutes} minutes` : ""}${paper.totalMarks ? ` · ${Number(paper.totalMarks)} marks` : ""}`
        }
        action={
          paper.paperFileKey && paper.allowDownload ? (
            <Button asChild>
              <a
                href={`/api/past-papers/${paper.id}/file?kind=paper&download=1`}
                download
              >
                <Download className="h-4 w-4" />
                Download PDF
              </a>
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary">{paper.paperNumber}</Badge>
        {paper.durationMinutes && (
          <Badge variant="outline">{paper.durationMinutes} min</Badge>
        )}
        {paper.totalMarks && (
          <Badge variant="outline">{Number(paper.totalMarks)} marks</Badge>
        )}
        {paper.isSample && <Badge variant="warning">Sample Paper</Badge>}
        {paper.source && <Badge variant="outline">Source: {paper.source}</Badge>}
      </div>

      {/* Integrated Question Paper PDF Viewer */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Question Paper Document</CardTitle>
            <CardDescription>
              Integrated browser PDF viewer
            </CardDescription>
          </div>
          {paper.paperFileKey && (
            <Button variant="outline" size="sm" asChild>
              <a
                href={`/api/past-papers/${paper.id}/file?kind=paper`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in New Tab
              </a>
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {paper.paperFileKey ? (
            <iframe
              src={`/api/past-papers/${paper.id}/file?kind=paper`}
              title={paper.title}
              className="h-[70vh] w-full rounded-xl border border-border bg-muted"
            />
          ) : (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No PDF attached to this paper yet"
              description="An Admin or Content Manager can upload the PDF file or link it from /admin/past-papers."
            />
          )}
        </CardContent>
      </Card>

      {/* Marking Scheme Card */}
      {paper.markingSchemeKey && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Marking Scheme</CardTitle>
              <CardDescription>
                Reference marking guidelines for {paper.title}
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <a
                href={`/api/past-papers/${paper.id}/file?kind=scheme`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Marking Scheme
              </a>
            </Button>
          </CardHeader>
          <CardContent>
            <iframe
              src={`/api/past-papers/${paper.id}/file?kind=scheme`}
              title={`${paper.title} Marking Scheme`}
              className="h-[55vh] w-full rounded-xl border border-border bg-muted"
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function PastPaperDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <PastPaperDetailContent params={params} />
    </Suspense>
  );
}

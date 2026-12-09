import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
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
  title: "Past Examination Papers",
};

async function PastQuestionsContent() {
  const user = await requireAuth();

  const papers = user.dbUnavailable
    ? []
    : await prisma.pastPaper
        .findMany({
          where: { status: "PUBLISHED" },
          orderBy: [{ year: "desc" }, { createdAt: "desc" }],
          include: { examLevel: true, subject: true },
          take: 60,
        })
        .catch(() => []);

  const canManage =
    user.roles.includes("ADMIN") || user.roles.includes("CONTENT_MANAGER");

  return (
    <div>
      <PageHeader
        badge="Examination Archive"
        title="Past Examination Papers"
        description="Browse published GCE Ordinary Level and Advanced Level past papers and marking schemes."
        action={
          canManage ? (
            <Button asChild>
              <Link href="/admin/past-papers">Manage Past Papers</Link>
            </Button>
          ) : undefined
        }
      />

      {papers.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No past papers published yet"
          description="Content Managers and Admins can upload verified O Level and A Level past papers and marking schemes via Cloudinary in the Admin portal."
          action={
            canManage ? (
              <Button asChild>
                <Link href="/admin/past-papers">Add Past Paper</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {papers.map((paper) => (
            <Card key={paper.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">
                    {paper.examLevel.shortName} · {paper.year}
                  </Badge>
                  <Badge variant="secondary">{paper.paperNumber}</Badge>
                </div>
                <CardTitle className="pt-2 text-base">{paper.title}</CardTitle>
                <CardDescription>
                  {paper.subject.name}
                  {paper.durationMinutes ? ` · ${paper.durationMinutes} min` : ""}
                  {paper.totalMarks ? ` · ${Number(paper.totalMarks)} marks` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" size="sm" asChild className="w-full">
                  <Link href={`/past-questions/${paper.id}`}>
                    Open Paper Viewer
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PastQuestionsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <PastQuestionsContent />
    </Suspense>
  );
}

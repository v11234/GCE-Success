import { Suspense } from "react";
import type { Metadata } from "next";
import { FileText } from "lucide-react";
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
          take: 50,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Examination Archive"
        title="Past Examination Papers"
        description="Browse published GCE Ordinary Level and Advanced Level past papers and marking schemes."
      />

      {papers.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No past papers published yet"
          description="Content Managers and Admins can upload verified O Level and A Level past papers and marking schemes via Cloudflare R2 in the Admin portal."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {papers.map((paper) => (
            <Card key={paper.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">
                    {paper.examLevel.shortName} · {paper.year}
                  </Badge>
                  <Badge variant="secondary">{paper.paperNumber}</Badge>
                </div>
                <CardTitle className="pt-2">{paper.title}</CardTitle>
                <CardDescription>
                  {paper.subject.name}
                  {paper.durationMinutes ? ` · ${paper.durationMinutes} min` : ""}
                </CardDescription>
              </CardHeader>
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

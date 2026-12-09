import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { FileText } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Manage Past Papers" };

async function AdminPastPapersContent() {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  const papers = actor.dbUnavailable
    ? []
    : await prisma.pastPaper
        .findMany({
          orderBy: [{ year: "desc" }, { createdAt: "desc" }],
          include: { examLevel: true, subject: true },
          take: 50,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Content Management"
        title="Past Examination Papers"
        description="Upload and publish verified O Level and A Level PDFs and marking schemes (Cloudinary)."
      />
      {papers.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No past papers uploaded yet"
          description="Cloudinary PDF upload and marking scheme management will be activated in Phase 4."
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
                  <Badge variant={paper.status === "PUBLISHED" ? "success" : "warning"}>
                    {paper.status}
                  </Badge>
                </div>
                <CardTitle className="pt-2 text-base">{paper.title}</CardTitle>
                <CardDescription>
                  {paper.subject.name} · {paper.paperNumber}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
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

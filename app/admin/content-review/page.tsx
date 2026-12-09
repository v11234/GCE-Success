import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { CheckSquare } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Content Review" };

async function ContentReviewContent() {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  const reviews = actor.dbUnavailable
    ? []
    : await prisma.contentReview
        .findMany({
          where: { decision: "PENDING" },
          orderBy: { createdAt: "asc" },
          include: { question: { include: { subject: true } } },
          take: 30,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Editorial Queue"
        title="Content Review"
        description="Review teacher-submitted questions and marking guidelines before publication."
      />
      {reviews.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-6 w-6" />}
          title="Review queue is empty"
          description="Pending teacher question submissions will appear here for approval."
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <Card key={rev.id}>
              <CardHeader className="py-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">{rev.question.subject.name}</Badge>
                  <Badge variant="warning">{rev.decision}</Badge>
                </div>
                <CardTitle className="pt-2 text-sm">{rev.question.statementMd}</CardTitle>
                <CardDescription>Submitted for editorial review</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminContentReviewPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <ContentReviewContent />
    </Suspense>
  );
}

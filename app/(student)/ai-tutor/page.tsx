import { Suspense } from "react";
import type { Metadata } from "next";
import { Bot } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { getServiceStatus } from "@/lib/env";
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
  title: "AI Personal Tutor",
};

async function AiTutorContent() {
  const user = await requireAuth();
  const services = getServiceStatus();

  const conversations = user.dbUnavailable
    ? []
    : await prisma.aIConversation
        .findMany({
          where: { userId: user.id },
          orderBy: { updatedAt: "desc" },
          include: { subject: true, _count: { select: { messages: true } } },
          take: 20,
        })
        .catch(() => []);

  return (
    <div className="space-y-6">
      <PageHeader
        badge={services.gemini ? "Gemini Connected" : "Gemini API Key Pending"}
        title="AI Personal Tutor"
        description="Get step-by-step, syllabus-aware explanations tailored to your GCE Ordinary Level or Advanced Level subjects."
      />

      {!services.gemini && (
        <Card className="border-warning/40 bg-warning/10">
          <CardHeader>
            <CardTitle className="text-base">
              Gemini AI Provider Not Configured
            </CardTitle>
            <CardDescription>
              Add <code className="rounded bg-muted px-1 py-0.5 text-xs">GEMINI_API_KEY</code>{" "}
              to <code className="rounded bg-muted px-1 py-0.5 text-xs">.env</code>{" "}
              to activate live AI tutoring in Phase 8.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {conversations.length === 0 ? (
        <EmptyState
          icon={<Bot className="h-6 w-6" />}
          title="No AI tutor conversations yet"
          description="Your subject-aware tutoring conversations and step-by-step explanations will be saved here."
        />
      ) : (
        <div className="grid gap-3">
          {conversations.map((conv) => (
            <Card key={conv.id}>
              <CardHeader className="flex flex-row items-center justify-between py-4">
                <div>
                  <CardTitle className="text-base">{conv.title}</CardTitle>
                  <CardDescription>
                    {conv.subject?.name ?? "General GCE Study"} ·{" "}
                    {conv._count.messages} message(s)
                  </CardDescription>
                </div>
                <Badge variant="outline">Saved</Badge>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AiTutorPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AiTutorContent />
    </Suspense>
  );
}

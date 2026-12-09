import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { getServiceStatus } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { TutorChat, type ConversationItem } from "@/components/ai-tutor/tutor-chat";

export const metadata: Metadata = {
  title: "AI Personal Tutor",
};

async function AiTutorContent() {
  const user = await requireAuth();
  const services = getServiceStatus();

  const [dbConversations, dbSubjects] = user.dbUnavailable
    ? [[], []]
    : await Promise.all([
        prisma.aIConversation
          .findMany({
            where: { userId: user.id },
            orderBy: { updatedAt: "desc" },
            include: {
              subject: true,
              messages: { orderBy: { createdAt: "asc" }, take: 30 },
            },
            take: 15,
          })
          .catch(() => []),
        prisma.subject
          .findMany({
            where: { isActive: true },
            orderBy: { name: "asc" },
            include: { examLevel: true },
          })
          .catch(() => []),
      ]);

  const conversations: ConversationItem[] = dbConversations.map((c) => ({
    id: c.id,
    title: c.title,
    subjectId: c.subjectId,
    subjectName: c.subject?.name ?? null,
    messages: c.messages.map((m) => ({
      id: m.id,
      role: m.role,
      contentMd: m.contentMd,
    })),
  }));

  return (
    <div className="space-y-4">
      <PageHeader
        badge={services.gemini ? "Gemini Connected" : "Gemini API Key Needed"}
        title="AI Personal Tutor"
        description="Get step-by-step, syllabus-aware explanations tailored to your GCE Ordinary Level or Advanced Level subjects."
      />
      <TutorChat
        initialConversations={conversations}
        subjects={dbSubjects.map((s) => ({
          id: s.id,
          name: s.name,
          levelShort: s.examLevel.shortName,
        }))}
        geminiConfigured={services.gemini}
      />
    </div>
  );
}

export default function AiTutorPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
      <AiTutorContent />
    </Suspense>
  );
}

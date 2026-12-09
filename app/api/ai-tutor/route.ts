import { NextRequest, NextResponse } from "next/server";
import { AIMessageRole } from "@prisma/client";
import { z } from "zod";
import { ensureDbUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { generateGeminiTutorReply } from "@/services/ai/gemini";

const chatBodySchema = z.object({
  conversationId: z.string().optional(),
  subjectId: z.string().optional(),
  message: z.string().trim().min(1, "Enter a message").max(2000),
});

export async function POST(req: NextRequest) {
  const user = await ensureDbUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (user.dbUnavailable) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const json = await req.json().catch(() => null);
  const parsed = chatBodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid message" },
      { status: 400 },
    );
  }

  const { conversationId, subjectId, message } = parsed.data;

  // Check daily AI quota (Admin/Premium: 60/day; Free: 5/day)
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const [usage, activeSub, profile] = await Promise.all([
    prisma.aIUsage.findUnique({
      where: { userId_usageDate: { userId: user.id, usageDate: today } },
    }),
    prisma.subscription.findFirst({
      where: { userId: user.id, status: "ACTIVE" },
      include: { plan: true },
    }),
    prisma.studentProfile.findUnique({
      where: { userId: user.id },
      include: { examLevel: true },
    }),
  ]);

  const isPremiumOrAdmin =
    user.roles.includes("ADMIN") ||
    (activeSub && activeSub.plan.code !== "FREE");
  const dailyLimit = isPremiumOrAdmin ? 60 : 5;

  if ((usage?.messageCount ?? 0) >= dailyLimit) {
    return NextResponse.json(
      {
        error: `Daily AI Tutor limit (${dailyLimit} messages/day) reached. Upgrade to Premium or try again tomorrow.`,
      },
      { status: 429 },
    );
  }

  let conversation = conversationId
    ? await prisma.aIConversation.findFirst({
        where: { id: conversationId, userId: user.id },
        include: {
          subject: true,
          messages: { orderBy: { createdAt: "asc" }, take: 20 },
        },
      })
    : null;

  if (!conversation) {
    conversation = await prisma.aIConversation.create({
      data: {
        userId: user.id,
        subjectId: subjectId || null,
        title: message.slice(0, 60),
      },
      include: {
        subject: true,
        messages: true,
      },
    });
  }

  const history = [
    ...conversation.messages.map((m) => ({
      role: (m.role === AIMessageRole.ASSISTANT ? "assistant" : "user") as
        | "user"
        | "assistant",
      content: m.contentMd,
    })),
    { role: "user" as const, content: message },
  ];

  const aiResult = await generateGeminiTutorReply({
    examLevel: profile?.examLevel?.name ?? "GCE O/A Level",
    subjectName: conversation.subject?.name ?? "General GCE Studies",
    history,
  });

  if (!aiResult.ok) {
    return NextResponse.json({ error: aiResult.error }, { status: 502 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.aIMessage.createMany({
      data: [
        {
          conversationId: conversation.id,
          role: AIMessageRole.USER,
          contentMd: message,
        },
        {
          conversationId: conversation.id,
          role: AIMessageRole.ASSISTANT,
          contentMd: aiResult.reply,
          provider: "gemini",
          model: aiResult.model,
          inputTokens: aiResult.inputTokens,
          outputTokens: aiResult.outputTokens,
        },
      ],
    });

    await tx.aIConversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });

    await tx.aIUsage.upsert({
      where: { userId_usageDate: { userId: user.id, usageDate: today } },
      update: {
        messageCount: { increment: 1 },
        inputTokens: { increment: aiResult.inputTokens },
        outputTokens: { increment: aiResult.outputTokens },
      },
      create: {
        userId: user.id,
        usageDate: today,
        messageCount: 1,
        inputTokens: aiResult.inputTokens,
        outputTokens: aiResult.outputTokens,
      },
    });
  });

  return NextResponse.json({
    conversationId: conversation.id,
    title: conversation.title,
    reply: aiResult.reply,
  });
}

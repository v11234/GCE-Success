"use server";

import { revalidatePath } from "next/cache";
import { ContentStatus, ResourceType, RoleType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";
import { uploadPdfToCloudinary } from "@/services/storage/cloudinary";

export type ResourceActionResult = {
  ok: boolean;
  error?: string;
  message?: string;
};

const resourceSchema = z.object({
  subjectId: z.string().min(1, "Select a subject"),
  topicId: z.string().optional(),
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().trim().max(1000).optional(),
  type: z.nativeEnum(ResourceType).default(ResourceType.NOTES),
  contentMd: z.string().trim().max(25000).optional(),
  externalUrl: z.string().trim().optional(),
  isPremium: z.boolean().default(false),
  isSample: z.boolean().default(false),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
});

export async function createResourceAction(
  formData: FormData,
): Promise<ResourceActionResult> {
  const actor = await requireRole([
    RoleType.ADMIN,
    RoleType.CONTENT_MANAGER,
    RoleType.TEACHER,
  ]);
  if (actor.dbUnavailable) return { ok: false, error: "Database unavailable." };

  const canPublish =
    actor.roles.includes(RoleType.ADMIN) ||
    actor.roles.includes(RoleType.CONTENT_MANAGER);

  const parsed = resourceSchema.safeParse({
    subjectId: formData.get("subjectId"),
    topicId: formData.get("topicId") || undefined,
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    type: formData.get("type") || ResourceType.NOTES,
    contentMd: formData.get("contentMd") || undefined,
    externalUrl: formData.get("externalUrl") || undefined,
    isPremium: formData.get("isPremium") === "on",
    isSample: formData.get("isSample") === "on",
    status: canPublish
      ? formData.get("status") || ContentStatus.PUBLISHED
      : ContentStatus.IN_REVIEW,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid resource details.",
    };
  }

  let fileKey: string | null = null;
  const pdfFile = formData.get("pdfFile");
  if (pdfFile instanceof File && pdfFile.size > 0) {
    const uploaded = await uploadPdfToCloudinary(
      pdfFile,
      "gce-success/past-papers",
    );
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error };
    }
    fileKey = uploaded.url;
  }

  const created = await prisma.learningResource.create({
    data: {
      subjectId: parsed.data.subjectId,
      topicId: parsed.data.topicId || null,
      authorId: actor.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      type: parsed.data.type,
      contentMd: parsed.data.contentMd ?? null,
      fileKey,
      externalUrl: parsed.data.externalUrl || null,
      isPremium: parsed.data.isPremium,
      isSample: parsed.data.isSample,
      status: parsed.data.status,
    },
  });

  await recordAuditLog({
    actorId: actor.id,
    action: "RESOURCE_CREATED",
    entityType: "LearningResource",
    entityId: created.id,
    metadata: { title: created.title, type: created.type },
  });

  revalidatePath("/resources");
  revalidatePath("/teacher/resources");
  return { ok: true, message: "Learning resource saved successfully." };
}

export async function deleteResourceAction(
  id: string,
): Promise<ResourceActionResult> {
  const actor = await requireRole([
    RoleType.ADMIN,
    RoleType.CONTENT_MANAGER,
    RoleType.TEACHER,
  ]);
  if (actor.dbUnavailable) return { ok: false, error: "Database unavailable." };

  const existing = await prisma.learningResource.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "Resource not found." };

  const isAdminOrCm =
    actor.roles.includes(RoleType.ADMIN) ||
    actor.roles.includes(RoleType.CONTENT_MANAGER);
  if (!isAdminOrCm && existing.authorId !== actor.id) {
    return { ok: false, error: "You can only delete your own resources." };
  }

  await prisma.learningResource.delete({ where: { id } });

  await recordAuditLog({
    actorId: actor.id,
    action: "RESOURCE_DELETED",
    entityType: "LearningResource",
    entityId: id,
    metadata: { title: existing.title },
  });

  revalidatePath("/resources");
  revalidatePath("/teacher/resources");
  return { ok: true, message: "Learning resource deleted." };
}

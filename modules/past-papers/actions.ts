"use server";

import { revalidatePath } from "next/cache";
import { ContentStatus, RoleType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import { uploadPdfToCloudinary } from "@/services/storage/cloudinary";

export type PastPaperActionResult = {
  ok: boolean;
  error?: string;
  message?: string;
};

const pastPaperSchema = z.object({
  examLevelId: z.string().min(1, "Select an examination level"),
  subjectId: z.string().min(1, "Select a subject"),
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  year: z.coerce.number().int().min(1980, "Enter a valid year").max(2035),
  paperNumber: z.string().trim().min(1, "Enter paper number (e.g. Paper 1)").max(40),
  durationMinutes: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().int().min(10).max(360).optional(),
  ),
  totalMarks: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().min(1).max(500).optional(),
  ),
  description: z.string().trim().max(1000).optional(),
  source: z.string().trim().max(200).optional(),
  paperUrl: z.string().trim().optional(),
  markingSchemeUrl: z.string().trim().optional(),
  allowDownload: z.boolean().default(false),
  isSample: z.boolean().default(false),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
});

function parseFormFields(formData: FormData) {
  return pastPaperSchema.safeParse({
    examLevelId: formData.get("examLevelId"),
    subjectId: formData.get("subjectId"),
    title: formData.get("title"),
    year: formData.get("year"),
    paperNumber: formData.get("paperNumber"),
    durationMinutes: formData.get("durationMinutes"),
    totalMarks: formData.get("totalMarks"),
    description: formData.get("description") || undefined,
    source: formData.get("source") || undefined,
    paperUrl: formData.get("paperUrl") || undefined,
    markingSchemeUrl: formData.get("markingSchemeUrl") || undefined,
    allowDownload: formData.get("allowDownload") === "on" || formData.get("allowDownload") === "true",
    isSample: formData.get("isSample") === "on" || formData.get("isSample") === "true",
    status: formData.get("status") || ContentStatus.PUBLISHED,
  });
}

async function resolveFileUrl(
  fileEntry: FormDataEntryValue | null,
  fallbackUrl: string | undefined,
  folder: "gce-success/past-papers" | "gce-success/marking-schemes",
): Promise<{ ok: true; url: string | null } | { ok: false; error: string }> {
  if (fileEntry instanceof File && fileEntry.size > 0) {
    const uploaded = await uploadPdfToCloudinary(fileEntry, folder);
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error };
    }
    return { ok: true, url: uploaded.url };
  }

  if (fallbackUrl && fallbackUrl.length > 0) {
    try {
      const parsedUrl = new URL(fallbackUrl);
      if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
        return { ok: false, error: "PDF URL must start with http:// or https://" };
      }
      return { ok: true, url: fallbackUrl };
    } catch {
      return { ok: false, error: "Invalid PDF URL provided." };
    }
  }

  return { ok: true, url: null };
}

export async function createPastPaperAction(
  formData: FormData,
): Promise<PastPaperActionResult> {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  if (actor.dbUnavailable) {
    return { ok: false, error: "Database is not connected." };
  }

  const parsed = parseFormFields(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid past paper fields.",
    };
  }

  const paperRes = await resolveFileUrl(
    formData.get("paperFile"),
    parsed.data.paperUrl,
    "gce-success/past-papers",
  );
  if (!paperRes.ok) {
    return { ok: false, error: paperRes.error };
  }

  const schemeRes = await resolveFileUrl(
    formData.get("markingSchemeFile"),
    parsed.data.markingSchemeUrl,
    "gce-success/marking-schemes",
  );
  if (!schemeRes.ok) {
    return { ok: false, error: schemeRes.error };
  }

  const created = await prisma.pastPaper.create({
    data: {
      examLevelId: parsed.data.examLevelId,
      subjectId: parsed.data.subjectId,
      uploadedById: actor.id,
      title: parsed.data.title,
      year: parsed.data.year,
      paperNumber: parsed.data.paperNumber,
      durationMinutes: parsed.data.durationMinutes ?? null,
      totalMarks: parsed.data.totalMarks ?? null,
      description: parsed.data.description ?? null,
      source: parsed.data.source ?? null,
      paperFileKey: paperRes.url,
      markingSchemeKey: schemeRes.url,
      allowDownload: parsed.data.allowDownload,
      isSample: parsed.data.isSample,
      status: parsed.data.status,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: "PAST_PAPER_CREATED",
      entityType: "PastPaper",
      entityId: created.id,
      metadata: { title: created.title, year: created.year },
    },
  });

  revalidatePath("/admin/past-papers");
  revalidatePath("/past-questions");
  revalidatePath("/admin");

  return { ok: true, message: "Past examination paper added successfully." };
}

export async function updatePastPaperAction(
  formData: FormData,
): Promise<PastPaperActionResult> {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  if (actor.dbUnavailable) {
    return { ok: false, error: "Database is not connected." };
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { ok: false, error: "Missing past paper ID." };
  }

  const existing = await prisma.pastPaper.findUnique({ where: { id } });
  if (!existing) {
    return { ok: false, error: "Past paper not found." };
  }

  const parsed = parseFormFields(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid past paper fields.",
    };
  }

  const paperRes = await resolveFileUrl(
    formData.get("paperFile"),
    parsed.data.paperUrl,
    "gce-success/past-papers",
  );
  if (!paperRes.ok) {
    return { ok: false, error: paperRes.error };
  }

  const schemeRes = await resolveFileUrl(
    formData.get("markingSchemeFile"),
    parsed.data.markingSchemeUrl,
    "gce-success/marking-schemes",
  );
  if (!schemeRes.ok) {
    return { ok: false, error: schemeRes.error };
  }

  const updated = await prisma.pastPaper.update({
    where: { id },
    data: {
      examLevelId: parsed.data.examLevelId,
      subjectId: parsed.data.subjectId,
      title: parsed.data.title,
      year: parsed.data.year,
      paperNumber: parsed.data.paperNumber,
      durationMinutes: parsed.data.durationMinutes ?? null,
      totalMarks: parsed.data.totalMarks ?? null,
      description: parsed.data.description ?? null,
      source: parsed.data.source ?? null,
      paperFileKey:
        paperRes.url !== null ? paperRes.url : existing.paperFileKey,
      markingSchemeKey:
        schemeRes.url !== null ? schemeRes.url : existing.markingSchemeKey,
      allowDownload: parsed.data.allowDownload,
      isSample: parsed.data.isSample,
      status: parsed.data.status,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: "PAST_PAPER_UPDATED",
      entityType: "PastPaper",
      entityId: updated.id,
      metadata: { title: updated.title, status: updated.status },
    },
  });

  revalidatePath("/admin/past-papers");
  revalidatePath("/past-questions");
  revalidatePath(`/past-questions/${id}`);

  return { ok: true, message: "Past examination paper updated." };
}

export async function deletePastPaperAction(
  id: string,
): Promise<PastPaperActionResult> {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  if (actor.dbUnavailable) {
    return { ok: false, error: "Database is not connected." };
  }

  const existing = await prisma.pastPaper.findUnique({ where: { id } });
  if (!existing) {
    return { ok: false, error: "Past paper not found." };
  }

  await prisma.pastPaper.delete({ where: { id } });

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: "PAST_PAPER_DELETED",
      entityType: "PastPaper",
      entityId: id,
      metadata: { title: existing.title, year: existing.year },
    },
  });

  revalidatePath("/admin/past-papers");
  revalidatePath("/past-questions");
  revalidatePath("/admin");

  return { ok: true, message: "Past examination paper deleted." };
}

"use server";

import { revalidatePath } from "next/cache";
import { DifficultyLevel, RoleType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const createLevelSchema = z.object({
  code: z.string().trim().min(2).max(32),
  name: z.string().trim().min(2).max(120),
  shortName: z.string().trim().min(2).max(40),
  description: z.string().trim().max(500).optional(),
});

export async function createExamLevelAction(formData: FormData): Promise<void> {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  if (actor.dbUnavailable) return;

  const parsed = createLevelSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
    shortName: formData.get("shortName"),
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) return;

  const level = await prisma.examLevel.create({
    data: {
      code: parsed.data.code.toUpperCase().replace(/\s+/g, "_"),
      name: parsed.data.name,
      shortName: parsed.data.shortName,
      description: parsed.data.description,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: "EXAM_LEVEL_CREATED",
      entityType: "ExamLevel",
      entityId: level.id,
      metadata: { code: level.code, name: level.name },
    },
  });

  revalidatePath("/admin/levels");
  revalidatePath("/onboarding");
}

const createSubjectSchema = z.object({
  examLevelId: z.string().min(1),
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
});

export async function createSubjectAction(formData: FormData): Promise<void> {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  if (actor.dbUnavailable) return;

  const parsed = createSubjectSchema.safeParse({
    examLevelId: formData.get("examLevelId"),
    code: formData.get("code"),
    name: formData.get("name"),
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) return;

  const subject = await prisma.subject.create({
    data: {
      examLevelId: parsed.data.examLevelId,
      code: parsed.data.code,
      name: parsed.data.name,
      slug: slugify(parsed.data.name),
      description: parsed.data.description,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: "SUBJECT_CREATED",
      entityType: "Subject",
      entityId: subject.id,
      metadata: { code: subject.code, name: subject.name },
    },
  });

  revalidatePath("/admin/subjects");
  revalidatePath("/subjects");
  revalidatePath("/onboarding");
}

const createTopicSchema = z.object({
  subjectId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  difficulty: z.nativeEnum(DifficultyLevel).default(DifficultyLevel.MEDIUM),
  description: z.string().trim().max(500).optional(),
});

export async function createTopicAction(formData: FormData): Promise<void> {
  const actor = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);
  if (actor.dbUnavailable) return;

  const parsed = createTopicSchema.safeParse({
    subjectId: formData.get("subjectId"),
    name: formData.get("name"),
    difficulty: formData.get("difficulty") || DifficultyLevel.MEDIUM,
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) return;

  const topic = await prisma.topic.create({
    data: {
      subjectId: parsed.data.subjectId,
      name: parsed.data.name,
      slug: slugify(parsed.data.name),
      difficulty: parsed.data.difficulty,
      description: parsed.data.description,
      status: "PUBLISHED",
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: "TOPIC_CREATED",
      entityType: "Topic",
      entityId: topic.id,
      metadata: { name: topic.name, subjectId: topic.subjectId },
    },
  });

  revalidatePath("/admin/topics");
  revalidatePath(`/subjects/${parsed.data.subjectId}`);
}

const toggleRoleSchema = z.object({
  userId: z.string().min(1),
  role: z.nativeEnum(RoleType),
});

export async function toggleUserRoleAction(formData: FormData): Promise<void> {
  const actor = await requireRole([RoleType.ADMIN]);
  if (actor.dbUnavailable) return;

  const parsed = toggleRoleSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
  });
  if (!parsed.success) return;

  const { userId, role } = parsed.data;
  const existing = await prisma.userRole.findUnique({
    where: { userId_role: { userId, role } },
  });

  if (existing) {
    // Prevent removing the last ADMIN role from yourself
    if (userId === actor.id && role === RoleType.ADMIN) return;
    await prisma.userRole.delete({ where: { id: existing.id } });
  } else {
    await prisma.userRole.create({
      data: { userId, role, assignedBy: actor.id },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: existing ? "USER_ROLE_REMOVED" : "USER_ROLE_ASSIGNED",
      entityType: "User",
      entityId: userId,
      metadata: { role },
    },
  });

  revalidatePath("/admin/users");
}

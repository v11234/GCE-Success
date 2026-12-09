import { headers } from "next/headers";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AuditActionType =
  | "USER_LOGIN"
  | "USER_ACTIVITY"
  | "USER_ROLE_ASSIGNED"
  | "USER_ROLE_REMOVED"
  | "USER_STATUS_UPDATED"
  | "ONBOARDING_COMPLETED"
  | "EXAM_LEVEL_CREATED"
  | "SUBJECT_CREATED"
  | "TOPIC_CREATED"
  | "PAST_PAPER_CREATED"
  | "PAST_PAPER_UPDATED"
  | "PAST_PAPER_DELETED"
  | "QUESTION_CREATED"
  | "QUESTION_STATUS_UPDATED"
  | "QUESTION_DELETED"
  | "MOCK_EXAM_CREATED"
  | "MOCK_EXAM_DELETED"
  | "MOCK_EXAM_SUBMITTED"
  | "AI_PRACTICE_EXAM_GENERATED"
  | "PRACTICE_SESSION_SUBMITTED"
  | "ANNOUNCEMENT_BROADCAST"
  | "SUBSCRIPTION_ACTIVATED"
  | "PAYMENT_VERIFIED";

export interface RecordAuditParams {
  actorId?: string | null;
  action: AuditActionType | string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
}

async function getClientIp(): Promise<string | null> {
  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-for");
    if (forwarded) {
      return forwarded.split(",")[0]?.trim() ?? null;
    }
    return h.get("x-real-ip") ?? null;
  } catch {
    return null;
  }
}

/**
 * Centralized server-side audit logger.
 * Automatically captures request IP address and persists an immutable AuditLog row.
 */
export async function recordAuditLog(params: RecordAuditParams): Promise<void> {
  try {
    const ipAddress = await getClientIp();
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: params.metadata,
        ipAddress,
      },
    });
  } catch (err) {
    console.error("[recordAuditLog] Failed to persist audit log:", err);
  }
}

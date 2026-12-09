import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { RoleType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isClerkConfigured } from "@/lib/env";

export type AuthenticatedUser = {
  id: string;
  clerkId: string;
  email: string;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  status: string;
  roles: RoleType[];
  onboardingCompleted: boolean;
  dbUnavailable?: boolean;
};

/**
 * Ensures the signed-in Clerk user exists in PostgreSQL.
 * Acts as a race-condition-safe fallback alongside /api/webhooks/clerk.
 */
export async function ensureDbUser(): Promise<AuthenticatedUser | null> {
  if (!isClerkConfigured()) {
    return null;
  }

  const { userId } = await auth();
  if (!userId) {
    return null;
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { clerkId: userId },
      include: {
        roles: true,
        studentProfile: true,
      },
    });

    if (existing) {
      return {
        id: existing.id,
        clerkId: existing.clerkId,
        email: existing.email,
        fullName: existing.fullName,
        firstName: existing.firstName,
        lastName: existing.lastName,
        avatarUrl: existing.avatarUrl,
        status: existing.status,
        roles: existing.roles.map((r) => r.role),
        onboardingCompleted: existing.studentProfile?.onboardingCompleted ?? false,
      };
    }

    const clerkUser = await currentUser();
    if (!clerkUser) {
      return null;
    }

    const primaryEmail =
      clerkUser.emailAddresses.find(
        (e) => e.id === clerkUser.primaryEmailAddressId,
      )?.emailAddress ??
      clerkUser.emailAddresses[0]?.emailAddress ??
      `${userId}@users.gcesuccess.local`;

    const fullName =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
      clerkUser.username ||
      null;

    // If a user was pre-seeded by email (e.g. admin seed), link their real Clerk ID
    const existingByEmail = await prisma.user.findUnique({
      where: { email: primaryEmail },
      include: { roles: true, studentProfile: true },
    });

    if (existingByEmail) {
      const linked = await prisma.user.update({
        where: { id: existingByEmail.id },
        data: {
          clerkId: userId,
          firstName: clerkUser.firstName ?? existingByEmail.firstName,
          lastName: clerkUser.lastName ?? existingByEmail.lastName,
          fullName: fullName ?? existingByEmail.fullName,
          avatarUrl: clerkUser.imageUrl ?? existingByEmail.avatarUrl,
        },
        include: { roles: true, studentProfile: true },
      });

      return {
        id: linked.id,
        clerkId: linked.clerkId,
        email: linked.email,
        fullName: linked.fullName,
        firstName: linked.firstName,
        lastName: linked.lastName,
        avatarUrl: linked.avatarUrl,
        status: linked.status,
        roles: linked.roles.map((r) => r.role),
        onboardingCompleted: linked.studentProfile?.onboardingCompleted ?? false,
      };
    }

    // First user in an empty database is automatically granted ADMIN + STUDENT
    // so the solo founder can immediately access Admin tools.
    const totalUsers = await prisma.user.count();
    const isFounderEmail =
      primaryEmail.toLowerCase() === "vanettijunior@gmail.com";
    const initialRoles: RoleType[] =
      totalUsers === 0 || isFounderEmail
        ? [RoleType.STUDENT, RoleType.ADMIN, RoleType.TEACHER, RoleType.CONTENT_MANAGER]
        : [RoleType.STUDENT];

    const created = await prisma.user.create({
      data: {
        clerkId: userId,
        email: primaryEmail,
        firstName: clerkUser.firstName,
        lastName: clerkUser.lastName,
        fullName,
        avatarUrl: clerkUser.imageUrl,
        roles: {
          create: initialRoles.map((role) => ({ role })),
        },
        studentProfile: {
          create: {
            onboardingCompleted: false,
          },
        },
        notificationPreference: {
          create: {},
        },
      },
      include: {
        roles: true,
        studentProfile: true,
      },
    });

    return {
      id: created.id,
      clerkId: created.clerkId,
      email: created.email,
      fullName: created.fullName,
      firstName: created.firstName,
      lastName: created.lastName,
      avatarUrl: created.avatarUrl,
      status: created.status,
      roles: created.roles.map((r) => r.role),
      onboardingCompleted: created.studentProfile?.onboardingCompleted ?? false,
    };
  } catch (error) {
    console.error("[ensureDbUser] Database unavailable or not migrated:", error);
    const clerkUser = await currentUser().catch(() => null);
    return {
      id: `fallback_${userId}`,
      clerkId: userId,
      email: clerkUser?.emailAddresses[0]?.emailAddress ?? "student@gcesuccess.cm",
      fullName:
        [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") ||
        "Student",
      firstName: clerkUser?.firstName ?? null,
      lastName: clerkUser?.lastName ?? null,
      avatarUrl: clerkUser?.imageUrl ?? null,
      status: "ACTIVE",
      roles: [RoleType.STUDENT, RoleType.ADMIN],
      onboardingCompleted: false,
      dbUnavailable: true,
    };
  }
}

export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await ensureDbUser();
  if (!user) {
    redirect("/sign-in");
  }
  if (user.status === "SUSPENDED") {
    redirect("/sign-in?error=suspended");
  }
  return user;
}

export async function requireRole(
  allowedRoles: RoleType[],
): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  const hasRole = user.roles.some((r) => allowedRoles.includes(r));
  if (!hasRole) {
    redirect("/dashboard");
  }
  return user;
}

export function hasAnyRole(
  userRoles: RoleType[],
  allowed: RoleType[],
): boolean {
  return userRoles.some((role) => allowed.includes(role));
}

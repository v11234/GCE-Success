import { NextRequest, NextResponse } from "next/server";
import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { RoleType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const evt = await verifyWebhook(req);

    if (evt.type === "user.created" || evt.type === "user.updated") {
      const data = evt.data;
      const primaryEmail =
        data.email_addresses.find((e) => e.id === data.primary_email_address_id)
          ?.email_address ??
        data.email_addresses[0]?.email_address ??
        `${data.id}@users.gcesuccess.local`;

      const fullName =
        [data.first_name, data.last_name].filter(Boolean).join(" ") ||
        data.username ||
        null;

      const existing = await prisma.user.findUnique({
        where: { clerkId: data.id },
      });

      if (existing) {
        await prisma.user.update({
          where: { id: existing.id },
          data: {
            email: primaryEmail,
            firstName: data.first_name ?? null,
            lastName: data.last_name ?? null,
            fullName,
            avatarUrl: data.image_url ?? null,
          },
        });
      } else {
        const totalUsers = await prisma.user.count();
        const initialRoles: RoleType[] =
          totalUsers === 0
            ? [RoleType.STUDENT, RoleType.ADMIN]
            : [RoleType.STUDENT];

        await prisma.user.create({
          data: {
            clerkId: data.id,
            email: primaryEmail,
            firstName: data.first_name ?? null,
            lastName: data.last_name ?? null,
            fullName,
            avatarUrl: data.image_url ?? null,
            roles: {
              create: initialRoles.map((role) => ({ role })),
            },
            studentProfile: {
              create: { onboardingCompleted: false },
            },
            notificationPreference: {
              create: {},
            },
          },
        });
      }
    }

    if (evt.type === "user.deleted" && evt.data.id) {
      await prisma.user
        .update({
          where: { clerkId: evt.data.id },
          data: { status: "DEACTIVATED" },
        })
        .catch(() => null);
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[Clerk Webhook] Verification or sync error:", err);
    return NextResponse.json(
      { error: "Webhook verification failed" },
      { status: 400 },
    );
  }
}

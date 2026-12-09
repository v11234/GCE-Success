import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { CreditCard } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { formatXaf } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Plans & Pricing" };

async function AdminPlansContent() {
  const actor = await requireRole([RoleType.ADMIN]);
  const plans = actor.dbUnavailable
    ? []
    : await prisma.subscriptionPlan
        .findMany({
          orderBy: { sortOrder: "asc" },
          include: { _count: { select: { subscriptions: true, entitlements: true } } },
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="Monetization"
        title="Subscription Plans & Pricing"
        description="Centrally managed XAF (FCFA) prepaid passes and feature entitlements."
      />
      {plans.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-6 w-6" />}
          title="No plans seeded yet"
          description="Run `pnpm db:seed` to populate the default Free, Monthly, Term, and Annual plans."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => (
            <Card key={plan.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">{plan.code}</Badge>
                  <Badge variant={plan.isActive ? "success" : "warning"}>
                    {plan.isActive ? "Active" : "Disabled"}
                  </Badge>
                </div>
                <CardTitle className="pt-2 text-base">{plan.name}</CardTitle>
                <p className="text-xl font-bold text-foreground">
                  {Number(plan.priceXaf) === 0
                    ? "0 FCFA"
                    : formatXaf(Number(plan.priceXaf))}
                </p>
                <CardDescription>
                  {plan._count.entitlements} entitlement(s) · {plan._count.subscriptions} sub(s)
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminPlansPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminPlansContent />
    </Suspense>
  );
}

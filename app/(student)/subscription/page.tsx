import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckCircle2, CreditCard, Smartphone } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { getServiceStatus } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { formatXaf } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Subscription & Payments",
};

async function SubscriptionContent() {
  const user = await requireAuth();
  const services = getServiceStatus();

  const [plans, activeSub, payments] = user.dbUnavailable
    ? [[], null, []]
    : await Promise.all([
        prisma.subscriptionPlan
          .findMany({
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
            include: { entitlements: true },
          })
          .catch(() => []),
        prisma.subscription
          .findFirst({
            where: { userId: user.id, status: "ACTIVE" },
            orderBy: { createdAt: "desc" },
            include: { plan: true },
          })
          .catch(() => null),
        prisma.payment
          .findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
            include: { plan: true },
            take: 20,
          })
          .catch(() => []),
      ]);

  return (
    <div className="space-y-8">
      <PageHeader
        badge={activeSub ? activeSub.plan.name : "Free Plan"}
        title="Subscription & Payments"
        description="Manage your prepaid GCE Success pass and review MTN Mobile Money / Orange Money payment history."
      />

      {!services.campay && (
        <Card className="border-warning/40 bg-warning/10">
          <CardHeader className="flex flex-row items-start gap-3">
            <Smartphone className="mt-0.5 h-5 w-5 text-warning shrink-0" />
            <div>
              <CardTitle className="text-base">
                CamPay Mobile Money Checkout Not Configured Yet
              </CardTitle>
              <CardDescription>
                Live MTN MoMo and Orange Money checkout will activate once
                CamPay credentials are configured in{" "}
                <code className="rounded bg-muted px-1 py-0.5 text-xs">.env</code>{" "}
                and Phase 9 payment processing is enabled.
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Available Prepaid Passes (XAF)
        </h2>
        {plans.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="h-6 w-6" />}
            title="No subscription plans loaded"
            description="Run `pnpm db:seed` or create plans in the Admin Plans & Pricing dashboard."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => (
              <Card
                key={plan.id}
                className={plan.isPopular ? "border-primary shadow-sm" : undefined}
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">{plan.name}</CardTitle>
                    {plan.isPopular && <Badge>Popular</Badge>}
                  </div>
                  <p className="pt-2 text-2xl font-bold text-foreground">
                    {Number(plan.priceXaf) === 0
                      ? "0 FCFA"
                      : formatXaf(Number(plan.priceXaf))}
                  </p>
                  <CardDescription>
                    {plan.durationDays
                      ? `${plan.durationDays}-day prepaid pass`
                      : "Forever free"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    {plan.entitlements.map((ent) => (
                      <li key={ent.id} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                        <span>
                          {ent.featureKey}:{" "}
                          {!ent.isEnabled
                            ? "Locked"
                            : ent.limitValue === null
                              ? "Unlimited"
                              : ent.limitValue}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Payment History
        </h2>
        {payments.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="h-6 w-6" />}
            title="No payments recorded"
            description="Your verified MTN Mobile Money and Orange Money receipts will appear here."
          />
        ) : (
          <div className="space-y-2">
            {payments.map((payment) => (
              <Card key={payment.id}>
                <CardHeader className="flex flex-row items-center justify-between py-4">
                  <div>
                    <CardTitle className="text-sm">
                      {payment.plan.name} · {formatXaf(Number(payment.amountXaf))}
                    </CardTitle>
                    <CardDescription>
                      Ref: {payment.internalReference} ·{" "}
                      {payment.method.replaceAll("_", " ")}
                    </CardDescription>
                  </div>
                  <Badge
                    variant={
                      payment.status === "SUCCESSFUL" ? "success" : "outline"
                    }
                  >
                    {payment.status}
                  </Badge>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function SubscriptionPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <SubscriptionContent />
    </Suspense>
  );
}

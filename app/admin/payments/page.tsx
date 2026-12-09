import { Suspense } from "react";
import type { Metadata } from "next";
import { RoleType } from "@prisma/client";
import { Receipt } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { formatXaf } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Payments" };

async function AdminPaymentsContent() {
  const actor = await requireRole([RoleType.ADMIN]);
  const payments = actor.dbUnavailable
    ? []
    : await prisma.payment
        .findMany({
          orderBy: { createdAt: "desc" },
          include: { user: true, plan: true },
          take: 50,
        })
        .catch(() => []);

  return (
    <div>
      <PageHeader
        badge="CamPay Ledger"
        title="Payment Transactions"
        description="Server-verified MTN Mobile Money and Orange Money transactions in XAF."
      />
      {payments.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No payment transactions yet"
          description="Student Mobile Money transactions and webhook confirmations will appear here."
        />
      ) : (
        <div className="space-y-2">
          {payments.map((p) => (
            <Card key={p.id}>
              <CardHeader className="flex flex-row items-center justify-between py-4">
                <div>
                  <CardTitle className="text-sm">
                    {p.user.fullName ?? p.user.email} · {p.plan.name} ·{" "}
                    {formatXaf(Number(p.amountXaf))}
                  </CardTitle>
                  <CardDescription>
                    Ref: {p.internalReference} · {p.method} · {p.phoneNumber}
                  </CardDescription>
                </div>
                <Badge variant={p.status === "SUCCESSFUL" ? "success" : "outline"}>
                  {p.status}
                </Badge>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminPaymentsContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { RoleType } from "@prisma/client";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { AdminOverviewChart } from "@/components/analytics/admin-charts";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

async function AdminOverviewContent() {
  const user = await requireRole([RoleType.ADMIN, RoleType.CONTENT_MANAGER]);

  const counts = user.dbUnavailable
    ? {
        users: 0,
        subjects: 0,
        topics: 0,
        questions: 0,
        pastPapers: 0,
        mockExams: 0,
        activeSubs: 0,
        payments: 0,
      }
    : await Promise.all([
        prisma.user.count().catch(() => 0),
        prisma.subject.count().catch(() => 0),
        prisma.topic.count().catch(() => 0),
        prisma.question.count().catch(() => 0),
        prisma.pastPaper.count().catch(() => 0),
        prisma.mockExam.count().catch(() => 0),
        prisma.subscription.count({ where: { status: "ACTIVE" } }).catch(() => 0),
        prisma.payment.count({ where: { status: "SUCCESSFUL" } }).catch(() => 0),
      ]).then(
        ([
          users,
          subjects,
          topics,
          questions,
          pastPapers,
          mockExams,
          activeSubs,
          payments,
        ]) => ({
          users,
          subjects,
          topics,
          questions,
          pastPapers,
          mockExams,
          activeSubs,
          payments,
        }),
      );

  const cards = [
    { label: "Total Users", value: counts.users, href: "/admin/users" },
    { label: "Subjects", value: counts.subjects, href: "/admin/subjects" },
    { label: "Topics", value: counts.topics, href: "/admin/topics" },
    { label: "Question Bank", value: counts.questions, href: "/admin/questions" },
    { label: "Past Papers", value: counts.pastPapers, href: "/admin/past-papers" },
    { label: "Mock Exams", value: counts.mockExams, href: "/admin/mock-exams" },
    { label: "Active Subscriptions", value: counts.activeSubs, href: "/admin/plans" },
    { label: "Confirmed Payments", value: counts.payments, href: "/admin/payments" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Administration"
        title="Platform Overview"
        description="Real-time counts from PostgreSQL across users, academic catalog, assessments, and payments."
        action={
          <Button asChild>
            <Link href="/admin/subjects">Manage Subjects</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((item) => (
          <Link key={item.label} href={item.href}>
            <Card className="hover:border-primary/40 transition-colors">
              <CardHeader>
                <CardDescription>{item.label}</CardDescription>
                <CardTitle className="text-3xl">{item.value}</CardTitle>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>

      <AdminOverviewChart
        data={cards.map((c) => ({ name: c.label, count: c.value }))}
      />
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <AdminOverviewContent />
    </Suspense>
  );
}

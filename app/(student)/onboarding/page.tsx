import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  OnboardingWizard,
  type OnboardingLevelOption,
} from "@/components/onboarding/onboarding-wizard";

export const metadata: Metadata = {
  title: "Student Onboarding",
};

const FALLBACK_LEVELS: OnboardingLevelOption[] = [
  {
    id: "sample_o_level",
    code: "O_LEVEL",
    name: "GCE Ordinary Level",
    shortName: "O Level",
    description:
      "Cameroon General Certificate of Education Ordinary Level examination preparation.",
    subjects: [
      { id: "sample_o_math", code: "0570", name: "Mathematics" },
      { id: "sample_o_eng", code: "0530", name: "English Language" },
      { id: "sample_o_bio", code: "0510", name: "Biology" },
      { id: "sample_o_chem", code: "0515", name: "Chemistry" },
      { id: "sample_o_phy", code: "0580", name: "Physics" },
      { id: "sample_o_cs", code: "0595", name: "Computer Science" },
    ],
  },
  {
    id: "sample_a_level",
    code: "A_LEVEL",
    name: "GCE Advanced Level",
    shortName: "A Level",
    description:
      "Cameroon General Certificate of Education Advanced Level examination preparation.",
    subjects: [
      { id: "sample_a_math", code: "0765", name: "Mathematics with Mechanics" },
      { id: "sample_a_fmath", code: "0775", name: "Further Mathematics" },
      { id: "sample_a_bio", code: "0710", name: "Biology" },
      { id: "sample_a_chem", code: "0715", name: "Chemistry" },
      { id: "sample_a_phy", code: "0780", name: "Physics" },
      { id: "sample_a_cs", code: "0795", name: "Computer Science" },
    ],
  },
];

async function OnboardingContent() {
  const user = await requireAuth();

  let levels: OnboardingLevelOption[] = FALLBACK_LEVELS;
  let initialExamLevelId: string | null = null;
  let initialExamYear: number | null = null;
  let initialSubjectIds: string[] = [];
  let initialGoals: string[] = [];
  let dbUnavailable = Boolean(user.dbUnavailable);

  if (!dbUnavailable) {
    try {
      const dbLevels = await prisma.examLevel.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          subjects: {
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
            select: { id: true, code: true, name: true },
          },
        },
      });

      if (dbLevels.length > 0) {
        levels = dbLevels;
      }

      const profile = await prisma.studentProfile.findUnique({
        where: { userId: user.id },
        include: { subjects: true },
      });

      if (profile) {
        initialExamLevelId = profile.examLevelId;
        initialExamYear = profile.examYear;
        initialSubjectIds = profile.subjects.map((s) => s.subjectId);
        initialGoals = profile.learningGoals;
      }
    } catch {
      dbUnavailable = true;
    }
  }

  return (
    <OnboardingWizard
      levels={levels}
      initialFullName={user.fullName ?? ""}
      initialExamLevelId={initialExamLevelId}
      initialExamYear={initialExamYear}
      initialSubjectIds={initialSubjectIds}
      initialGoals={initialGoals}
      dbUnavailable={dbUnavailable}
    />
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl space-y-4 py-8">
          <div className="h-6 w-48 animate-pulse rounded bg-muted" />
          <div className="h-80 w-full animate-pulse rounded-2xl bg-muted" />
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}

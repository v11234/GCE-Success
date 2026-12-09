import {
  BillingInterval,
  ContentStatus,
  DifficultyLevel,
  PrismaClient,
  QuestionType,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding GCE Success baseline data (clearly labeled sample content)...");

  // 1. Examination Levels
  const oLevel = await prisma.examLevel.upsert({
    where: { code: "O_LEVEL" },
    update: {},
    create: {
      code: "O_LEVEL",
      name: "GCE Ordinary Level",
      shortName: "O Level",
      description:
        "Cameroon General Certificate of Education Ordinary Level examination preparation.",
      sortOrder: 1,
    },
  });

  const aLevel = await prisma.examLevel.upsert({
    where: { code: "A_LEVEL" },
    update: {},
    create: {
      code: "A_LEVEL",
      name: "GCE Advanced Level",
      shortName: "A Level",
      description:
        "Cameroon General Certificate of Education Advanced Level examination preparation.",
      sortOrder: 2,
    },
  });

  // 2. Starter Subjects (Admin can customize/expand)
  const oLevelSubjects = [
    { code: "0570", name: "Mathematics", slug: "mathematics" },
    { code: "0530", name: "English Language", slug: "english-language" },
    { code: "0510", name: "Biology", slug: "biology" },
    { code: "0515", name: "Chemistry", slug: "chemistry" },
    { code: "0580", name: "Physics", slug: "physics" },
    { code: "0595", name: "Computer Science", slug: "computer-science" },
    { code: "0525", name: "Economics", slug: "economics" },
    { code: "0550", name: "Geography", slug: "geography" },
  ];

  const aLevelSubjects = [
    { code: "0765", name: "Mathematics with Mechanics", slug: "mathematics" },
    { code: "0775", name: "Further Mathematics", slug: "further-mathematics" },
    { code: "0710", name: "Biology", slug: "biology" },
    { code: "0715", name: "Chemistry", slug: "chemistry" },
    { code: "0780", name: "Physics", slug: "physics" },
    { code: "0795", name: "Computer Science", slug: "computer-science" },
    { code: "0725", name: "Economics", slug: "economics" },
  ];

  let oMathId = "";
  for (const [idx, s] of oLevelSubjects.entries()) {
    const subject = await prisma.subject.upsert({
      where: { examLevelId_slug: { examLevelId: oLevel.id, slug: s.slug } },
      update: {},
      create: {
        examLevelId: oLevel.id,
        code: s.code,
        name: s.name,
        slug: s.slug,
        sortOrder: idx + 1,
      },
    });
    if (s.slug === "mathematics") oMathId = subject.id;
  }

  for (const [idx, s] of aLevelSubjects.entries()) {
    await prisma.subject.upsert({
      where: { examLevelId_slug: { examLevelId: aLevel.id, slug: s.slug } },
      update: {},
      create: {
        examLevelId: aLevel.id,
        code: s.code,
        name: s.name,
        slug: s.slug,
        sortOrder: idx + 1,
      },
    });
  }

  // 3. Sample Topics & Clearly Labeled Sample Questions (O-Level Math)
  if (oMathId) {
    const algebraTopic = await prisma.topic.upsert({
      where: { subjectId_slug: { subjectId: oMathId, slug: "algebra" } },
      update: {},
      create: {
        subjectId: oMathId,
        name: "Algebra",
        slug: "algebra",
        description: "Algebraic expressions, linear equations, and quadratic equations.",
        learningObjectives: [
          "Solve linear equations in one unknown",
          "Factorise and solve quadratic equations",
        ],
        difficulty: DifficultyLevel.MEDIUM,
        status: ContentStatus.PUBLISHED,
        sortOrder: 1,
      },
    });

    const existingSample = await prisma.question.findFirst({
      where: { subjectId: oMathId, isSample: true },
    });

    if (!existingSample) {
      const q1 = await prisma.question.create({
        data: {
          examLevelId: oLevel.id,
          subjectId: oMathId,
          topicId: algebraTopic.id,
          type: QuestionType.MCQ,
          difficulty: DifficultyLevel.EASY,
          marks: 1,
          statementMd:
            "**[Sample Question]** Solve for $x$ in the equation $3x - 7 = 11$.",
          source: "GCE Success Original Sample",
          isSample: true,
          status: ContentStatus.PUBLISHED,
          options: {
            create: [
              { label: "A", contentMd: "$x = 4$", sortOrder: 1 },
              { label: "B", contentMd: "$x = 6$", sortOrder: 2 },
              { label: "C", contentMd: "$x = 18$", sortOrder: 3 },
              { label: "D", contentMd: "$x = 3$", sortOrder: 4 },
            ],
          },
        },
        include: { options: true },
      });

      const correctOpt = q1.options.find((o) => o.label === "B");
      if (correctOpt) {
        await prisma.answerKey.create({
          data: {
            questionId: q1.id,
            correctOptionId: correctOpt.id,
            explanationMd:
              "Add $7$ to both sides: $3x = 18$. Divide both sides by $3$: $x = 6$.",
          },
        });
      }
    }
  }

  // 4. Default Freemium Subscription Plans & Entitlements (DB-configurable)
  const freePlan = await prisma.subscriptionPlan.upsert({
    where: { code: "FREE" },
    update: {},
    create: {
      code: "FREE",
      name: "Free",
      description: "Essential GCE preparation tools to get started.",
      priceXaf: 0,
      interval: BillingInterval.LIFETIME,
      durationDays: null,
      sortOrder: 1,
    },
  });

  const premiumMonthly = await prisma.subscriptionPlan.upsert({
    where: { code: "PREMIUM_MONTHLY" },
    update: {},
    create: {
      code: "PREMIUM_MONTHLY",
      name: "Premium Monthly",
      description: "30-day full access pass via MTN MoMo or Orange Money.",
      priceXaf: 2500,
      interval: BillingInterval.MONTHLY,
      durationDays: 30,
      isPopular: true,
      sortOrder: 2,
    },
  });

  const premiumQuarterly = await prisma.subscriptionPlan.upsert({
    where: { code: "PREMIUM_QUARTERLY" },
    update: {},
    create: {
      code: "PREMIUM_QUARTERLY",
      name: "Premium Term Pass",
      description: "90-day full access pass for a full school term.",
      priceXaf: 6500,
      interval: BillingInterval.QUARTERLY,
      durationDays: 90,
      sortOrder: 3,
    },
  });

  const premiumAnnual = await prisma.subscriptionPlan.upsert({
    where: { code: "PREMIUM_ANNUAL" },
    update: {},
    create: {
      code: "PREMIUM_ANNUAL",
      name: "Premium Exam Season",
      description: "365-day full access pass covering the entire academic year.",
      priceXaf: 20000,
      interval: BillingInterval.ANNUAL,
      durationDays: 365,
      sortOrder: 4,
    },
  });

  const freeEntitlements = [
    { featureKey: "practice.daily_questions", isEnabled: true, limitValue: 15 },
    { featureKey: "mock_exams.monthly_limit", isEnabled: true, limitValue: 1 },
    { featureKey: "ai_tutor.daily_messages", isEnabled: true, limitValue: 3 },
    { featureKey: "past_papers.marking_schemes", isEnabled: false, limitValue: 0 },
    { featureKey: "analytics.advanced", isEnabled: false, limitValue: 0 },
  ];

  const premiumEntitlements = [
    { featureKey: "practice.daily_questions", isEnabled: true, limitValue: null },
    { featureKey: "mock_exams.monthly_limit", isEnabled: true, limitValue: null },
    { featureKey: "ai_tutor.daily_messages", isEnabled: true, limitValue: 60 },
    { featureKey: "past_papers.marking_schemes", isEnabled: true, limitValue: null },
    { featureKey: "analytics.advanced", isEnabled: true, limitValue: null },
  ];

  for (const ent of freeEntitlements) {
    await prisma.subscriptionEntitlement.upsert({
      where: { planId_featureKey: { planId: freePlan.id, featureKey: ent.featureKey } },
      update: ent,
      create: { planId: freePlan.id, ...ent },
    });
  }

  for (const plan of [premiumMonthly, premiumQuarterly, premiumAnnual]) {
    for (const ent of premiumEntitlements) {
      await prisma.subscriptionEntitlement.upsert({
        where: { planId_featureKey: { planId: plan.id, featureKey: ent.featureKey } },
        update: ent,
        create: { planId: plan.id, ...ent },
      });
    }
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

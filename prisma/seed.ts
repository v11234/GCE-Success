import {
  BillingInterval,
  ContentStatus,
  DifficultyLevel,
  ExamAttemptStatus,
  NotificationType,
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
  PracticeMode,
  PracticeStatus,
  PrismaClient,
  QuestionType,
  ResourceType,
  RoleType,
  SubscriptionStatus,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding GCE Success database (clearly labeled sample data)...");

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

  // 2. Starter Subjects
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

  const oSubjectMap: Record<string, string> = {};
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
    oSubjectMap[s.slug] = subject.id;
  }

  const aSubjectMap: Record<string, string> = {};
  for (const [idx, s] of aLevelSubjects.entries()) {
    const subject = await prisma.subject.upsert({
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
    aSubjectMap[s.slug] = subject.id;
  }

  // 3. Topics across key O Level & A Level subjects
  const topicsSeed = [
    { subjectId: oSubjectMap["mathematics"], name: "Algebra", slug: "algebra", difficulty: DifficultyLevel.MEDIUM },
    { subjectId: oSubjectMap["mathematics"], name: "Geometry & Mensuration", slug: "geometry", difficulty: DifficultyLevel.MEDIUM },
    { subjectId: oSubjectMap["mathematics"], name: "Trigonometry", slug: "trigonometry", difficulty: DifficultyLevel.HARD },
    { subjectId: oSubjectMap["physics"], name: "Mechanics & Motion", slug: "mechanics", difficulty: DifficultyLevel.MEDIUM },
    { subjectId: oSubjectMap["physics"], name: "Electricity & Magnetism", slug: "electricity", difficulty: DifficultyLevel.HARD },
    { subjectId: oSubjectMap["chemistry"], name: "Atomic Structure & Bonding", slug: "atomic-structure", difficulty: DifficultyLevel.EASY },
    { subjectId: oSubjectMap["biology"], name: "Cell Biology & Osmosis", slug: "cell-biology", difficulty: DifficultyLevel.EASY },
    { subjectId: oSubjectMap["computer-science"], name: "Algorithms & Logic Gates", slug: "algorithms", difficulty: DifficultyLevel.MEDIUM },
    { subjectId: aSubjectMap["mathematics"], name: "Calculus & Integration", slug: "calculus", difficulty: DifficultyLevel.HARD },
    { subjectId: aSubjectMap["physics"], name: "Waves & Optics", slug: "waves-optics", difficulty: DifficultyLevel.MEDIUM },
  ];

  const topicMap: Record<string, string> = {};
  for (const [idx, t] of topicsSeed.entries()) {
    const topic = await prisma.topic.upsert({
      where: { subjectId_slug: { subjectId: t.subjectId, slug: t.slug } },
      update: {},
      create: {
        subjectId: t.subjectId,
        name: t.name,
        slug: t.slug,
        difficulty: t.difficulty,
        status: ContentStatus.PUBLISHED,
        sortOrder: idx + 1,
      },
    });
    topicMap[t.slug] = topic.id;
  }

  // 4. Default Freemium Subscription Plans & Entitlements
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

  // 5. Users (vanettijunior@gmail.com as ADMIN + sample Teacher, Content Manager & Students)
  const seedUsers: {
    clerkId: string;
    email: string;
    firstName: string;
    lastName: string;
    fullName: string;
    roles: RoleType[];
    examLevelId: string;
    examYear: number;
    subjects: string[];
    planId: string;
    paymentMethod: PaymentMethod;
    phone: string;
  }[] = [
    {
      clerkId: "seed_admin_vanetti",
      email: "vanettijunior@gmail.com",
      firstName: "Vanetti",
      lastName: "Junior",
      fullName: "Vanetti Junior",
      roles: [RoleType.ADMIN, RoleType.STUDENT, RoleType.TEACHER, RoleType.CONTENT_MANAGER],
      examLevelId: aLevel.id,
      examYear: 2027,
      subjects: [
        aSubjectMap["mathematics"],
        aSubjectMap["physics"],
        aSubjectMap["chemistry"],
        aSubjectMap["computer-science"],
      ],
      planId: premiumAnnual.id,
      paymentMethod: PaymentMethod.MTN_MOMO,
      phone: "237677000101",
    },
    {
      clerkId: "seed_teacher_ndong",
      email: "m.ndong@gcesuccess.cm",
      firstName: "Marie",
      lastName: "Ndong",
      fullName: "Marie Ndong",
      roles: [RoleType.TEACHER, RoleType.CONTENT_MANAGER],
      examLevelId: oLevel.id,
      examYear: 2027,
      subjects: [oSubjectMap["mathematics"], oSubjectMap["physics"]],
      planId: freePlan.id,
      paymentMethod: PaymentMethod.ORANGE_MONEY,
      phone: "237699000102",
    },
    {
      clerkId: "seed_student_amina",
      email: "amina.tchoupo@student.gcesuccess.cm",
      firstName: "Amina",
      lastName: "Tchoupo",
      fullName: "Amina Tchoupo",
      roles: [RoleType.STUDENT],
      examLevelId: oLevel.id,
      examYear: 2027,
      subjects: [
        oSubjectMap["mathematics"],
        oSubjectMap["biology"],
        oSubjectMap["chemistry"],
        oSubjectMap["physics"],
        oSubjectMap["english-language"],
      ],
      planId: premiumMonthly.id,
      paymentMethod: PaymentMethod.MTN_MOMO,
      phone: "237677000103",
    },
    {
      clerkId: "seed_student_kevin",
      email: "kevin.fomunyoh@student.gcesuccess.cm",
      firstName: "Kevin",
      lastName: "Fomunyoh",
      fullName: "Kevin Fomunyoh",
      roles: [RoleType.STUDENT],
      examLevelId: aLevel.id,
      examYear: 2027,
      subjects: [
        aSubjectMap["mathematics"],
        aSubjectMap["further-mathematics"],
        aSubjectMap["physics"],
        aSubjectMap["computer-science"],
      ],
      planId: premiumQuarterly.id,
      paymentMethod: PaymentMethod.ORANGE_MONEY,
      phone: "237699000104",
    },
    {
      clerkId: "seed_student_claire",
      email: "claire.mbarga@student.gcesuccess.cm",
      firstName: "Claire",
      lastName: "Mbarga",
      fullName: "Claire Mbarga",
      roles: [RoleType.STUDENT],
      examLevelId: oLevel.id,
      examYear: 2028,
      subjects: [
        oSubjectMap["mathematics"],
        oSubjectMap["economics"],
        oSubjectMap["geography"],
        oSubjectMap["english-language"],
      ],
      planId: freePlan.id,
      paymentMethod: PaymentMethod.MTN_MOMO,
      phone: "237677000105",
    },
  ];

  const createdUsers: Record<string, string> = {};

  for (const u of seedUsers) {
    let dbUser = await prisma.user.findUnique({ where: { email: u.email } });
    if (!dbUser) {
      dbUser = await prisma.user.create({
        data: {
          clerkId: u.clerkId,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          fullName: u.fullName,
          phoneNumber: u.phone,
        },
      });
    }
    createdUsers[u.email] = dbUser.id;

    // Ensure all assigned roles exist
    for (const role of u.roles) {
      await prisma.userRole.upsert({
        where: { userId_role: { userId: dbUser.id, role } },
        update: {},
        create: { userId: dbUser.id, role },
      });
    }

    // Student profile + selected subjects
    const profile = await prisma.studentProfile.upsert({
      where: { userId: dbUser.id },
      update: {
        examLevelId: u.examLevelId,
        examYear: u.examYear,
        onboardingCompleted: true,
        learningGoals: [
          "Prepare for upcoming O/A Level examinations",
          "Strengthen specific weak subjects",
        ],
      },
      create: {
        userId: dbUser.id,
        examLevelId: u.examLevelId,
        examYear: u.examYear,
        onboardingCompleted: true,
        learningGoals: [
          "Prepare for upcoming O/A Level examinations",
          "Strengthen specific weak subjects",
        ],
      },
    });

    for (const subjectId of u.subjects) {
      await prisma.studentSubject.upsert({
        where: {
          studentProfileId_subjectId: {
            studentProfileId: profile.id,
            subjectId,
          },
        },
        update: {},
        create: {
          studentProfileId: profile.id,
          subjectId,
        },
      });
    }

    // Teacher profile for teachers/admin
    if (u.roles.includes(RoleType.TEACHER)) {
      const teacherProfile = await prisma.teacherProfile.upsert({
        where: { userId: dbUser.id },
        update: {},
        create: {
          userId: dbUser.id,
          bio: "Cameroon GCE educator contributing syllabus-aligned practice questions.",
          qualifications: "DIPES II",
        },
      });
      for (const subjectId of u.subjects.slice(0, 2)) {
        await prisma.teacherSubject.upsert({
          where: {
            teacherProfileId_subjectId: {
              teacherProfileId: teacherProfile.id,
              subjectId,
            },
          },
          update: {},
          create: { teacherProfileId: teacherProfile.id, subjectId },
        });
      }
    }

    // Active Subscription + Sample Payment (if paid plan)
    const existingSub = await prisma.subscription.findFirst({
      where: { userId: dbUser.id, status: SubscriptionStatus.ACTIVE },
    });
    if (!existingSub) {
      const plan =
        u.planId === premiumAnnual.id
          ? premiumAnnual
          : u.planId === premiumQuarterly.id
            ? premiumQuarterly
            : u.planId === premiumMonthly.id
              ? premiumMonthly
              : freePlan;

      const sub = await prisma.subscription.create({
        data: {
          userId: dbUser.id,
          planId: plan.id,
          status: SubscriptionStatus.ACTIVE,
          expiresAt: plan.durationDays
            ? new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000)
            : null,
        },
      });

      if (Number(plan.priceXaf) > 0) {
        await prisma.payment.upsert({
          where: { internalReference: `SEED-PAY-${dbUser.id.slice(-6)}` },
          update: {},
          create: {
            userId: dbUser.id,
            planId: plan.id,
            subscriptionId: sub.id,
            amountXaf: plan.priceXaf,
            currency: "XAF",
            provider: PaymentProvider.CAMPAY,
            method: u.paymentMethod,
            phoneNumber: u.phone,
            internalReference: `SEED-PAY-${dbUser.id.slice(-6)}`,
            providerReference: `CAMPAY-SAMPLE-${dbUser.id.slice(-6)}`,
            status: PaymentStatus.SUCCESSFUL,
            completedAt: new Date(),
          },
        });
      }
    }

    // Welcome Notification
    const existingNotif = await prisma.notification.findFirst({
      where: { userId: dbUser.id },
    });
    if (!existingNotif) {
      await prisma.notification.create({
        data: {
          userId: dbUser.id,
          type: NotificationType.ANNOUNCEMENT,
          title: "Welcome to GCE Success!",
          body: "Your O/A Level study workspace is ready. Start practising by topic or explore mock examinations.",
          linkUrl: "/practice",
        },
      });
    }
  }

  const adminId = createdUsers["vanettijunior@gmail.com"];

  // 6. Clearly Labeled Sample Questions + Separate AnswerKeys
  const existingQuestions = await prisma.question.count({ where: { isSample: true } });
  const sampleQuestionIds: string[] = [];

  if (existingQuestions === 0) {
    const sampleQuestions = [
      {
        examLevelId: oLevel.id,
        subjectId: oSubjectMap["mathematics"],
        topicId: topicMap["algebra"],
        difficulty: DifficultyLevel.EASY,
        statementMd: "**[Sample Question]** Solve for $x$ in the equation $3x - 7 = 11$.",
        options: ["$x = 4$", "$x = 6$", "$x = 18$", "$x = 3$"],
        correctIndex: 1,
        explanationMd: "Add $7$ to both sides: $3x = 18$. Divide by $3$: $x = 6$.",
      },
      {
        examLevelId: oLevel.id,
        subjectId: oSubjectMap["mathematics"],
        topicId: topicMap["geometry"],
        difficulty: DifficultyLevel.MEDIUM,
        statementMd: "**[Sample Question]** Find the area of a triangle with base $12\\text{ cm}$ and perpendicular height $5\\text{ cm}$.",
        options: ["$60\\text{ cm}^2$", "$30\\text{ cm}^2$", "$17\\text{ cm}^2$", "$34\\text{ cm}^2$"],
        correctIndex: 1,
        explanationMd: "$\\text{Area} = \\frac{1}{2} \\times b \\times h = \\frac{1}{2} \\times 12 \\times 5 = 30\\text{ cm}^2$.",
      },
      {
        examLevelId: oLevel.id,
        subjectId: oSubjectMap["physics"],
        topicId: topicMap["mechanics"],
        difficulty: DifficultyLevel.MEDIUM,
        statementMd: "**[Sample Question]** A car accelerates uniformly from rest to $20\\text{ m/s}$ in $4\\text{ s}$. What is its acceleration?",
        options: ["$5\\text{ m/s}^2$", "$80\\text{ m/s}^2$", "$16\\text{ m/s}^2$", "$0.2\\text{ m/s}^2$"],
        correctIndex: 0,
        explanationMd: "$a = \\frac{v - u}{t} = \\frac{20 - 0}{4} = 5\\text{ m/s}^2$.",
      },
      {
        examLevelId: aLevel.id,
        subjectId: aSubjectMap["mathematics"],
        topicId: topicMap["calculus"],
        difficulty: DifficultyLevel.HARD,
        statementMd: "**[Sample Question]** Differentiate $y = 4x^3 - 2x + 7$ with respect to $x$.",
        options: ["$12x^2 - 2$", "$12x^3 - 2$", "$4x^2 - 2$", "$12x^2 + 7$"],
        correctIndex: 0,
        explanationMd: "Using the power rule: $\\frac{dy}{dx} = 3(4x^2) - 2 = 12x^2 - 2$.",
      },
    ];

    const labels = ["A", "B", "C", "D"];
    for (const q of sampleQuestions) {
      const createdQ = await prisma.question.create({
        data: {
          examLevelId: q.examLevelId,
          subjectId: q.subjectId,
          topicId: q.topicId,
          authorId: adminId,
          type: QuestionType.MCQ,
          difficulty: q.difficulty,
          marks: 2,
          statementMd: q.statementMd,
          source: "GCE Success Original Sample",
          isSample: true,
          status: ContentStatus.PUBLISHED,
          options: {
            create: q.options.map((contentMd, idx) => ({
              label: labels[idx],
              contentMd,
              sortOrder: idx + 1,
            })),
          },
        },
        include: { options: true },
      });

      sampleQuestionIds.push(createdQ.id);
      const correctOption = createdQ.options[q.correctIndex];
      if (correctOption) {
        await prisma.answerKey.create({
          data: {
            questionId: createdQ.id,
            correctOptionId: correctOption.id,
            explanationMd: q.explanationMd,
          },
        });
      }
    }
  } else {
    const existing = await prisma.question.findMany({
      where: { isSample: true },
      select: { id: true },
      take: 10,
    });
    sampleQuestionIds.push(...existing.map((q) => q.id));
  }

  // 7. Sample Past Papers, Resources & Mock Exam
  const existingPapers = await prisma.pastPaper.count();
  if (existingPapers === 0) {
    await prisma.pastPaper.createMany({
      data: [
        {
          examLevelId: oLevel.id,
          subjectId: oSubjectMap["mathematics"],
          uploadedById: adminId,
          title: "[Sample] O Level Mathematics Practice Paper 1",
          year: 2025,
          paperNumber: "Paper 1",
          durationMinutes: 90,
          totalMarks: 50,
          source: "GCE Success Sample Archive",
          isSample: true,
          status: ContentStatus.PUBLISHED,
        },
        {
          examLevelId: aLevel.id,
          subjectId: aSubjectMap["physics"],
          uploadedById: adminId,
          title: "[Sample] A Level Physics Waves & Mechanics Paper",
          year: 2025,
          paperNumber: "Paper 2",
          durationMinutes: 120,
          totalMarks: 100,
          source: "GCE Success Sample Archive",
          isSample: true,
          status: ContentStatus.PUBLISHED,
        },
      ],
    });
  }

  const existingResources = await prisma.learningResource.count();
  if (existingResources === 0) {
    await prisma.learningResource.createMany({
      data: [
        {
          subjectId: oSubjectMap["mathematics"],
          topicId: topicMap["algebra"],
          authorId: adminId,
          title: "[Sample] Algebra Formula & Factorisation Sheet",
          description: "Quick reference for linear equations, quadratics, and algebraic identities.",
          type: ResourceType.FORMULA_SHEET,
          isSample: true,
          status: ContentStatus.PUBLISHED,
        },
        {
          subjectId: aSubjectMap["mathematics"],
          topicId: topicMap["calculus"],
          authorId: adminId,
          title: "[Sample] Differentiation & Integration Summary Notes",
          description: "Standard derivatives, chain rule, product rule, and definite integrals.",
          type: ResourceType.SUMMARY,
          isPremium: true,
          isSample: true,
          status: ContentStatus.PUBLISHED,
        },
      ],
    });
  }

  let sampleMock = await prisma.mockExam.findFirst({ where: { isSample: true } });
  if (!sampleMock && sampleQuestionIds.length > 0) {
    sampleMock = await prisma.mockExam.create({
      data: {
        examLevelId: aLevel.id,
        subjectId: aSubjectMap["mathematics"],
        title: "[Sample] GCE Mathematics Readiness Mock Exam",
        description: "Timed sample mock examination to test the exam engine and analytics.",
        durationMinutes: 45,
        totalMarks: sampleQuestionIds.length * 2,
        isSample: true,
        status: ContentStatus.PUBLISHED,
        questions: {
          create: sampleQuestionIds.map((qId, idx) => ({
            questionId: qId,
            sortOrder: idx + 1,
            marks: 2,
          })),
        },
      },
    });
  }

  // 8. Seed Practice Sessions, Performance Records & Mock Attempts for all seeded users (populates charts!)
  const sampleStatsByUser: Record<
    string,
    {
      sessions: { subjectId: string; pct: number; qs: number }[];
      perf: { subjectId: string; topicId: string; attempted: number; correct: number }[];
      mockPct: number;
    }
  > = {
    "vanettijunior@gmail.com": {
      sessions: [
        { subjectId: aSubjectMap["mathematics"], pct: 68, qs: 10 },
        { subjectId: aSubjectMap["physics"], pct: 74, qs: 12 },
        { subjectId: aSubjectMap["chemistry"], pct: 81, qs: 15 },
        { subjectId: aSubjectMap["computer-science"], pct: 88, qs: 14 },
        { subjectId: aSubjectMap["mathematics"], pct: 91, qs: 16 },
      ],
      perf: [
        { subjectId: aSubjectMap["mathematics"], topicId: topicMap["calculus"], attempted: 26, correct: 22 },
        { subjectId: aSubjectMap["physics"], topicId: topicMap["waves-optics"], attempted: 20, correct: 15 },
        { subjectId: oSubjectMap["mathematics"], topicId: topicMap["trigonometry"], attempted: 18, correct: 9 },
        { subjectId: oSubjectMap["physics"], topicId: topicMap["electricity"], attempted: 16, correct: 8 },
        { subjectId: oSubjectMap["computer-science"], topicId: topicMap["algorithms"], attempted: 22, correct: 19 },
      ],
      mockPct: 84,
    },
    "amina.tchoupo@student.gcesuccess.cm": {
      sessions: [
        { subjectId: oSubjectMap["mathematics"], pct: 52, qs: 10 },
        { subjectId: oSubjectMap["biology"], pct: 70, qs: 10 },
        { subjectId: oSubjectMap["chemistry"], pct: 64, qs: 12 },
        { subjectId: oSubjectMap["mathematics"], pct: 78, qs: 15 },
      ],
      perf: [
        { subjectId: oSubjectMap["mathematics"], topicId: topicMap["algebra"], attempted: 20, correct: 15 },
        { subjectId: oSubjectMap["biology"], topicId: topicMap["cell-biology"], attempted: 18, correct: 13 },
        { subjectId: oSubjectMap["chemistry"], topicId: topicMap["atomic-structure"], attempted: 15, correct: 10 },
        { subjectId: oSubjectMap["physics"], topicId: topicMap["mechanics"], attempted: 14, correct: 6 },
      ],
      mockPct: 72,
    },
    "kevin.fomunyoh@student.gcesuccess.cm": {
      sessions: [
        { subjectId: aSubjectMap["mathematics"], pct: 60, qs: 10 },
        { subjectId: aSubjectMap["physics"], pct: 66, qs: 12 },
        { subjectId: aSubjectMap["computer-science"], pct: 85, qs: 15 },
      ],
      perf: [
        { subjectId: aSubjectMap["mathematics"], topicId: topicMap["calculus"], attempted: 20, correct: 12 },
        { subjectId: aSubjectMap["physics"], topicId: topicMap["waves-optics"], attempted: 16, correct: 11 },
      ],
      mockPct: 76,
    },
    "claire.mbarga@student.gcesuccess.cm": {
      sessions: [
        { subjectId: oSubjectMap["mathematics"], pct: 48, qs: 10 },
        { subjectId: oSubjectMap["mathematics"], pct: 62, qs: 12 },
      ],
      perf: [
        { subjectId: oSubjectMap["mathematics"], topicId: topicMap["algebra"], attempted: 15, correct: 9 },
        { subjectId: oSubjectMap["mathematics"], topicId: topicMap["geometry"], attempted: 12, correct: 6 },
      ],
      mockPct: 58,
    },
  };

  for (const [email, stats] of Object.entries(sampleStatsByUser)) {
    const userId = createdUsers[email];
    if (!userId) continue;

    const existingSessions = await prisma.practiceSession.count({ where: { userId } });
    if (existingSessions === 0) {
      for (const [idx, s] of stats.sessions.entries()) {
        const completedAt = new Date(Date.now() - (stats.sessions.length - idx) * 86400000);
        await prisma.practiceSession.create({
          data: {
            userId,
            subjectId: s.subjectId,
            mode: PracticeMode.BY_SUBJECT,
            status: PracticeStatus.COMPLETED,
            questionCount: s.qs,
            totalMarks: s.qs * 2,
            marksObtained: Math.round(((s.pct / 100) * s.qs * 2) * 100) / 100,
            percentage: s.pct,
            startedAt: completedAt,
            completedAt,
          },
        });
      }
    }

    for (const p of stats.perf) {
      const accuracy = Math.round((p.correct / p.attempted) * 10000) / 100;
      await prisma.performanceRecord.upsert({
        where: {
          userId_subjectId_topicId: {
            userId,
            subjectId: p.subjectId,
            topicId: p.topicId,
          },
        },
        update: {
          questionsAttempted: p.attempted,
          questionsCorrect: p.correct,
          totalMarksPossible: p.attempted * 2,
          totalMarksEarned: p.correct * 2,
          accuracyPercent: accuracy,
        },
        create: {
          userId,
          subjectId: p.subjectId,
          topicId: p.topicId,
          questionsAttempted: p.attempted,
          questionsCorrect: p.correct,
          totalMarksPossible: p.attempted * 2,
          totalMarksEarned: p.correct * 2,
          accuracyPercent: accuracy,
        },
      });
    }

    if (sampleMock) {
      const existingAttempt = await prisma.examAttempt.findFirst({ where: { userId } });
      if (!existingAttempt) {
        const now = new Date();
        await prisma.examAttempt.create({
          data: {
            mockExamId: sampleMock.id,
            userId,
            attemptNumber: 1,
            status: ExamAttemptStatus.GRADED,
            startedAt: new Date(now.getTime() - 45 * 60000),
            expiresAt: now,
            submittedAt: new Date(now.getTime() - 5 * 60000),
            totalMarks: sampleMock.totalMarks,
            marksObtained:
              Math.round(((stats.mockPct / 100) * Number(sampleMock.totalMarks)) * 100) / 100,
            percentage: stats.mockPct,
          },
        });
      }
    }
  }

  console.log("Seed completed successfully! vanettijunior@gmail.com is configured as ADMIN.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

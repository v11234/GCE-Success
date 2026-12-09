# GCE Success — Database Design

GCE Success uses PostgreSQL with Prisma ORM (`prisma/schema.prisma`).

## Core Entity Groups

1. **Users & Multi-Role RBAC:** `User`, `UserRole`, `RolePermission`, `StudentProfile`, `TeacherProfile`, `TeacherSubject`.
   - Self-signup defaults to `STUDENT`. Elevated roles (`TEACHER`, `CONTENT_MANAGER`, `ADMIN`) are assigned by an `ADMIN` and logged in `AuditLog`.
2. **Academic Structure:** `ExamLevel`, `Subject`, `StudentSubject`, `SyllabusVersion`, `Topic` (self-referential `parentId` for Topic → Subtopic), `LearningResource`.
3. **Past Papers & Question Bank:** `PastPaper`, `PaperQuestion`, `Question` (7 types including `STRUCTURED`), `QuestionOption`, `QuestionSubpart`, `AnswerKey` (strictly isolated), `QuestionVersion`, `ContentReview`.
4. **Practice & Performance:** `PracticeSession`, `PracticeResponse`, `PerformanceRecord`.
5. **Mock Examinations:** `MockExam`, `MockExamQuestion`, `ExamAttempt`, `ExamAttemptSnapshot`, `ExamResponse`.
6. **AI Tutor:** `AIConversation`, `AIMessage`, `AIUsage`.
7. **Subscriptions & Payments:** `SubscriptionPlan`, `SubscriptionEntitlement`, `Subscription`, `Payment` (XAF `Decimal`), `PaymentWebhookEvent` (unique `externalEventId` for idempotency), `PaymentRefund`.
8. **Notifications & Ops:** `Notification`, `NotificationPreference`, `AuditLog`, `PlatformSetting`.

## Integrity & Indexing Rules

- Financial amounts (`priceXaf`, `amountXaf`) and question/exam marks use PostgreSQL `Decimal`.
- `Payment.providerReference` and `PaymentWebhookEvent.externalEventId` are `unique` to prevent duplicate payment processing and duplicate subscription activation.
- All sample seed records carry `isSample: true` to strictly distinguish synthetic test data from verified educational content.

"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Sparkles,
  Target,
  UserCheck,
} from "lucide-react";
import { completeOnboardingAction } from "@/modules/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface OnboardingLevelOption {
  id: string;
  code: string;
  name: string;
  shortName: string;
  description: string | null;
  subjects: {
    id: string;
    code: string;
    name: string;
  }[];
}

interface OnboardingWizardProps {
  levels: OnboardingLevelOption[];
  initialFullName: string;
  initialExamLevelId?: string | null;
  initialExamYear?: number | null;
  initialSubjectIds?: string[];
  initialGoals?: string[];
  dbUnavailable?: boolean;
}

const GOAL_OPTIONS = [
  "Improve overall GCE examination performance",
  "Prepare for upcoming O/A Level examinations",
  "Strengthen specific weak subjects",
  "Practise past examination questions regularly",
  "Build speed and confidence with timed mock exams",
];

const EXAM_YEARS = [2026, 2027, 2028, 2029, 2030];

const STEP_LABELS = [
  "Welcome",
  "Exam Level",
  "Exam Year",
  "Subjects",
  "Goals",
  "Profile",
];

export function OnboardingWizard({
  levels,
  initialFullName,
  initialExamLevelId,
  initialExamYear,
  initialSubjectIds = [],
  initialGoals = [],
  dbUnavailable = false,
}: OnboardingWizardProps) {
  const [step, setStep] = React.useState(0);
  const [examLevelId, setExamLevelId] = React.useState(
    initialExamLevelId ?? levels[0]?.id ?? "",
  );
  const [examYear, setExamYear] = React.useState<number>(
    initialExamYear ?? 2027,
  );
  const [subjectIds, setSubjectIds] = React.useState<string[]>(initialSubjectIds);
  const [learningGoals, setLearningGoals] = React.useState<string[]>(
    initialGoals.length > 0 ? initialGoals : [GOAL_OPTIONS[0]],
  );
  const [fullName, setFullName] = React.useState(initialFullName);
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const selectedLevel = levels.find((l) => l.id === examLevelId);
  const availableSubjects = selectedLevel?.subjects ?? [];

  function handleSelectLevel(id: string) {
    if (id !== examLevelId) {
      setExamLevelId(id);
      setSubjectIds([]);
    }
  }

  function toggleSubject(id: string) {
    setSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function toggleGoal(goal: string) {
    setLearningGoals((prev) =>
      prev.includes(goal)
        ? prev.filter((item) => item !== goal)
        : [...prev, goal],
    );
  }

  function handleNext() {
    setError(null);
    if (step === 1 && !examLevelId) {
      setError("Please choose your GCE examination level.");
      return;
    }
    if (step === 3 && subjectIds.length === 0) {
      setError("Please select at least one subject to continue.");
      return;
    }
    if (step === 4 && learningGoals.length === 0) {
      setError("Please select at least one learning goal.");
      return;
    }
    setStep((s) => Math.min(s + 1, STEP_LABELS.length - 1));
  }

  function handleSubmit() {
    setError(null);
    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    startTransition(async () => {
      const result = await completeOnboardingAction({
        fullName: fullName.trim(),
        examLevelId,
        examYear,
        subjectIds,
        learningGoals,
      });
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  const progress = Math.round(((step + 1) / STEP_LABELS.length) * 100);

  return (
    <div className="mx-auto w-full max-w-3xl py-4">
      {dbUnavailable && (
        <div className="mb-6 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm text-foreground">
          <strong>Database Setup Needed:</strong> PostgreSQL is not connected or
          seeded yet. Add{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">DATABASE_URL</code>{" "}
          and{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">DIRECT_URL</code>{" "}
          to <code className="rounded bg-muted px-1 py-0.5 text-xs">.env</code>,
          then run{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">
            pnpm db:migrate &amp;&amp; pnpm db:seed
          </code>
          .
        </div>
      )}

      {/* Progress Header */}
      <div className="mb-6 space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>
            Step {step + 1} of {STEP_LABELS.length}: {STEP_LABELS[step]}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <Card className="shadow-sm">
        {/* Step 0: Welcome */}
        {step === 0 && (
          <>
            <CardHeader>
              <Badge className="mb-2 w-fit">
                <Sparkles className="h-3.5 w-3.5" />
                Welcome to GCE Success
              </Badge>
              <CardTitle className="text-2xl">
                Let&apos;s personalize your GCE preparation
              </CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                In less than a minute, we&apos;ll configure your examination
                level, subjects, and study goals so your dashboard, practice
                sessions, and AI tutor match your exact Cameroon GCE syllabus.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  {
                    icon: GraduationCap,
                    title: "O & A Level Ready",
                    desc: "Subjects filtered to your exact GCE level.",
                  },
                  {
                    icon: BookOpen,
                    title: "Targeted Practice",
                    desc: "Topic-level questions and past papers.",
                  },
                  {
                    icon: Target,
                    title: "Real Progress",
                    desc: "Track accuracy and strengthen weak topics.",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-xl border border-border bg-muted/40 p-4"
                    >
                      <Icon className="h-5 w-5 text-primary" />
                      <h3 className="mt-2.5 text-sm font-semibold text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </>
        )}

        {/* Step 1: Examination Level */}
        {step === 1 && (
          <>
            <CardHeader>
              <CardTitle className="text-xl">
                Select your GCE Examination Level
              </CardTitle>
              <CardDescription>
                Choose the examination level you are preparing for. You can
                update this anytime in Settings.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {levels.map((level) => {
                const selected = level.id === examLevelId;
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => handleSelectLevel(level.id)}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-5 text-left transition-all cursor-pointer",
                      selected
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                        : "border-border bg-card hover:border-primary/40",
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Badge variant={selected ? "default" : "outline"}>
                        {level.shortName}
                      </Badge>
                      {selected && (
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-foreground">
                      {level.name}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                      {level.description ??
                        `Prepare for ${level.name} subjects and past papers.`}
                    </p>
                    <p className="mt-3 text-xs font-medium text-primary">
                      {level.subjects.length} subjects available
                    </p>
                  </button>
                );
              })}
            </CardContent>
          </>
        )}

        {/* Step 2: Examination Year */}
        {step === 2 && (
          <>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Calendar className="h-5 w-5 text-primary" />
                Target Examination Year
              </CardTitle>
              <CardDescription>
                When do you plan to sit your Cameroon GCE examinations?
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {EXAM_YEARS.map((year) => {
                const selected = examYear === year;
                return (
                  <button
                    key={year}
                    type="button"
                    onClick={() => setExamYear(year)}
                    className={cn(
                      "rounded-xl border py-4 text-center text-base font-semibold transition-all cursor-pointer",
                      selected
                        ? "border-primary bg-primary text-white shadow-sm"
                        : "border-border bg-card text-foreground hover:border-primary/40",
                    )}
                  >
                    {year}
                  </button>
                );
              })}
            </CardContent>
          </>
        )}

        {/* Step 3: Subject Selection */}
        {step === 3 && (
          <>
            <CardHeader>
              <CardTitle className="text-xl">
                Choose your {selectedLevel?.shortName ?? "GCE"} subjects
              </CardTitle>
              <CardDescription>
                Select all subjects you are preparing for ({subjectIds.length}{" "}
                selected).
              </CardDescription>
            </CardHeader>
            <CardContent>
              {availableSubjects.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No subjects found for this level yet. Run{" "}
                  <code className="rounded bg-muted px-1 py-0.5 text-xs">
                    pnpm db:seed
                  </code>{" "}
                  or add subjects in the Admin dashboard.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {availableSubjects.map((subject) => {
                    const selected = subjectIds.includes(subject.id);
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => toggleSubject(subject.id)}
                        className={cn(
                          "flex items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all cursor-pointer",
                          selected
                            ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                            : "border-border bg-card hover:border-primary/40",
                        )}
                      >
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {subject.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Code: {subject.code}
                          </p>
                        </div>
                        <CheckCircle2
                          className={cn(
                            "h-5 w-5 transition-colors",
                            selected ? "text-primary" : "text-muted-foreground/30",
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </>
        )}

        {/* Step 4: Learning Goals */}
        {step === 4 && (
          <>
            <CardHeader>
              <CardTitle className="text-xl">
                What are your main learning goals?
              </CardTitle>
              <CardDescription>
                Select one or more goals to help tailor your study
                recommendations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {GOAL_OPTIONS.map((goal) => {
                const selected = learningGoals.includes(goal);
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => toggleGoal(goal)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-all cursor-pointer",
                      selected
                        ? "border-primary bg-primary/5 text-foreground ring-1 ring-primary/30"
                        : "border-border bg-card text-foreground hover:border-primary/40",
                    )}
                  >
                    <span>{goal}</span>
                    <CheckCircle2
                      className={cn(
                        "h-5 w-5 shrink-0",
                        selected ? "text-primary" : "text-muted-foreground/30",
                      )}
                    />
                  </button>
                );
              })}
            </CardContent>
          </>
        )}

        {/* Step 5: Complete Profile */}
        {step === 5 && (
          <>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <UserCheck className="h-5 w-5 text-primary" />
                Review &amp; Complete Profile
              </CardTitle>
              <CardDescription>
                Confirm your name and academic preferences before launching your
                dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <label
                  htmlFor="fullName"
                  className="mb-1.5 block text-sm font-medium text-foreground"
                >
                  Full Name
                </label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                />
              </div>

              <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Examination Level</span>
                  <span className="font-medium text-foreground">
                    {selectedLevel?.name ?? "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Target Year</span>
                  <span className="font-medium text-foreground">{examYear}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Selected Subjects</span>
                  <span className="font-medium text-foreground">
                    {subjectIds.length} subject(s)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Learning Goals</span>
                  <span className="font-medium text-foreground">
                    {learningGoals.length} goal(s)
                  </span>
                </div>
              </div>
            </CardContent>
          </>
        )}

        {error && (
          <div className="mx-6 mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <CardFooter className="flex items-center justify-between border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            disabled={step === 0 || isPending}
            onClick={() => {
              setError(null);
              setStep((s) => Math.max(0, s - 1));
            }}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          {step < STEP_LABELS.length - 1 ? (
            <Button type="button" onClick={handleNext}>
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" disabled={isPending} onClick={handleSubmit}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Profile...
                </>
              ) : (
                <>
                  Launch Dashboard
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

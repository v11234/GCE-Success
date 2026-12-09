"use client";

import * as React from "react";
import { toast } from "react-toastify";
import { ArrowRight, Bot, Clock, Loader2, Play, Sparkles } from "lucide-react";
import {
  generateAiPracticeExamAction,
  startPracticeSessionAction,
} from "@/modules/practice/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface PracticeSubjectOption {
  id: string;
  name: string;
  code: string;
  levelShort: string;
  questionCount: number;
  pastPaperCount: number;
}

interface PracticeConfiguratorProps {
  subjects: PracticeSubjectOption[];
  totalPublished: number;
  geminiConfigured: boolean;
}

export function PracticeConfigurator({
  subjects,
  totalPublished,
  geminiConfigured,
}: PracticeConfiguratorProps) {
  const [tab, setTab] = React.useState<"ai" | "bank">("ai");

  // AI Timed GCE Exam state
  const [aiSubjectId, setAiSubjectId] = React.useState(subjects[0]?.id ?? "");
  const [aiDifficulty, setAiDifficulty] = React.useState<
    "EASY" | "MEDIUM" | "HARD"
  >("MEDIUM");
  const [aiDuration, setAiDuration] = React.useState(30);
  const [mcqCount, setMcqCount] = React.useState(5);
  const [structuredCount, setStructuredCount] = React.useState(2);

  // Question Bank state
  const [bankMode, setBankMode] = React.useState<
    "BY_SUBJECT" | "RANDOM" | "BY_DIFFICULTY" | "WEAK_TOPIC"
  >("RANDOM");
  const [bankSubjectId, setBankSubjectId] = React.useState("");
  const [bankDifficulty, setBankDifficulty] = React.useState<
    "" | "EASY" | "MEDIUM" | "HARD"
  >("");
  const [bankCount, setBankCount] = React.useState(5);
  const [bankDuration, setBankDuration] = React.useState(20);

  const [isPending, startTransition] = React.useTransition();

  const selectedAiSubject = subjects.find((s) => s.id === aiSubjectId);

  function handleGenerateAiExam(e: React.FormEvent) {
    e.preventDefault();
    if (!aiSubjectId) {
      toast.error("Please select a subject first.");
      return;
    }
    toast.info(
      "AI is studying uploaded past papers & GCE syllabus to build your timed exam...",
    );
    startTransition(async () => {
      const res = await generateAiPracticeExamAction({
        subjectId: aiSubjectId,
        difficulty: aiDifficulty,
        durationMinutes: aiDuration,
        mcqCount,
        structuredCount,
      });
      if (res?.error) {
        toast.error(res.error);
      }
    });
  }

  function handleStartBank(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await startPracticeSessionAction({
        mode: bankMode,
        subjectId: bankSubjectId || undefined,
        difficulty: bankDifficulty || undefined,
        questionCount: bankCount,
        durationMinutes: bankDuration,
      });
      if (res?.error) {
        toast.error(res.error);
      }
    });
  }

  return (
    <Card className="border-primary/30 shadow-sm">
      <CardHeader className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5 text-primary" />
              Timed GCE Practice Examination
            </CardTitle>
            <CardDescription>
              Practise under real exam timing with both Section A (MCQ) and
              Section B (Structured) questions.
            </CardDescription>
          </div>

          <div className="inline-flex rounded-xl border border-border bg-muted p-1">
            <button
              type="button"
              onClick={() => setTab("ai")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                tab === "ai"
                  ? "bg-primary text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI GCE Exam (MCQ + Structured)
            </button>
            <button
              type="button"
              onClick={() => setTab("bank")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                tab === "bank"
                  ? "bg-primary text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Play className="h-3.5 w-3.5" />
              Question Bank ({totalPublished})
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {tab === "ai" ? (
          <form onSubmit={handleGenerateAiExam} className="space-y-5">
            <div className="rounded-xl border border-primary/20 bg-primary/[0.04] p-3.5 text-xs text-foreground flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-primary shrink-0" />
                <span>
                  Gemini studies uploaded{" "}
                  <strong>{selectedAiSubject?.name ?? "subject"}</strong> past
                  papers ({selectedAiSubject?.pastPaperCount ?? 0} uploaded) and
                  Cameroon GCE syllabus standards to generate a timed MCQ +
                  Structured exam.
                </span>
              </span>
              <Badge variant={geminiConfigured ? "success" : "warning"}>
                {geminiConfigured ? "Gemini Ready" : "GEMINI_API_KEY Needed"}
              </Badge>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  GCE Subject *
                </label>
                <select
                  value={aiSubjectId}
                  onChange={(e) => setAiSubjectId(e.target.value)}
                  required
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.levelShort} — {s.name} ({s.code})
                      {s.pastPaperCount > 0
                        ? ` · ${s.pastPaperCount} past paper(s)`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Section A: MCQs
                </label>
                <select
                  value={mcqCount}
                  onChange={(e) => setMcqCount(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  {[3, 5, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} MCQs
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Section B: Structured
                </label>
                <select
                  value={structuredCount}
                  onChange={(e) => setStructuredCount(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {n} Structured
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Exam Timer
                </label>
                <select
                  value={aiDuration}
                  onChange={(e) => setAiDuration(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  {[15, 30, 45, 60, 90].map((m) => (
                    <option key={m} value={m}>
                      {m} minutes
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium text-muted-foreground">
                  Difficulty:
                </span>
                {(["EASY", "MEDIUM", "HARD"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setAiDifficulty(lvl)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      aiDifficulty === lvl
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isPending || !geminiConfigured || subjects.length === 0}
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating GCE Exam...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate &amp; Start Timed Exam
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleStartBank} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Practice Mode
                </label>
                <select
                  value={bankMode}
                  onChange={(e) =>
                    setBankMode(
                      e.target.value as
                        | "BY_SUBJECT"
                        | "RANDOM"
                        | "BY_DIFFICULTY"
                        | "WEAK_TOPIC",
                    )
                  }
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="RANDOM">Random Mixed</option>
                  <option value="BY_SUBJECT">By Subject</option>
                  <option value="BY_DIFFICULTY">By Difficulty</option>
                  <option value="WEAK_TOPIC">Weak Topics</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Subject
                </label>
                <select
                  value={bankSubjectId}
                  onChange={(e) => setBankSubjectId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="">All Subjects ({totalPublished} Qs)</option>
                  {subjects
                    .filter((s) => s.questionCount > 0)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.levelShort} — {s.name} ({s.questionCount} Qs)
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Difficulty
                </label>
                <select
                  value={bankDifficulty}
                  onChange={(e) =>
                    setBankDifficulty(
                      e.target.value as "" | "EASY" | "MEDIUM" | "HARD",
                    )
                  }
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="">All Difficulties</option>
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Questions
                </label>
                <select
                  value={bankCount}
                  onChange={(e) => setBankCount(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  {[3, 5, 10, 15, 20].map((n) => (
                    <option key={n} value={n}>
                      {n} Questions
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Timer
                </label>
                <select
                  value={bankDuration}
                  onChange={(e) => setBankDuration(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  {[10, 20, 30, 45, 60].map((m) => (
                    <option key={m} value={m}>
                      {m} minutes
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="lg"
                disabled={isPending || totalPublished === 0}
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Starting...
                  </>
                ) : (
                  <>
                    Start Question Bank Practice
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

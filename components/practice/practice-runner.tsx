"use client";

import * as React from "react";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
} from "lucide-react";
import { submitPracticeSessionAction } from "@/modules/practice/actions";
import { MarkdownMath } from "@/components/shared/markdown-math";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface PracticeQuestionItem {
  id: string;
  type: string;
  difficulty: string;
  marks: number;
  statementMd: string;
  subjectName: string;
  topicName: string | null;
  options: { id: string; label: string; contentMd: string }[];
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PracticeRunner({
  sessionId,
  questions,
  expiresAtIso,
}: {
  sessionId: string;
  questions: PracticeQuestionItem[];
  expiresAtIso?: string | null;
}) {
  const [index, setIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [remainingSecs, setRemainingSecs] = React.useState<number | null>(() =>
    expiresAtIso
      ? Math.max(
          0,
          Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000),
        )
      : null,
  );
  const [isPending, startTransition] = React.useTransition();
  const autoSubmittedRef = React.useRef(false);
  const answersRef = React.useRef(answers);

  React.useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Countdown timer synced to server expiresAt; auto-submits at 00:00
  React.useEffect(() => {
    if (!expiresAtIso) return;
    const deadline = new Date(expiresAtIso).getTime();
    const timer = setInterval(() => {
      const secs = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
      setRemainingSecs(secs);
      if (secs <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        toast.info("Time is up! Submitting your practice exam automatically...");
        startTransition(async () => {
          const res = await submitPracticeSessionAction(
            sessionId,
            answersRef.current,
          );
          if (res?.error) {
            toast.error(res.error);
          }
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAtIso, sessionId]);

  const current = questions[index];
  const answeredCount = Object.values(answers).filter(
    (v) => v.trim() !== "",
  ).length;
  const progress = Math.round(((index + 1) / questions.length) * 100);

  const mcqIndices = questions
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => q.type !== "STRUCTURED" && q.type !== "ESSAY");
  const structuredIndices = questions
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => q.type === "STRUCTURED" || q.type === "ESSAY");

  function setAnswer(questionId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  function handleSubmit() {
    if (
      answeredCount < questions.length &&
      !window.confirm(
        `You answered ${answeredCount} of ${questions.length} questions. Submit now?`,
      )
    ) {
      return;
    }

    autoSubmittedRef.current = true;
    startTransition(async () => {
      const res = await submitPracticeSessionAction(sessionId, answers);
      if (res?.error) {
        toast.error(res.error);
      }
    });
  }

  if (!current) return null;

  const isStructured =
    current.type === "STRUCTURED" || current.type === "ESSAY";
  const isLowTime = remainingSecs !== null && remainingSecs < 180;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Timer & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Badge variant={isStructured ? "secondary" : "default"}>
              {isStructured
                ? "Section B — Structured Question"
                : "Section A — Multiple Choice"}
            </Badge>
            <span className="text-xs font-medium text-muted-foreground">
              Question {index + 1} of {questions.length}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {answeredCount} of {questions.length} answered ({progress}% through)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {remainingSecs !== null && (
            <Badge
              variant={isLowTime ? "warning" : "default"}
              className="font-mono text-sm px-3 py-1"
            >
              <Clock className="h-3.5 w-3.5" />
              {formatTimer(remainingSecs)}
            </Badge>
          )}
          <Button
            type="button"
            size="sm"
            variant="destructive"
            disabled={isPending}
            onClick={handleSubmit}
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                Submit Exam
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Sectioned Question Navigator */}
      <div className="space-y-2.5 rounded-xl border border-border bg-card/60 p-3.5">
        {mcqIndices.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Section A (MCQ):
            </span>
            {mcqIndices.map(({ q, i }) => {
              const isAnswered = Boolean(answers[q.id]?.trim());
              const isActive = i === index;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={cn(
                    "h-8 w-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                    isActive
                      ? "bg-primary text-white"
                      : isAnswered
                        ? "bg-success/15 text-success border border-success/30"
                        : "border border-border bg-card text-muted-foreground hover:bg-muted",
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        )}

        {structuredIndices.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Section B (Structured):
            </span>
            {structuredIndices.map(({ q, i }) => {
              const isAnswered = Boolean(answers[q.id]?.trim());
              const isActive = i === index;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={cn(
                    "h-8 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                    isActive
                      ? "bg-secondary text-white"
                      : isAnswered
                        ? "bg-success/15 text-success border border-success/30"
                        : "border border-border bg-card text-muted-foreground hover:bg-muted",
                  )}
                >
                  Q{i + 1}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Question Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{current.subjectName}</Badge>
            {current.topicName && (
              <Badge variant="outline">{current.topicName}</Badge>
            )}
            <Badge variant="outline">{current.difficulty}</Badge>
            <Badge>{current.marks} mark(s)</Badge>
          </div>
          <CardTitle className="pt-3 text-base font-medium leading-relaxed">
            <MarkdownMath content={current.statementMd} />
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-3">
          {(current.type === "MCQ" || current.type === "TRUE_FALSE") && (
            <div className="space-y-2.5">
              {current.options.map((opt) => {
                const selected = answers[current.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAnswer(current.id, opt.id)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm transition-all cursor-pointer",
                      selected
                        ? "border-primary bg-primary/10 font-medium text-foreground ring-1 ring-primary/30"
                        : "border-border bg-card text-foreground hover:border-primary/40",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                          selected
                            ? "bg-primary text-white"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {opt.label}
                      </span>
                      <MarkdownMath
                        content={opt.contentMd}
                        className="[&_p]:mb-0"
                      />
                    </span>
                    {selected && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {current.type === "NUMERICAL" && (
            <Input
              type="number"
              step="any"
              placeholder="Enter your numerical answer..."
              value={answers[current.id] ?? ""}
              onChange={(e) => setAnswer(current.id, e.target.value)}
            />
          )}

          {(current.type === "SHORT_ANSWER" ||
            current.type === "FILL_IN_THE_BLANK") && (
            <Input
              placeholder="Type your answer here..."
              value={answers[current.id] ?? ""}
              onChange={(e) => setAnswer(current.id, e.target.value)}
            />
          )}

          {isStructured && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Write out your working clearly by part — e.g. <strong>(a)</strong>,{" "}
                <strong>(b)</strong>, <strong>(c)</strong>. After submission,
                you&apos;ll receive the full marking scheme and provisional AI
                feedback.
              </p>
              <Textarea
                placeholder="(a) ...&#10;(b) ...&#10;(c) ..."
                className="min-h-[200px]"
                value={answers[current.id] ?? ""}
                onChange={(e) => setAnswer(current.id, e.target.value)}
              />
            </div>
          )}
        </CardContent>

        <CardFooter className="flex items-center justify-between border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            disabled={index === 0 || isPending}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          {index < questions.length - 1 ? (
            <Button
              type="button"
              onClick={() =>
                setIndex((i) => Math.min(questions.length - 1, i + 1))
              }
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" disabled={isPending} onClick={handleSubmit}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Grading &amp; Reviewing...
                </>
              ) : (
                <>
                  Submit Practice Exam
                  <Send className="h-4 w-4" />
                </>
              )}
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

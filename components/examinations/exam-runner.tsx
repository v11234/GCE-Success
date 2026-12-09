"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  Send,
  WifiOff,
} from "lucide-react";
import {
  saveExamAnswerAction,
  submitExamAttemptAction,
  type SnapshotQuestion,
} from "@/modules/examinations/actions";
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

interface ExamRunnerProps {
  attemptId: string;
  examTitle: string;
  expiresAtIso: string;
  questions: SnapshotQuestion[];
  initialAnswers: Record<string, string>;
  initialFlagged: Record<string, boolean>;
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

export function ExamRunner({
  attemptId,
  examTitle,
  expiresAtIso,
  questions,
  initialAnswers,
  initialFlagged,
}: ExamRunnerProps) {
  const [index, setIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, string>>(initialAnswers);
  const [flagged, setFlagged] = React.useState<Record<string, boolean>>(initialFlagged);
  const [saveState, setSaveState] = React.useState<"saved" | "saving" | "offline">("saved");
  const [remainingSecs, setRemainingSecs] = React.useState(() =>
    Math.max(0, Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000)),
  );
  const [isSubmitting, startSubmitTransition] = React.useTransition();
  const autoSubmittedRef = React.useRef(false);

  const current = questions[index];

  // Countdown synced to server deadline
  React.useEffect(() => {
    const deadline = new Date(expiresAtIso).getTime();
    const interval = setInterval(() => {
      const secs = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
      setRemainingSecs(secs);
      if (secs <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        startSubmitTransition(async () => {
          await submitExamAttemptAction(attemptId);
        });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [attemptId, expiresAtIso]);

  const persistAnswer = React.useCallback(
    async (questionId: string, answer: string, isFlagged?: boolean) => {
      setSaveState("saving");
      try {
        const res = await saveExamAnswerAction({
          attemptId,
          questionId,
          answer,
          flaggedForReview: isFlagged,
        });
        if (res.expired && !autoSubmittedRef.current) {
          autoSubmittedRef.current = true;
          await submitExamAttemptAction(attemptId);
          return;
        }
        setSaveState(res.ok ? "saved" : "offline");
      } catch {
        setSaveState("offline");
      }
    },
    [attemptId],
  );

  function handleAnswerChange(questionId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    void persistAnswer(questionId, value, flagged[questionId]);
  }

  function handleToggleFlag(questionId: string) {
    const next = !flagged[questionId];
    setFlagged((prev) => ({ ...prev, [questionId]: next }));
    void persistAnswer(questionId, answers[questionId] ?? "", next);
  }

  function handleManualSubmit() {
    if (!window.confirm("Submit your examination now? You cannot edit answers afterwards.")) {
      return;
    }
    autoSubmittedRef.current = true;
    startSubmitTransition(async () => {
      await submitExamAttemptAction(attemptId);
    });
  }

  if (!current) return null;

  const isLowTime = remainingSecs < 300;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Exam Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div>
          <h1 className="text-base font-bold text-foreground">{examTitle}</h1>
          <p className="text-xs text-muted-foreground">
            Question {index + 1} of {questions.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              saveState === "saved"
                ? "success"
                : saveState === "saving"
                  ? "secondary"
                  : "warning"
            }
          >
            {saveState === "offline" && <WifiOff className="h-3 w-3" />}
            {saveState === "saved"
              ? "Saved"
              : saveState === "saving"
                ? "Saving..."
                : "Offline — retrying"}
          </Badge>

          <Badge
            variant={isLowTime ? "warning" : "default"}
            className="font-mono text-sm px-3 py-1"
          >
            <Clock className="h-3.5 w-3.5" />
            {formatTimer(remainingSecs)}
          </Badge>

          <Button
            size="sm"
            variant="destructive"
            disabled={isSubmitting}
            onClick={handleManualSubmit}
          >
            {isSubmitting ? (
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

      {/* Question Navigator */}
      <div className="flex flex-wrap gap-1.5">
        {questions.map((q, i) => {
          const isAnswered = Boolean(answers[q.questionId]?.trim());
          const isFlag = Boolean(flagged[q.questionId]);
          const isActive = i === index;
          return (
            <button
              key={q.questionId}
              type="button"
              onClick={() => setIndex(i)}
              className={cn(
                "relative h-9 w-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                isActive
                  ? "bg-primary text-white"
                  : isAnswered
                    ? "bg-success/15 text-success border border-success/30"
                    : "border border-border bg-card text-muted-foreground hover:bg-muted",
              )}
            >
              {i + 1}
              {isFlag && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-warning" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Question */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{current.subjectName}</Badge>
              <Badge variant="outline">{current.marks} mark(s)</Badge>
            </div>
            <Button
              type="button"
              size="sm"
              variant={flagged[current.questionId] ? "secondary" : "outline"}
              onClick={() => handleToggleFlag(current.questionId)}
            >
              <Flag className="h-3.5 w-3.5" />
              {flagged[current.questionId] ? "Flagged" : "Mark for Review"}
            </Button>
          </div>
          <CardTitle className="pt-3 text-base font-medium leading-relaxed">
            <MarkdownMath content={current.statementMd} />
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-3">
          {(current.type === "MCQ" || current.type === "TRUE_FALSE") && (
            <div className="space-y-2.5">
              {current.options.map((opt) => {
                const selected = answers[current.questionId] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleAnswerChange(current.questionId, opt.id)}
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
                      <MarkdownMath content={opt.contentMd} className="[&_p]:mb-0" />
                    </span>
                    {selected && <CheckCircle2 className="h-5 w-5 text-primary" />}
                  </button>
                );
              })}
            </div>
          )}

          {current.type === "NUMERICAL" && (
            <Input
              type="number"
              step="any"
              placeholder="Enter numerical answer..."
              value={answers[current.questionId] ?? ""}
              onChange={(e) => handleAnswerChange(current.questionId, e.target.value)}
            />
          )}

          {(current.type === "SHORT_ANSWER" ||
            current.type === "FILL_IN_THE_BLANK") && (
            <Input
              placeholder="Type your answer..."
              value={answers[current.questionId] ?? ""}
              onChange={(e) => handleAnswerChange(current.questionId, e.target.value)}
            />
          )}

          {(current.type === "ESSAY" || current.type === "STRUCTURED") && (
            <Textarea
              placeholder="Write your response..."
              className="min-h-[160px]"
              value={answers[current.questionId] ?? ""}
              onChange={(e) => handleAnswerChange(current.questionId, e.target.value)}
            />
          )}
        </CardContent>

        <CardFooter className="flex items-center justify-between border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          {index < questions.length - 1 ? (
            <Button
              type="button"
              onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" disabled={isSubmitting} onClick={handleManualSubmit}>
              Finish &amp; Submit Exam
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

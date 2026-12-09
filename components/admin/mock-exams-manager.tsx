"use client";

import * as React from "react";
import { toast } from "react-toastify";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import {
  createMockExamAction,
  deleteMockExamAction,
} from "@/modules/examinations/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface MockExamManagerProps {
  levels: {
    id: string;
    name: string;
    shortName: string;
    subjects: { id: string; code: string; name: string }[];
  }[];
  questions: {
    id: string;
    subjectId: string;
    subjectName: string;
    statementMd: string;
    marks: number;
  }[];
  exams: {
    id: string;
    title: string;
    levelShort: string;
    subjectName: string;
    durationMinutes: number;
    totalMarks: number;
    status: string;
    attemptCount: number;
    questionCount: number;
  }[];
}

export function MockExamsManager({
  levels,
  questions,
  exams,
}: MockExamManagerProps) {
  const [showCreate, setShowCreate] = React.useState(false);
  const [levelId, setLevelId] = React.useState(levels[0]?.id ?? "");
  const subjects = levels.find((l) => l.id === levelId)?.subjects ?? [];
  const [isPending, startTransition] = React.useTransition();

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    startTransition(async () => {
      const res = await createMockExamAction(formData);
      if (res.ok) {
        toast.success(res.message ?? "Mock exam created.");
        form.reset();
        setShowCreate(false);
      } else {
        toast.error(res.error ?? "Failed to create mock exam.");
      }
    });
  }

  function handleDelete(id: string) {
    if (!window.confirm("Delete this mock examination?")) return;
    startTransition(async () => {
      const res = await deleteMockExamAction(id);
      if (res.ok) {
        toast.success("Mock examination deleted.");
      } else {
        toast.error(res.error ?? "Failed to delete mock exam.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? (
            <>
              <X className="h-4 w-4" />
              Close Builder
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Create Mock Exam
            </>
          )}
        </Button>
      </div>

      {showCreate && (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle className="text-lg">Create Timed Mock Examination</CardTitle>
            <CardDescription>
              Select published questions from the bank and configure the server-enforced timer.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Exam Level *
                  </label>
                  <select
                    name="examLevelId"
                    value={levelId}
                    onChange={(e) => setLevelId(e.target.value)}
                    required
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                  >
                    {levels.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Subject *
                  </label>
                  <select
                    name="subjectId"
                    required
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Duration (minutes) *
                  </label>
                  <Input name="durationMinutes" type="number" defaultValue={45} min={5} max={300} required />
                </div>
              </div>

              <Input name="title" placeholder="Mock Examination Title *" required />
              <Textarea
                name="description"
                placeholder="Examination instructions or description..."
                className="min-h-[70px]"
              />

              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground">
                  Select Published Questions ({questions.length} available) *
                </p>
                <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-border p-3">
                  {questions.map((q) => (
                    <label
                      key={q.id}
                      className="flex items-start gap-2.5 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        name="questionIds"
                        value={q.id}
                        className="mt-0.5"
                      />
                      <span>
                        <strong className="text-foreground">[{q.subjectName}]</strong>{" "}
                        {q.statementMd.slice(0, 120)} ({q.marks}m)
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" name="isPremium" />
                  <span>Premium-only examination</span>
                </label>
                <Button type="submit" disabled={isPending}>
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Publish Mock Exam"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {exams.map((exam) => (
          <Card key={exam.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline">{exam.levelShort}</Badge>
                <div className="flex items-center gap-1">
                  <Badge variant={exam.status === "PUBLISHED" ? "success" : "warning"}>
                    {exam.status}
                  </Badge>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive hover:bg-destructive/10"
                    disabled={isPending}
                    onClick={() => handleDelete(exam.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <CardTitle className="pt-2 text-base">{exam.title}</CardTitle>
              <CardDescription>
                {exam.subjectName} · {exam.durationMinutes} min · {exam.questionCount} Qs ·{" "}
                {exam.totalMarks} marks · {exam.attemptCount} attempt(s)
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}

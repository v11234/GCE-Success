"use client";

import * as React from "react";
import { toast } from "react-toastify";
import {
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  createQuestionAction,
  deleteQuestionAction,
  toggleQuestionStatusAction,
} from "@/modules/questions/actions";
import { MarkdownMath } from "@/components/shared/markdown-math";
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

export interface QuestionLevelOption {
  id: string;
  shortName: string;
  name: string;
  subjects: {
    id: string;
    code: string;
    name: string;
    topics: { id: string; name: string }[];
  }[];
}

export interface QuestionRow {
  id: string;
  examLevelShortName: string;
  subjectName: string;
  topicName: string | null;
  type: string;
  difficulty: string;
  marks: number;
  statementMd: string;
  isSample: boolean;
  status: "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED";
  optionCount: number;
}

export function QuestionsManager({
  levels,
  questions,
  canDelete = true,
}: {
  levels: QuestionLevelOption[];
  questions: QuestionRow[];
  canDelete?: boolean;
}) {
  const [showCreate, setShowCreate] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [selectedLevelId, setSelectedLevelId] = React.useState(levels[0]?.id ?? "");
  const subjects = levels.find((l) => l.id === selectedLevelId)?.subjects ?? [];
  const [selectedSubjectId, setSelectedSubjectId] = React.useState(
    subjects[0]?.id ?? "",
  );
  const topics =
    subjects.find((s) => s.id === selectedSubjectId)?.topics ?? [];

  const [questionType, setQuestionType] = React.useState("MCQ");
  const [isPending, startTransition] = React.useTransition();

  function handleLevelChange(id: string) {
    setSelectedLevelId(id);
    const nextSubs = levels.find((l) => l.id === id)?.subjects ?? [];
    setSelectedSubjectId(nextSubs[0]?.id ?? "");
  }

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createQuestionAction(formData);
      if (res.ok) {
        toast.success(res.message ?? "Question saved.");
        form.reset();
        setShowCreate(false);
      } else {
        toast.error(res.error ?? "Failed to save question.");
      }
    });
  }

  function handleDelete(id: string) {
    if (!window.confirm("Delete this question permanently?")) return;
    startTransition(async () => {
      const res = await deleteQuestionAction(id);
      if (res.ok) {
        toast.success(res.message ?? "Question deleted.");
      } else {
        toast.error(res.error ?? "Delete failed.");
      }
    });
  }

  function handleTogglePublish(q: QuestionRow) {
    const next = q.status === "PUBLISHED" ? "ARCHIVED" : "PUBLISHED";
    startTransition(async () => {
      const res = await toggleQuestionStatusAction(q.id, next);
      if (res.ok) {
        toast.success(res.message ?? "Updated.");
      } else {
        toast.error(res.error ?? "Failed.");
      }
    });
  }

  const filtered = questions.filter((q) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      q.statementMd.toLowerCase().includes(term) ||
      q.subjectName.toLowerCase().includes(term) ||
      (q.topicName ?? "").toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions by text, subject, or topic..."
            className="pl-9"
          />
        </div>
        <Button onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? (
            <>
              <X className="h-4 w-4" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Add Question
            </>
          )}
        </Button>
      </div>

      {showCreate && (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle className="text-lg">Author New Question</CardTitle>
            <CardDescription>
              Answer keys and marking schemes are stored in a separate confidential
              table and never leaked to students prior to submission.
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
                    value={selectedLevelId}
                    onChange={(e) => handleLevelChange(e.target.value)}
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
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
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
                    Topic (Optional)
                  </label>
                  <select
                    name="topicId"
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                  >
                    <option value="">All / General</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Question Type *
                  </label>
                  <select
                    name="type"
                    value={questionType}
                    onChange={(e) => setQuestionType(e.target.value)}
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                  >
                    <option value="MCQ">Multiple Choice (MCQ)</option>
                    <option value="TRUE_FALSE">True / False</option>
                    <option value="SHORT_ANSWER">Short Answer</option>
                    <option value="NUMERICAL">Numerical</option>
                    <option value="FILL_IN_THE_BLANK">Fill in the Blanks</option>
                    <option value="ESSAY">Essay</option>
                    <option value="STRUCTURED">Structured</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Difficulty
                  </label>
                  <select
                    name="difficulty"
                    defaultValue="MEDIUM"
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                  >
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Marks
                  </label>
                  <Input name="marks" type="number" step="0.5" defaultValue={2} required />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Status
                  </label>
                  <select
                    name="status"
                    defaultValue="PUBLISHED"
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                    <option value="IN_REVIEW">In Review</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Question Statement (Markdown / LaTeX supported) *
                </label>
                <Textarea
                  name="statementMd"
                  required
                  placeholder="Write the GCE question statement here..."
                />
              </div>

              {questionType === "MCQ" && (
                <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
                  <p className="text-xs font-semibold text-foreground">
                    Answer Options &amp; Correct Key
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input name="optionA" placeholder="Option A *" required />
                    <Input name="optionB" placeholder="Option B *" required />
                    <Input name="optionC" placeholder="Option C" />
                    <Input name="optionD" placeholder="Option D" />
                  </div>
                  <div className="max-w-xs">
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Correct Option
                    </label>
                    <select
                      name="correctOptionLabel"
                      defaultValue="A"
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      <option value="A">Option A</option>
                      <option value="B">Option B</option>
                      <option value="C">Option C</option>
                      <option value="D">Option D</option>
                    </select>
                  </div>
                </div>
              )}

              {questionType === "TRUE_FALSE" && (
                <div className="max-w-xs">
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Correct Answer
                  </label>
                  <select
                    name="correctOptionLabel"
                    defaultValue="A"
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                  >
                    <option value="A">True</option>
                    <option value="B">False</option>
                  </select>
                </div>
              )}

              {(questionType === "SHORT_ANSWER" ||
                questionType === "FILL_IN_THE_BLANK") && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Accepted Answers (comma-separated) *
                  </label>
                  <Input
                    name="acceptedAnswersRaw"
                    placeholder="e.g. osmosis, diffusion of water"
                    required
                  />
                </div>
              )}

              {questionType === "NUMERICAL" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Exact Numerical Answer *
                    </label>
                    <Input name="numericalValue" type="number" step="any" required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Tolerance (±)
                    </label>
                    <Input
                      name="numericalTolerance"
                      type="number"
                      step="any"
                      defaultValue={0.01}
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Step-by-step Explanation
                  </label>
                  <Textarea
                    name="explanationMd"
                    placeholder="Explain how to arrive at the correct answer..."
                    className="min-h-[80px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Marking Scheme / Guidelines
                  </label>
                  <Textarea
                    name="markingSchemeMd"
                    placeholder="Key points or mark allocation..."
                    className="min-h-[80px]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" name="isSample" />
                  <span>Mark as original sample question</span>
                </label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreate(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isPending}>
                    {isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save Question"
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {filtered.map((q) => (
          <Card key={q.id}>
            <CardHeader className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{q.examLevelShortName}</Badge>
                  <Badge variant="secondary">{q.subjectName}</Badge>
                  <Badge variant="outline">{q.type}</Badge>
                  <Badge variant={q.status === "PUBLISHED" ? "success" : "warning"}>
                    {q.status}
                  </Badge>
                  {q.isSample && <Badge variant="warning">Sample</Badge>}
                </div>
                {canDelete && (
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => handleTogglePublish(q)}
                    >
                      {q.status === "PUBLISHED" ? "Archive" : "Publish"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={isPending}
                      onClick={() => handleDelete(q.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
              <div className="pt-2">
                <MarkdownMath
                  content={q.statementMd}
                  className="text-sm font-medium [&_p]:mb-0"
                />
              </div>
              <CardDescription>
                {q.topicName ?? "General"} · {q.marks} mark(s) · {q.difficulty}
                {q.optionCount > 0 ? ` · ${q.optionCount} options` : ""}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}

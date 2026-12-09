"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import {
  ExternalLink,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  createPastPaperAction,
  deletePastPaperAction,
  updatePastPaperAction,
} from "@/modules/past-papers/actions";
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

export interface PastPaperLevelOption {
  id: string;
  shortName: string;
  name: string;
  subjects: { id: string; code: string; name: string }[];
}

export interface PastPaperRow {
  id: string;
  examLevelId: string;
  examLevelShortName: string;
  subjectId: string;
  subjectName: string;
  title: string;
  year: number;
  paperNumber: string;
  durationMinutes: number | null;
  totalMarks: number | null;
  description: string | null;
  source: string | null;
  paperFileKey: string | null;
  markingSchemeKey: string | null;
  allowDownload: boolean;
  isSample: boolean;
  status: "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED";
}

interface PastPapersManagerProps {
  levels: PastPaperLevelOption[];
  papers: PastPaperRow[];
  cloudinaryEnabled: boolean;
}

export function PastPapersManager({
  levels,
  papers,
  cloudinaryEnabled,
}: PastPapersManagerProps) {
  const [showCreate, setShowCreate] = React.useState(false);
  const [editing, setEditing] = React.useState<PastPaperRow | null>(null);
  const [search, setSearch] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  // Controlled level for Create form so subjects filter dynamically
  const [createLevelId, setCreateLevelId] = React.useState(levels[0]?.id ?? "");
  const createSubjects =
    levels.find((l) => l.id === createLevelId)?.subjects ?? [];

  // Controlled level for Edit form
  const [editLevelId, setEditLevelId] = React.useState("");
  const editSubjects =
    levels.find((l) => l.id === editLevelId)?.subjects ?? [];

  function openEdit(paper: PastPaperRow) {
    setEditLevelId(paper.examLevelId);
    setEditing(paper);
  }

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createPastPaperAction(formData);
      if (res.ok) {
        toast.success(res.message ?? "Past paper added.");
        form.reset();
        setShowCreate(false);
      } else {
        toast.error(res.error ?? "Failed to create past paper.");
      }
    });
  }

  function handleUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updatePastPaperAction(formData);
      if (res.ok) {
        toast.success(res.message ?? "Past paper updated.");
        setEditing(null);
      } else {
        toast.error(res.error ?? "Failed to update past paper.");
      }
    });
  }

  function handleDelete(paper: PastPaperRow) {
    const confirmed = window.confirm(
      `Delete "${paper.title}" (${paper.year})? This cannot be undone.`,
    );
    if (!confirmed) return;

    startTransition(async () => {
      const res = await deletePastPaperAction(paper.id);
      if (res.ok) {
        toast.success(res.message ?? "Past paper deleted.");
      } else {
        toast.error(res.error ?? "Failed to delete past paper.");
      }
    });
  }

  const filteredPapers = papers.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.subjectName.toLowerCase().includes(q) ||
      String(p.year).includes(q) ||
      p.paperNumber.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, subject, year, or paper..."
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
              Add Past Paper
            </>
          )}
        </Button>
      </div>

      {/* Create Past Paper Form */}
      {showCreate && (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle className="text-lg">Add GCE Past Examination Paper</CardTitle>
            <CardDescription>
              {cloudinaryEnabled
                ? "Cloudinary is connected — upload PDF files directly or paste a PDF URL."
                : "Paste a direct PDF URL now, or add Cloudinary keys to .env to enable direct PDF file uploads."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Examination Level *
                  </label>
                  <select
                    name="examLevelId"
                    value={createLevelId}
                    onChange={(e) => setCreateLevelId(e.target.value)}
                    required
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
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
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
                  >
                    {createSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Examination Year *
                  </label>
                  <Input
                    name="year"
                    type="number"
                    min={1980}
                    max={2035}
                    defaultValue={2025}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Paper Number *
                  </label>
                  <Input
                    name="paperNumber"
                    placeholder="e.g. Paper 1, Paper 2"
                    defaultValue="Paper 1"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Paper Title *
                  </label>
                  <Input
                    name="title"
                    placeholder="e.g. GCE O Level Mathematics 2025 Paper 1"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Duration (minutes)
                  </label>
                  <Input
                    name="durationMinutes"
                    type="number"
                    min={10}
                    max={360}
                    placeholder="90"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Total Marks
                  </label>
                  <Input
                    name="totalMarks"
                    type="number"
                    min={1}
                    max={500}
                    placeholder="50"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Upload className="h-3.5 w-3.5 text-primary" />
                    Question Paper PDF (Upload or URL)
                  </label>
                  <Input name="paperFile" type="file" accept="application/pdf,.pdf" />
                  <Input
                    name="paperUrl"
                    type="url"
                    placeholder="Or paste PDF URL (https://...)"
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Upload className="h-3.5 w-3.5 text-secondary" />
                    Marking Scheme PDF (Optional)
                  </label>
                  <Input
                    name="markingSchemeFile"
                    type="file"
                    accept="application/pdf,.pdf"
                  />
                  <Input
                    name="markingSchemeUrl"
                    type="url"
                    placeholder="Or paste Marking Scheme PDF URL (https://...)"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Source / Attribution
                  </label>
                  <Input name="source" placeholder="e.g. Authorized Archive" />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Publication Status
                  </label>
                  <select
                    name="status"
                    defaultValue="PUBLISHED"
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end gap-2 pb-1 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" name="allowDownload" defaultChecked />
                    <span>Allow student PDF download</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" name="isSample" />
                    <span>Mark as sample / original practice paper</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Description / Notes
                </label>
                <Textarea
                  name="description"
                  placeholder="Optional instructions or syllabus notes for this paper..."
                  className="min-h-[72px]"
                />
              </div>

              <div className="flex justify-end gap-2">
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
                    "Save Past Paper"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Edit Past Paper</CardTitle>
                <CardDescription>
                  Update details, status, or replace PDF files for this paper.
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setEditing(null)}
                aria-label="Close edit modal"
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdate} className="space-y-4">
                <input type="hidden" name="id" value={editing.id} />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Examination Level
                    </label>
                    <select
                      name="examLevelId"
                      value={editLevelId}
                      onChange={(e) => setEditLevelId(e.target.value)}
                      required
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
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
                      Subject
                    </label>
                    <select
                      name="subjectId"
                      defaultValue={editing.subjectId}
                      required
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
                    >
                      {editSubjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Title
                  </label>
                  <Input name="title" defaultValue={editing.title} required />
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Year
                    </label>
                    <Input
                      name="year"
                      type="number"
                      defaultValue={editing.year}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Paper Number
                    </label>
                    <Input
                      name="paperNumber"
                      defaultValue={editing.paperNumber}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Duration (min)
                    </label>
                    <Input
                      name="durationMinutes"
                      type="number"
                      defaultValue={editing.durationMinutes ?? ""}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Total Marks
                    </label>
                    <Input
                      name="totalMarks"
                      type="number"
                      defaultValue={editing.totalMarks ?? ""}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-muted-foreground">
                      Replace Question Paper PDF
                    </label>
                    <Input name="paperFile" type="file" accept="application/pdf,.pdf" />
                    <Input
                      name="paperUrl"
                      type="url"
                      defaultValue={editing.paperFileKey ?? ""}
                      placeholder="PDF URL"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-muted-foreground">
                      Replace Marking Scheme PDF
                    </label>
                    <Input
                      name="markingSchemeFile"
                      type="file"
                      accept="application/pdf,.pdf"
                    />
                    <Input
                      name="markingSchemeUrl"
                      type="url"
                      defaultValue={editing.markingSchemeKey ?? ""}
                      placeholder="Marking Scheme URL"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Status
                    </label>
                    <select
                      name="status"
                      defaultValue={editing.status}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
                    >
                      <option value="PUBLISHED">Published</option>
                      <option value="DRAFT">Draft</option>
                      <option value="IN_REVIEW">In Review</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      Source
                    </label>
                    <Input name="source" defaultValue={editing.source ?? ""} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="allowDownload"
                      defaultChecked={editing.allowDownload}
                    />
                    <span>Allow student download</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="isSample"
                      defaultChecked={editing.isSample}
                    />
                    <span>Mark as sample</span>
                  </label>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Description
                  </label>
                  <Textarea
                    name="description"
                    defaultValue={editing.description ?? ""}
                    className="min-h-[70px]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isPending}>
                    {isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Save Changes"
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Past Papers List */}
      {filteredPapers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-8 w-8 text-muted-foreground/60" />
            <p className="mt-3 text-sm font-medium text-foreground">
              No past papers match your search
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Click &ldquo;Add Past Paper&rdquo; above to create one.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredPapers.map((paper) => (
            <Card key={paper.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">
                    {paper.examLevelShortName} · {paper.year}
                  </Badge>
                  <div className="flex items-center gap-1.5">
                    {paper.isSample && <Badge variant="warning">Sample</Badge>}
                    <Badge
                      variant={
                        paper.status === "PUBLISHED" ? "success" : "secondary"
                      }
                    >
                      {paper.status}
                    </Badge>
                  </div>
                </div>
                <CardTitle className="pt-2 text-base">{paper.title}</CardTitle>
                <CardDescription>
                  {paper.subjectName} · {paper.paperNumber}
                  {paper.durationMinutes ? ` · ${paper.durationMinutes} min` : ""}
                  {paper.totalMarks ? ` · ${paper.totalMarks} marks` : ""}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant={paper.paperFileKey ? "default" : "outline"}>
                    {paper.paperFileKey ? "PDF Attached" : "No PDF"}
                  </Badge>
                  <Badge
                    variant={paper.markingSchemeKey ? "secondary" : "outline"}
                  >
                    {paper.markingSchemeKey
                      ? "Marking Scheme Attached"
                      : "No Marking Scheme"}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(paper)}
                    disabled={isPending}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" asChild>
                    <Link href={`/past-questions/${paper.id}`}>
                      <ExternalLink className="h-3.5 w-3.5" />
                      View
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => handleDelete(paper)}
                    disabled={isPending}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

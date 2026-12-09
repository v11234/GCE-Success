"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import {
  BookOpen,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  createResourceAction,
  deleteResourceAction,
} from "@/modules/resources/actions";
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

export interface ResourceRow {
  id: string;
  title: string;
  description: string | null;
  type: string;
  subjectName: string;
  levelShort: string;
  topicName: string | null;
  isPremium: boolean;
  isSample: boolean;
  status: string;
  hasContent: boolean;
  hasFile: boolean;
  hasExternalUrl: boolean;
}

export interface ResourceSubjectOption {
  id: string;
  name: string;
  levelShort: string;
  topics: { id: string; name: string }[];
}

export function ResourcesManager({
  resources,
  subjects,
  canManage,
}: {
  resources: ResourceRow[];
  subjects: ResourceSubjectOption[];
  canManage: boolean;
}) {
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("ALL");
  const [showCreate, setShowCreate] = React.useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = React.useState(
    subjects[0]?.id ?? "",
  );
  const [isPending, startTransition] = React.useTransition();

  const topics =
    subjects.find((s) => s.id === selectedSubjectId)?.topics ?? [];

  const filtered = resources.filter((r) => {
    if (typeFilter !== "ALL" && r.type !== typeFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.title.toLowerCase().includes(q) ||
      r.subjectName.toLowerCase().includes(q) ||
      (r.topicName ?? "").toLowerCase().includes(q) ||
      (r.description ?? "").toLowerCase().includes(q)
    );
  });

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    startTransition(async () => {
      const res = await createResourceAction(formData);
      if (res.ok) {
        toast.success(res.message ?? "Resource added.");
        form.reset();
        setShowCreate(false);
      } else {
        toast.error(res.error ?? "Failed to create resource.");
      }
    });
  }

  function handleDelete(r: ResourceRow) {
    if (!window.confirm(`Delete "${r.title}"?`)) return;
    startTransition(async () => {
      const res = await deleteResourceAction(r.id);
      if (res.ok) {
        toast.success(res.message ?? "Deleted.");
      } else {
        toast.error(res.error ?? "Delete failed.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, formula sheets, topics..."
              className="pl-9"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
          >
            <option value="ALL">All Types</option>
            <option value="NOTES">Study Notes</option>
            <option value="FORMULA_SHEET">Formula Sheets</option>
            <option value="SUMMARY">Topic Summaries</option>
            <option value="PDF">PDF Guides</option>
            <option value="VIDEO_LINK">Video Lessons</option>
          </select>
        </div>

        {canManage && (
          <Button onClick={() => setShowCreate((v) => !v)}>
            {showCreate ? (
              <>
                <X className="h-4 w-4" />
                Close Form
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Add Resource
              </>
            )}
          </Button>
        )}
      </div>

      {showCreate && canManage && (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle className="text-lg">Add Study Resource</CardTitle>
            <CardDescription>
              Write Markdown + LaTeX study notes, attach a PDF, or share a video
              lesson link.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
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
                        {s.levelShort} — {s.name}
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
                    <option value="">General Subject Resource</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Resource Type *
                  </label>
                  <select
                    name="type"
                    defaultValue="NOTES"
                    className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                  >
                    <option value="NOTES">Study Notes</option>
                    <option value="FORMULA_SHEET">Formula Sheet</option>
                    <option value="SUMMARY">Topic Summary</option>
                    <option value="PDF">PDF Document</option>
                    <option value="VIDEO_LINK">Video Link</option>
                  </select>
                </div>
              </div>

              <Input name="title" placeholder="Resource Title *" required />
              <Input
                name="description"
                placeholder="Short summary of what students will learn..."
              />

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Study Content (Markdown + LaTeX math supported)
                </label>
                <Textarea
                  name="contentMd"
                  placeholder="### Key Formulas&#10;- Quadratic formula: $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$"
                  className="min-h-[140px]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Attach PDF (Optional, Cloudinary)
                  </label>
                  <Input name="pdfFile" type="file" accept="application/pdf,.pdf" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    External Video / Reference URL (Optional)
                  </label>
                  <Input
                    name="externalUrl"
                    type="url"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" name="isPremium" />
                    <span>Premium resource</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" name="isSample" />
                    <span>Mark as sample</span>
                  </label>
                </div>

                <Button type="submit" disabled={isPending}>
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Publish Resource"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen className="h-8 w-8 text-muted-foreground/60" />
            <p className="mt-3 text-sm font-medium text-foreground">
              No learning resources match your filter
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try clearing the search or add a new resource above.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((res) => (
            <Card key={res.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">
                    {res.type.replaceAll("_", " ")}
                  </Badge>
                  <div className="flex items-center gap-1.5">
                    {res.isPremium && <Badge>Premium</Badge>}
                    {res.isSample && <Badge variant="warning">Sample</Badge>}
                  </div>
                </div>
                <CardTitle className="pt-2 text-base">{res.title}</CardTitle>
                <CardDescription>
                  {res.levelShort} · {res.subjectName}
                  {res.topicName ? ` · ${res.topicName}` : ""}
                </CardDescription>
                {res.description && (
                  <p className="pt-1 text-xs text-muted-foreground line-clamp-2">
                    {res.description}
                  </p>
                )}
              </CardHeader>

              <CardContent className="flex items-center gap-2 border-t border-border pt-3">
                <Button variant="outline" size="sm" asChild className="flex-1">
                  <Link href={`/resources/${res.id}`}>
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Resource
                  </Link>
                </Button>
                {canManage && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={isPending}
                    onClick={() => handleDelete(res)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

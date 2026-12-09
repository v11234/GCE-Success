import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Layers,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Explore GCE Success features: past papers, interactive practice, timed mock exams, AI personal tutor, and topic analytics.",
};

const featureModules = [
  {
    icon: FileText,
    title: "Past Examination Papers & Marking Schemes",
    description:
      "Search and filter O Level and A Level papers by subject, year, and paper number with an integrated document viewer.",
    bullets: [
      "Organized by examination level, subject, and year",
      "Integrated PDF viewer with secure access control",
      "Marking schemes available for Premium students",
    ],
  },
  {
    icon: ClipboardCheck,
    title: "Interactive Practice Engine",
    description:
      "Configure targeted practice sessions across multiple question formats including MCQs, numerical, short answer, and structured questions.",
    bullets: [
      "Practice by subject, topic, subtopic, difficulty, or weak areas",
      "Server-side automatic grading for objective questions",
      "Step-by-step explanations and mathematical notation support",
    ],
  },
  {
    icon: Clock,
    title: "Timed Mock Examinations",
    description:
      "Simulate real examination conditions with server-controlled timers and automatic answer recovery.",
    bullets: [
      "Distraction-free exam interface with mark-for-review navigation",
      "Automatic answer saving with offline retry indicators",
      "Immutable attempt snapshots and instant topic performance reports",
    ],
  },
  {
    icon: Bot,
    title: "AI Personal Tutor",
    description:
      "Ask academic questions, unpack difficult concepts, and review mistakes with a tutor tailored to your GCE level.",
    bullets: [
      "Aware of your O Level / A Level context and selected subjects",
      "Step-by-step explanations with LaTeX mathematical formatting",
      "Encourages understanding rather than bare answer dumping",
    ],
  },
  {
    icon: BarChart3,
    title: "Performance Analytics & Weakness Detection",
    description:
      "Understand how your accuracy changes over time using real practice and mock examination data.",
    bullets: [
      "Subject and topic accuracy breakdowns",
      "Automatic weak-topic detection based on recent attempts",
      "Internal examination readiness indicator (learning estimate)",
    ],
  },
  {
    icon: Layers,
    title: "Syllabus-Aligned Academic Structure",
    description:
      "Subjects, topics, subtopics, and learning resources organized to keep revision focused and measurable.",
    bullets: [
      "Separate O Level and A Level subject catalogs",
      "Hierarchical Topic → Subtopic organization",
      "Teacher and Content Manager review workflow for content quality",
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <Badge className="mb-4">Platform Features</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Every tool you need to prepare effectively for the GCE
        </h1>
        <p className="mt-4 text-base text-muted-foreground">
          Built from the ground up for Cameroon Ordinary Level and Advanced Level
          examination preparation.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {featureModules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Card key={mod.title}>
              <CardHeader>
                <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle>{mod.title}</CardTitle>
                <CardDescription>{mod.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-foreground">
                  {mod.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-14 text-center">
        <Button size="lg" asChild>
          <Link href="/sign-up">
            Create Your Free Account
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

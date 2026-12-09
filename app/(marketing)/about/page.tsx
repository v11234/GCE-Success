import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Compass, ShieldCheck, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about GCE Success and our mission to make structured GCE O Level and A Level preparation accessible across Cameroon.",
};

const values = [
  {
    icon: Target,
    title: "Examination Readiness",
    description:
      "Every practice session and mock examination is structured around Cameroon GCE Ordinary Level and Advanced Level subjects and topics.",
  },
  {
    icon: BookOpen,
    title: "Clarity & Academic Integrity",
    description:
      "We clearly distinguish verified educational content from sample or AI-assisted study material, and focus on helping students understand concepts rather than memorizing answers.",
  },
  {
    icon: Compass,
    title: "Built for Cameroon",
    description:
      "Designed for mobile-friendly study, variable connectivity, Africa/Douala exam schedules, and affordable XAF (FCFA) access via Mobile Money.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy & Trust",
    description:
      "Student records, examination attempts, and payment transactions are handled with server-side validation and strict access controls.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <Badge className="mb-4">About GCE Success</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Helping Cameroon GCE students prepare with structure and confidence.
        </h1>
        <p className="mt-4 text-base text-muted-foreground leading-relaxed">
          Preparing for GCE Ordinary Level and Advanced Level examinations often
          means juggling scattered booklets, unorganized past papers, and no clear
          way to know which syllabus topics need the most attention. GCE Success
          brings past questions, interactive practice, timed mock examinations,
          performance analytics, and an AI personal tutor into one focused learning
          platform.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        {values.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title}>
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </div>

      <div className="mt-14 rounded-2xl border border-border bg-card p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            Start building your revision routine
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a free student account and select your O Level or A Level
            subjects.
          </p>
        </div>
        <Button asChild>
          <Link href="/sign-up">Get Started</Link>
        </Button>
      </div>
    </div>
  );
}

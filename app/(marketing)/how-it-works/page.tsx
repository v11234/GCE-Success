import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "See how GCE Success guides you from onboarding to topic mastery and timed mock examination readiness.",
};

const journey = [
  {
    step: "Step 1",
    title: "Create your account",
    detail:
      "Register securely with your email address. Every new student account starts on the Free plan with immediate access to core features.",
  },
  {
    step: "Step 2",
    title: "Complete academic onboarding",
    detail:
      "Select GCE Ordinary Level or Advanced Level, pick your intended examination year, choose your subjects, and set your learning goals.",
  },
  {
    step: "Step 3",
    title: "Practise questions & review past papers",
    detail:
      "Launch focused practice sessions by subject, topic, or difficulty. Review step-by-step explanations immediately after submission and browse past papers.",
  },
  {
    step: "Step 4",
    title: "Sit timed mock examinations",
    detail:
      "Test yourself under realistic time limits. Your answers autosave as you work, and results highlight strong and weak topics as soon as you finish.",
  },
  {
    step: "Step 5",
    title: "Close gaps with analytics & the AI Tutor",
    detail:
      "Use your analytics dashboard to spot low-accuracy topics, ask the AI Personal Tutor for step-by-step explanations, and retake practice sessions until you improve.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center">
        <Badge className="mb-4">How It Works</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Five clear steps to smarter GCE revision
        </h1>
        <p className="mt-4 text-base text-muted-foreground">
          A practical workflow designed to turn daily study time into measurable
          examination readiness.
        </p>
      </div>

      <div className="mt-12 space-y-5">
        {journey.map((item) => (
          <Card key={item.step}>
            <CardHeader>
              <Badge variant="secondary" className="w-fit mb-2">
                {item.step}
              </Badge>
              <CardTitle>{item.title}</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                {item.detail}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="mt-12 flex justify-center gap-3">
        <Button size="lg" asChild>
          <Link href="/sign-up">
            Get Started Free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/pricing">Compare Plans</Link>
        </Button>
      </div>
    </div>
  );
}

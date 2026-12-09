import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Bot,
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const features = [
  {
    icon: FileText,
    title: "GCE Past Questions",
    description:
      "Browse Ordinary Level and Advanced Level past examination papers organized by subject, year, paper number, and topic with structured marking schemes.",
  },
  {
    icon: ClipboardCheck,
    title: "Interactive Practice",
    description:
      "Practise by subject, topic, difficulty, or weak areas with automatic grading for objective questions and clear step-by-step explanations.",
  },
  {
    icon: Clock,
    title: "Realistic Mock Examinations",
    description:
      "Sit timed mock examinations with server-enforced deadlines, autosaved answers, question navigation, and detailed topic-by-topic results.",
  },
  {
    icon: Bot,
    title: "AI Personal Tutor",
    description:
      "Get level-appropriate, step-by-step explanations for tough concepts, mathematical derivations, and mistakes—designed to teach, not just give answers.",
  },
  {
    icon: BarChart3,
    title: "Performance Analytics",
    description:
      "Track real accuracy across subjects and topics, spot weak areas early, and follow data-driven revision recommendations.",
  },
  {
    icon: CalendarCheck2,
    title: "Structured Revision",
    description:
      "Follow syllabus-aligned topics and subtopics for O Level and A Level so your revision stays focused on what actually matters.",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your account",
    description: "Sign up in minutes and set up your personal student profile.",
  },
  {
    number: "02",
    title: "Select your examination level and subjects",
    description:
      "Choose GCE Ordinary Level or Advanced Level and pick the exact subjects you are sitting.",
  },
  {
    number: "03",
    title: "Practise and learn",
    description:
      "Work through topic-based practice questions, review past papers, and ask the AI tutor when stuck.",
  },
  {
    number: "04",
    title: "Track your progress",
    description:
      "Take timed mock examinations and inspect your accuracy across every syllabus topic.",
  },
  {
    number: "05",
    title: "Improve your examination readiness",
    description:
      "Focus revision on weak topics and build exam-day confidence steadily over time.",
  },
];

const freeHighlights = [
  "O Level & A Level student profile",
  "Syllabus-aligned subjects and topics",
  "Daily interactive practice allowance",
  "Monthly mock examination access",
  "Past paper browsing",
  "Basic performance overview",
];

const premiumHighlights = [
  "Expanded practice under fair-use limits",
  "Full mock examination library access",
  "Marking schemes & detailed explanations",
  "AI Personal Tutor with daily allowance",
  "Weak-topic detection & analytics",
  "Flexible prepaid passes via MTN MoMo & Orange Money",
];

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-primary/[0.06] via-background to-background">
        <div className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-96 w-[56rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-primary/15 via-secondary/15 to-transparent blur-3xl" />

        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge className="mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              Built for Cameroon GCE O Level &amp; A Level
            </Badge>

            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl leading-[1.1]">
              Prepare Smarter. Practise Better.{" "}
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Succeed in Your GCE.
              </span>
            </h1>

            <p className="mt-6 text-base text-muted-foreground sm:text-lg leading-relaxed">
              GCE Success gives students the tools they need to prepare for
              Ordinary Level and Advanced Level examinations through past
              questions, interactive practice, mock examinations, and
              personalized AI-powered learning.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild className="w-full sm:w-auto">
                <Link href="/sign-up">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="w-full sm:w-auto"
              >
                <Link href="/features">Explore Features</Link>
              </Button>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <BookOpenCheck className="h-4 w-4 text-primary" />
                Ordinary &amp; Advanced Level
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-success" />
                Server-verified mock exams
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-secondary" />
                Freemium &amp; Mobile Money ready (XAF)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-3">
            Everything in One Place
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Purpose-built tools for serious GCE preparation
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            Move beyond scattered PDFs and guesswork. Every module works together
            to show you what you know and where to focus next.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                className="transition-shadow hover:shadow-md"
              >
                <CardHeader>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-border bg-muted/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="mb-3">How It Works</Badge>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              A clear path from revision to exam day
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-5">
            {steps.map((step) => (
              <div
                key={step.number}
                className="rounded-xl border border-border bg-card p-5 shadow-sm"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
                  {step.number}
                </span>
                <h3 className="mt-4 text-base font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="success" className="mb-3">
            Accessible Freemium Pricing
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Start free. Upgrade only when you need more.
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            Prepaid passes in XAF (FCFA) with no surprise auto-renewals—pay with
            MTN Mobile Money or Orange Money when ready.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-4xl gap-8 md:grid-cols-2">
          <Card className="flex flex-col">
            <CardHeader>
              <Badge variant="outline" className="w-fit">
                Free Plan
              </Badge>
              <CardTitle className="mt-2 text-2xl">0 FCFA</CardTitle>
              <CardDescription>
                Essential GCE revision tools to build a steady study habit.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="space-y-2.5 text-sm text-foreground">
                {freeHighlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Button variant="outline" asChild className="w-full">
                <Link href="/sign-up">Create Free Account</Link>
              </Button>
            </CardFooter>
          </Card>

          <Card className="relative flex flex-col border-primary shadow-md">
            <CardHeader>
              <Badge className="w-fit">Premium Pass</Badge>
              <CardTitle className="mt-2 text-2xl">
                Flexible XAF Passes
              </CardTitle>
              <CardDescription>
                Monthly, Term (90-day), and Exam-Season passes configurable in
                FCFA.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="space-y-2.5 text-sm text-foreground">
                {premiumHighlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Button asChild className="w-full">
                <Link href="/pricing">View All Plans</Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-primary to-secondary px-6 py-14 text-center text-white shadow-lg sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to organize your GCE preparation?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-white/90 sm:text-base">
            Create your account, select your O Level or A Level subjects, and
            start practising with instant feedback today.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              variant="outline"
              asChild
              className="border-white/30 bg-white text-primary hover:bg-white/90 hover:text-primary"
            >
              <Link href="/sign-up">
                Start Preparing Free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="ghost"
              asChild
              className="text-white hover:bg-white/15 hover:text-white"
            >
              <Link href="/how-it-works">See How It Works</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

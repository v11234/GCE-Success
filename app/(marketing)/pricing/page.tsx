import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatXaf } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Affordable freemium pricing in XAF (FCFA) with MTN Mobile Money and Orange Money prepaid passes.",
};

const plans = [
  {
    code: "FREE",
    name: "Free",
    priceXaf: 0,
    periodLabel: "Forever free",
    description: "Essential GCE revision tools to start practising right away.",
    popular: false,
    ctaLabel: "Create Free Account",
    features: [
      "O Level & A Level student profile",
      "Selected subjects & syllabus topics",
      "15 practice questions per day",
      "1 mock examination per month",
      "Past paper browsing",
      "3 AI Tutor trial messages per day",
      "Basic performance overview",
    ],
  },
  {
    code: "PREMIUM_MONTHLY",
    name: "Premium Monthly",
    priceXaf: 2500,
    periodLabel: "30-day prepaid pass",
    description: "Full examination preparation access for an entire month.",
    popular: true,
    ctaLabel: "Get Started",
    features: [
      "Unlimited practice (fair-use rate limited)",
      "Unlimited timed mock examinations",
      "Marking schemes & full explanations",
      "AI Personal Tutor (daily allowance)",
      "Weak-topic detection & advanced analytics",
      "No automatic recurring charges",
    ],
  },
  {
    code: "PREMIUM_QUARTERLY",
    name: "Premium Term Pass",
    priceXaf: 6500,
    periodLabel: "90-day prepaid pass",
    description: "Ideal for a full school term of steady GCE preparation.",
    popular: false,
    ctaLabel: "Get Started",
    features: [
      "Everything in Premium Monthly",
      "90 days of uninterrupted access",
      "Lower monthly cost than single passes",
      "Renewal reminder before expiry",
    ],
  },
  {
    code: "PREMIUM_ANNUAL",
    name: "Premium Exam Season",
    priceXaf: 20000,
    periodLabel: "365-day prepaid pass",
    description: "Complete coverage from the start of the year through exam day.",
    popular: false,
    ctaLabel: "Get Started",
    features: [
      "Everything in Premium Monthly",
      "Full 12-month academic year access",
      "Best value for O Level & A Level candidates",
      "All new questions & mock exams added during your pass",
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <Badge className="mb-4">Transparent XAF Pricing</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Simple prepaid passes designed for Cameroon students
        </h1>
        <p className="mt-4 text-base text-muted-foreground">
          Start free and upgrade whenever you want expanded practice, marking
          schemes, and the AI Personal Tutor. Prices shown are default platform
          plans and are centrally managed in FCFA.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => (
          <Card
            key={plan.code}
            className={
              plan.popular
                ? "flex flex-col border-primary shadow-md ring-1 ring-primary/20"
                : "flex flex-col"
            }
          >
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{plan.name}</CardTitle>
                {plan.popular && <Badge>Popular</Badge>}
              </div>
              <div className="mt-3">
                <span className="text-3xl font-bold text-foreground">
                  {plan.priceXaf === 0 ? "0 FCFA" : formatXaf(plan.priceXaf)}
                </span>
                <p className="mt-1 text-xs font-medium text-muted-foreground">
                  {plan.periodLabel}
                </p>
              </div>
              <CardDescription className="pt-2">
                {plan.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="space-y-2.5 text-sm text-foreground">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Button
                variant={plan.popular ? "default" : "outline"}
                asChild
                className="w-full"
              >
                <Link href="/sign-up">{plan.ctaLabel}</Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      <div className="mx-auto mt-12 max-w-3xl rounded-2xl border border-border bg-card p-6 flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Smartphone className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Mobile Money Payments (MTN MoMo &amp; Orange Money)
          </h2>
          <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
            Upgrades are processed securely via CamPay in XAF. Every transaction
            is verified server-side before activating your pass, and passes do
            not silently auto-charge your mobile wallet.
          </p>
        </div>
      </div>
    </div>
  );
}

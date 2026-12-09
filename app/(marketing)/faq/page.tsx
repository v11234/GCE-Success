import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about GCE Success, O Level and A Level preparation, Mobile Money passes, and the AI Tutor.",
};

const faqs = [
  {
    q: "Who is GCE Success built for?",
    a: "GCE Success is built for students in Cameroon preparing for the GCE Ordinary Level (O Level) and Advanced Level (A Level) examinations, as well as teachers and content managers who maintain syllabus-aligned study materials.",
  },
  {
    q: "Is GCE Success affiliated with the Cameroon GCE Board?",
    a: "No. GCE Success is an independent digital learning and examination preparation platform. Any sample or AI-generated study exercises are clearly labeled and never presented as official examination board documents.",
  },
  {
    q: "Can I use GCE Success for free?",
    a: "Yes. Every new student account starts on the Free plan, which includes your academic profile, subject and topic browsing, a daily practice question allowance, monthly mock examination access, and trial AI tutor messages.",
  },
  {
    q: "How do Premium payments work in Cameroon?",
    a: "Premium passes are priced in XAF (FCFA) and paid via MTN Mobile Money or Orange Money through CamPay. Passes are prepaid (30-day, 90-day, or 365-day) with no surprise automatic charges to your mobile wallet.",
  },
  {
    q: "What happens if my internet disconnects during a mock examination?",
    a: "Your answers are automatically saved as you progress through the examination, and the exam timer is tracked on the server. If you refresh the page or reconnect before the deadline, your active attempt resumes right where you left off.",
  },
  {
    q: "Is the AI Personal Tutor allowed to give official GCE grade predictions?",
    a: "No. Both the AI Tutor and the examination readiness indicator are internal study aids designed to explain concepts and highlight weak topics—they are not official GCE Board examiners or guaranteed grade predictions.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center">
        <Badge className="mb-4">Frequently Asked Questions</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Common questions about GCE Success
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Answers about accounts, O/A Level content, mock examinations, and
          Mobile Money passes.
        </p>
      </div>

      <div className="mt-10 rounded-2xl border border-border bg-card px-6 py-2">
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((item, idx) => (
            <AccordionItem key={item.q} value={`faq-${idx}`}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      <div className="mt-10 text-center">
        <p className="text-sm text-muted-foreground">
          Still have a question?
        </p>
        <Button variant="outline" asChild className="mt-3">
          <Link href="/contact">Contact Support</Link>
        </Button>
      </div>
    </div>
  );
}

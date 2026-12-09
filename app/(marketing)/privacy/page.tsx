import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <Badge variant="outline" className="mb-4">
        Legal
      </Badge>
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated: December 2026
      </p>

      <div className="mt-8 space-y-6 text-sm text-muted-foreground leading-relaxed">
        <section>
          <h2 className="text-base font-semibold text-foreground">
            1. Information We Collect
          </h2>
          <p className="mt-2">
            When you create a GCE Success account, we store your authentication
            identifier, email address, name, selected examination level (O Level
            or A Level), examination year, selected subjects, practice and mock
            examination responses, and AI tutor conversation history.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            2. How We Use Your Data
          </h2>
          <p className="mt-2">
            We use your academic activity strictly to grade practice and mock
            examinations, generate topic-level performance analytics, tailor AI
            tutor explanations to your examination level, and verify Mobile
            Money subscription passes.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            3. Payment &amp; Security Practices
          </h2>
          <p className="mt-2">
            Mobile Money payments are processed through CamPay. We record
            transaction references, status, and normalized phone numbers for
            receipt verification and auditability, and never store mobile wallet
            PINs.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            4. Data Access &amp; Deletion
          </h2>
          <p className="mt-2">
            Students can access only their own private records. You may update
            your academic profile or request account deletion at any time by
            contacting support.
          </p>
        </section>
      </div>
    </div>
  );
}

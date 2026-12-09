import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Terms & Conditions",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <Badge variant="outline" className="mb-4">
        Legal
      </Badge>
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Terms &amp; Conditions
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated: December 2026
      </p>

      <div className="mt-8 space-y-6 text-sm text-muted-foreground leading-relaxed">
        <section>
          <h2 className="text-base font-semibold text-foreground">
            1. Platform Purpose
          </h2>
          <p className="mt-2">
            GCE Success is an independent educational preparation platform for
            Cameroon GCE Ordinary Level and Advanced Level students. Readiness
            indicators, practice scores, and provisional AI feedback are
            learning aids and do not guarantee official examination outcomes.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            2. Acceptable Use
          </h2>
          <p className="mt-2">
            You agree to use your account responsibly and not to attempt to
            extract confidential answer keys, bypass rate limits or subscription
            entitlements, or redistribute copyrighted materials without
            permission.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            3. Prepaid Passes &amp; Fair Use
          </h2>
          <p className="mt-2">
            Premium passes provide access for the stated pass duration (such as
            30, 90, or 365 days) once payment is confirmed server-side. Unlimited
            features remain subject to reasonable anti-abuse fair-use rate
            limits.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            4. Content Integrity
          </h2>
          <p className="mt-2">
            Sample questions and AI-generated explanations are clearly labeled.
            Official examination materials are uploaded and distributed only
            with appropriate authorization.
          </p>
        </section>
      </div>
    </div>
  );
}

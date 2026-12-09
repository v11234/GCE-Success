import type { Metadata } from "next";
import { Mail, MapPin, Clock } from "lucide-react";
import { siteConfig } from "@/config/site";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with the GCE Success team for student support, teacher inquiries, or content feedback.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center">
        <Badge className="mb-4">Contact Us</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          We&apos;re here to help
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Reach out for account assistance, payment verification questions,
          subject content suggestions, or teacher onboarding inquiries.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Mail className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Email Support</CardTitle>
            <CardDescription>{siteConfig.supportEmail}</CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <MapPin className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Region</CardTitle>
            <CardDescription>Cameroon (O Level &amp; A Level)</CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Clock className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Timezone</CardTitle>
            <CardDescription>Africa/Douala (WAT, UTC+1)</CardDescription>
          </CardHeader>
        </Card>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Direct Email</CardTitle>
          <CardDescription>
            For the fastest response, email{" "}
            <a
              href={`mailto:${siteConfig.supportEmail}`}
              className="font-medium text-primary hover:underline"
            >
              {siteConfig.supportEmail}
            </a>{" "}
            with your registered email address, examination level, and a short
            description of your question. If you are inquiring about a Mobile
            Money payment, please include your transaction reference.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground">
          In-app support ticketing and automated email confirmations will be
          enabled alongside transactional email configuration in Phase 9.
        </CardContent>
      </Card>
    </div>
  );
}

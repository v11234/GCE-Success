import { Suspense } from "react";
import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { ShieldAlert } from "lucide-react";
import { isClerkConfigured } from "@/lib/env";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SignUpPage() {
  if (!isClerkConfigured()) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-warning/15 text-amber-700 dark:text-warning">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <CardTitle>Registration Requires Clerk Configuration</CardTitle>
          <CardDescription>
            Configure{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
            </code>{" "}
            and{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              CLERK_SECRET_KEY
            </code>{" "}
            in <code className="rounded bg-muted px-1 py-0.5 text-xs">.env.local</code>{" "}
            to enable account creation and student onboarding.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/">Return to Home</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="h-96 w-full max-w-md animate-pulse rounded-xl border border-border bg-card" />
      }
    >
      <SignUp
        routing="path"
        path="/sign-up"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/onboarding"
      />
    </Suspense>
  );
}

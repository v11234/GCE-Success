import { Suspense } from "react";
import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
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

export default function SignInPage() {
  if (!isClerkConfigured()) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-warning/15 text-amber-700 dark:text-warning">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <CardTitle>Authentication Not Configured Yet</CardTitle>
          <CardDescription>
            Clerk authentication keys are not set in this environment. Add{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
            </code>{" "}
            and{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              CLERK_SECRET_KEY
            </code>{" "}
            to <code className="rounded bg-muted px-1 py-0.5 text-xs">.env.local</code>{" "}
            to enable student, teacher, and administrator sign-in.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Button asChild>
            <Link href="/">Return to Home</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-xl border border-border bg-card" />
        }
      >
        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          fallbackRedirectUrl="/dashboard"
        />
      </Suspense>
      <p className="text-xs text-muted-foreground">
        Need to reset your password?{" "}
        <Link href="/forgot-password" className="text-primary hover:underline">
          Password recovery instructions
        </Link>
      </p>
    </div>
  );
}

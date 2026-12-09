"use client";

import { Suspense } from "react";
import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

interface AuthNavControlsProps {
  clerkEnabled: boolean;
  onNavigate?: () => void;
  mobile?: boolean;
}

export function AuthNavControls({
  clerkEnabled,
  onNavigate,
  mobile = false,
}: AuthNavControlsProps) {
  const signedOutButtons = (
    <>
      <Button
        variant={mobile ? "outline" : "ghost"}
        asChild
        className={mobile ? "w-full" : undefined}
      >
        <Link href="/sign-in" onClick={onNavigate}>
          Sign In
        </Link>
      </Button>
      <Button asChild className={mobile ? "w-full" : undefined}>
        <Link href="/sign-up" onClick={onNavigate}>
          Get Started
        </Link>
      </Button>
    </>
  );

  if (!clerkEnabled) {
    return signedOutButtons;
  }

  return (
    <Suspense fallback={signedOutButtons}>
      <Show when="signed-out">{signedOutButtons}</Show>
      <Show when="signed-in">
        <div className={mobile ? "flex items-center justify-between gap-3" : "flex items-center gap-3"}>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard" onClick={onNavigate}>
              Dashboard
            </Link>
          </Button>
          <UserButton />
        </div>
      </Show>
    </Suspense>
  );
}

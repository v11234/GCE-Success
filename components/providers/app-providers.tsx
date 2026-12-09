"use client";

import * as React from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/providers/theme-provider";

interface AppProvidersProps {
  children: React.ReactNode;
  clerkEnabled: boolean;
}

export function AppProviders({ children, clerkEnabled }: AppProvidersProps) {
  const content = (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </ThemeProvider>
  );

  if (!clerkEnabled) {
    return content;
  }

  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#EA580C",
          borderRadius: "0.75rem",
        },
      }}
    >
      {content}
    </ClerkProvider>
  );
}

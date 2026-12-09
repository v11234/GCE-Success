"use client";

import * as React from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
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
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="colored"
      />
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

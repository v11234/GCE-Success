"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  CheckSquare,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileText,
  FolderKanban,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Layers,
  Megaphone,
  Menu,
  Receipt,
  Settings,
  Shield,
  Trophy,
  Users,
  X,
} from "lucide-react";
import type { NavItem } from "@/config/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { ActivityTracker } from "@/components/shared/activity-tracker";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const ICONS: Record<
  NavItem["icon"],
  React.ComponentType<{ className?: string }>
> = {
  dashboard: LayoutDashboard,
  subjects: BookOpen,
  "past-papers": FileText,
  resources: FolderKanban,
  practice: ClipboardCheck,
  exams: Clock,
  results: Trophy,
  "ai-tutor": Bot,
  analytics: BarChart3,
  notifications: Bell,
  subscription: CreditCard,
  settings: Settings,
  users: Users,
  levels: GraduationCap,
  topics: Layers,
  questions: HelpCircle,
  review: CheckSquare,
  payments: Receipt,
  announcements: Megaphone,
  audit: Shield,
};

interface AppShellProps {
  portal: "Student" | "Teacher" | "Admin";
  navItems: NavItem[];
  userName: string;
  userRoles: string[];
  clerkEnabled: boolean;
  dbUnavailable?: boolean;
  children: React.ReactNode;
}

export function AppShell({
  portal,
  navItems,
  userName,
  userRoles,
  clerkEnabled,
  dbUnavailable = false,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const canAccessTeacher =
    userRoles.includes("TEACHER") || userRoles.includes("ADMIN");
  const canAccessAdmin =
    userRoles.includes("ADMIN") || userRoles.includes("CONTENT_MANAGER");

  const renderNavLinks = (onClick?: () => void) => (
    <nav className="flex flex-col gap-1" aria-label={`${portal} navigation`}>
      {navItems.map((item) => {
        const Icon = ICONS[item.icon];
        const isRoot =
          item.href === "/dashboard" ||
          item.href === "/teacher" ||
          item.href === "/admin";
        const active = isRoot
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onClick}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-white shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const portalSwitcher = (canAccessTeacher || canAccessAdmin) && (
    <div className="mt-6 border-t border-border pt-4 space-y-1.5">
      <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Switch Portal
      </p>
      <Link
        href="/dashboard"
        onClick={() => setMobileOpen(false)}
        className="block rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        Student Portal
      </Link>
      {canAccessTeacher && (
        <Link
          href="/teacher"
          onClick={() => setMobileOpen(false)}
          className="block rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          Teacher Portal
        </Link>
      )}
      {canAccessAdmin && (
        <Link
          href="/admin"
          onClick={() => setMobileOpen(false)}
          className="block rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          Admin Portal
        </Link>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <ActivityTracker />
      {/* Fixed Desktop Sidebar — stays locked while main content scrolls */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border lg:bg-card">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <BrandLogo href="/dashboard" />
        </div>

        <div className="flex flex-1 flex-col justify-between overflow-y-auto p-3">
          <div className="space-y-4">
            <div className="px-2">
              <Badge variant="secondary">{portal} Portal</Badge>
            </div>
            {renderNavLinks()}
          </div>
          {portalSwitcher}
        </div>
      </aside>

      {/* Fixed Top Header — stays locked across Windows/desktop & mobile */}
      <header className="fixed top-0 right-0 left-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-md sm:px-6 lg:left-64">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden shrink-0"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="lg:hidden">
            <BrandLogo href="/dashboard" />
          </div>
          <div className="hidden lg:block truncate">
            <p className="text-sm font-medium text-muted-foreground truncate">
              Welcome back,{" "}
              <span className="font-semibold text-foreground">{userName}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="icon" asChild aria-label="Notifications">
            <Link href="/notifications">
              <Bell className="h-4 w-4" />
            </Link>
          </Button>
          <ThemeToggle />
          {clerkEnabled && <UserButton />}
        </div>
      </header>

      {/* Main Content Area (offset for fixed sidebar & fixed topbar) */}
      <div className="flex min-h-screen flex-col pt-16 lg:pl-64">
        {dbUnavailable && (
          <div className="border-b border-warning/30 bg-warning/10 px-4 py-2.5 text-xs text-foreground sm:px-6">
            <strong>Database not connected yet:</strong> Add{" "}
            <code className="rounded bg-muted px-1 py-0.5">DATABASE_URL</code>{" "}
            &amp;{" "}
            <code className="rounded bg-muted px-1 py-0.5">DIRECT_URL</code> to{" "}
            <code className="rounded bg-muted px-1 py-0.5">.env</code> and run{" "}
            <code className="rounded bg-muted px-1 py-0.5">
              pnpm db:migrate &amp;&amp; pnpm db:seed
            </code>{" "}
            to persist data.
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative flex w-72 max-w-[85vw] flex-col bg-card p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <BrandLogo href="/dashboard" />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <div className="mb-3 px-2">
                <Badge variant="secondary">{portal} Portal</Badge>
              </div>
              {renderNavLinks(() => setMobileOpen(false))}
              {portalSwitcher}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

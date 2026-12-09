"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { toast } from "react-toastify";
import { Bell, Loader2, Monitor, Moon, Save, Sun, User } from "lucide-react";
import {
  updateNotificationPreferencesAction,
  updateProfileSettingsAction,
} from "@/modules/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface UserSettingsFormsProps {
  initialFullName: string;
  initialPhone: string;
  initialExamYear: number | null;
  notifications: {
    emailAnnouncements: boolean;
    emailPayments: boolean;
    emailStudyReminders: boolean;
    inAppAll: boolean;
  };
}

export function UserSettingsForms({
  initialFullName,
  initialPhone,
  initialExamYear,
  notifications,
}: UserSettingsFormsProps) {
  const { theme, setTheme } = useTheme();
  const [isPending, startTransition] = React.useTransition();

  function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateProfileSettingsAction(formData);
      if (res.ok) {
        toast.success(res.message ?? "Profile saved.");
      } else {
        toast.error(res.error ?? "Could not save profile.");
      }
    });
  }

  function handleSaveNotifications(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateNotificationPreferencesAction(formData);
      if (res.ok) {
        toast.success(res.message ?? "Preferences saved.");
      } else {
        toast.error(res.error ?? "Could not save notification preferences.");
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Profile & Cameroon Mobile Money Contact */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="h-4 w-4 text-primary" />
            Profile &amp; Mobile Money Contact
          </CardTitle>
          <CardDescription>
            Update your display name, Cameroon Mobile Money phone number (MTN
            MoMo / Orange Money), and target GCE exam year.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Full Name *
                </label>
                <Input
                  name="fullName"
                  defaultValue={initialFullName}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Cameroon Phone (MoMo / OM)
                </label>
                <Input
                  name="phoneNumber"
                  defaultValue={initialPhone}
                  placeholder="677 12 34 56"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Target GCE Year
                </label>
                <Input
                  name="examYear"
                  type="number"
                  min={2025}
                  max={2035}
                  defaultValue={initialExamYear ?? 2027}
                />
              </div>
            </div>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Profile Changes
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4 text-primary" />
            Notification Preferences
          </CardTitle>
          <CardDescription>
            Control which GCE announcements, study reminders, and payment
            receipts you receive.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveNotifications} className="space-y-4">
            <div className="space-y-3 text-sm">
              {[
                {
                  name: "inAppAll",
                  label: "In-App Notifications",
                  desc: "Show announcements, practice reminders, and system alerts inside your inbox.",
                  checked: notifications.inAppAll,
                },
                {
                  name: "emailAnnouncements",
                  label: "Email Announcements",
                  desc: "Receive major Cameroon GCE mock exam releases and platform updates.",
                  checked: notifications.emailAnnouncements,
                },
                {
                  name: "emailStudyReminders",
                  label: "Study & Revision Reminders",
                  desc: "Get reminders to review weak syllabus topics and stay consistent.",
                  checked: notifications.emailStudyReminders,
                },
                {
                  name: "emailPayments",
                  label: "Mobile Money Payment Receipts",
                  desc: "Receive confirmation receipts whenever a prepaid pass activates or expires.",
                  checked: notifications.emailPayments,
                },
              ].map((item) => (
                <label
                  key={item.name}
                  className="flex items-start justify-between gap-4 rounded-xl border border-border bg-muted/30 p-3.5 cursor-pointer"
                >
                  <div>
                    <p className="font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    name={item.name}
                    defaultChecked={item.checked}
                    className="mt-1 h-4 w-4 accent-primary"
                  />
                </label>
              ))}
            </div>
            <Button type="submit" variant="outline" disabled={isPending}>
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Notification Preferences
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Appearance Theme */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance &amp; Theme</CardTitle>
          <CardDescription>
            Switch between Light, Dark, or your Windows/device system theme.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {[
            { value: "light", label: "Light Mode", icon: Sun },
            { value: "dark", label: "Dark Mode", icon: Moon },
            { value: "system", label: "System Default", icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setTheme(opt.value);
                  toast.success(`Theme switched to ${opt.label}.`);
                }}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors cursor-pointer",
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {opt.label}
              </button>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import * as React from "react";
import { toast } from "react-toastify";
import { Loader2, Save, Sliders } from "lucide-react";
import { updatePlatformSettingsAction } from "@/modules/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface PlatformSettingsValues {
  gceExamDate: string;
  freeDailyPracticeLimit: number;
  freeAiDailyLimit: number;
  premiumAiDailyLimit: number;
  maintenanceMode: boolean;
  allowNewSignups: boolean;
}

export function PlatformSettingsForm({
  initial,
}: {
  initial: PlatformSettingsValues;
}) {
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updatePlatformSettingsAction(formData);
      if (res.ok) {
        toast.success(res.message ?? "Platform settings updated.");
      } else {
        toast.error(res.error ?? "Failed to update settings.");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sliders className="h-4 w-4 text-primary" />
          Platform Configuration (PostgreSQL)
        </CardTitle>
        <CardDescription>
          Control GCE exam countdown date, daily AI &amp; practice quotas, and
          registration availability without redeploying.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Target GCE Exam Session Date
              </label>
              <Input
                name="gceExamDate"
                type="date"
                defaultValue={initial.gceExamDate}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Free Plan Daily Practice Limit (questions/day)
              </label>
              <Input
                name="freeDailyPracticeLimit"
                type="number"
                min={1}
                max={200}
                defaultValue={initial.freeDailyPracticeLimit}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Free Plan AI Tutor Limit (messages/day)
              </label>
              <Input
                name="freeAiDailyLimit"
                type="number"
                min={0}
                max={50}
                defaultValue={initial.freeAiDailyLimit}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Premium Plan AI Tutor Limit (messages/day)
              </label>
              <Input
                name="premiumAiDailyLimit"
                type="number"
                min={5}
                max={500}
                defaultValue={initial.premiumAiDailyLimit}
                required
              />
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <label className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3.5 cursor-pointer">
              <div>
                <p className="font-medium text-foreground">
                  Allow New Student Registrations
                </p>
                <p className="text-xs text-muted-foreground">
                  Enable or pause new sign-ups during examination maintenance windows.
                </p>
              </div>
              <input
                type="checkbox"
                name="allowNewSignups"
                defaultChecked={initial.allowNewSignups}
                className="h-4 w-4 accent-primary"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3.5 cursor-pointer">
              <div>
                <p className="font-medium text-foreground">Maintenance Mode</p>
                <p className="text-xs text-muted-foreground">
                  Flag the platform as undergoing scheduled maintenance.
                </p>
              </div>
              <input
                type="checkbox"
                name="maintenanceMode"
                defaultChecked={initial.maintenanceMode}
                className="h-4 w-4 accent-primary"
              />
            </label>
          </div>

          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Platform Settings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/**
 * Lightweight presence & activity beacon mounted in AppShell.
 * Reports current route on navigation and every 2 minutes while the tab is visible.
 */
export function ActivityTracker() {
  const pathname = usePathname();

  React.useEffect(() => {
    if (!pathname) return;

    const sendHeartbeat = () => {
      if (document.visibilityState !== "visible") return;
      void fetch("/api/activity/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pathname }),
        keepalive: true,
      }).catch(() => null);
    };

    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, [pathname]);

  return null;
}

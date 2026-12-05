"use client";

import { useState } from "react";
import { LogIn } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/**
 * Enters a company's workspace as the super admin: sets the active-company
 * cookie (audited server-side) and does a full page load of the tenant
 * dashboard. A full load, not router.push, so no cached data from another
 * company survives in the React Query cache.
 */
export function OpenDashboardButton({
  companyId,
  size = "sm",
  variant = "default",
}: {
  companyId: string;
  size?: "sm" | "default";
  variant?: "default" | "outline";
}) {
  const [opening, setOpening] = useState(false);

  const open = async () => {
    setOpening(true);
    try {
      const res = await fetch("/api/company/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId }),
      });
      if (!res.ok) throw new Error();
      window.location.href = "/";
    } catch {
      toast.error("Could not open this company's dashboard");
      setOpening(false);
    }
  };

  return (
    <Button size={size} variant={variant} onClick={open} disabled={opening}>
      <LogIn className="mr-2 h-4 w-4" />
      {opening ? "Opening..." : "Open dashboard"}
    </Button>
  );
}

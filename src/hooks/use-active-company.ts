"use client";

import { useApiQuery } from "@/hooks/use-api-query";
import { useCurrentUser } from "@/hooks/use-current-user";

export interface ActiveCompany {
  id: string;
  companyName: string;
  companyLogoUrl: string | null;
  brandColor: string | null;
  /** null = every module (no plan restriction). */
  modules: string[] | null;
  /** true: keeps its own catalog masters (Excel upload shown on master pages). */
  ownCatalog: boolean;
}

/**
 * The workspace's company: logo and brand colour for the chrome, and the
 * modules in its plan for the sidebar. One cached request shared by the
 * layout, sidebar and anything else that asks.
 *
 * The key includes the user id so a different login on the same tab never
 * sees the previous company's branding.
 */
export function useActiveCompany() {
  const { user, isAuthenticated } = useCurrentUser();
  const query = useApiQuery<{ company: ActiveCompany | null }>(
    ["active-company", user?.id ?? "anon"],
    "/api/company/active",
    { enabled: isAuthenticated, staleTime: 5 * 60 * 1000 }
  );
  return { company: query.data?.company ?? null, isLoading: query.isLoading };
}

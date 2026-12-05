"use client";

import { useEffect } from "react";
import { useActiveCompany } from "@/hooks/use-active-company";
import { brandCssVars } from "@/lib/platform/brand";

/**
 * Applies the company's chosen brand colour to the workspace by overriding
 * the theme's accent variables on <html>. Renders nothing. Companies without
 * a colour (NPipe and every pre-branding company) keep the product default.
 */
export function CompanyBrand() {
  const { company } = useActiveCompany();
  const color = company?.brandColor ?? null;

  useEffect(() => {
    const vars = brandCssVars(color);
    if (!vars) return;
    const root = document.documentElement;
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
    return () => {
      for (const name of Object.keys(vars)) root.style.removeProperty(name);
    };
  }, [color]);

  return null;
}

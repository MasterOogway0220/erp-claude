import type { Metadata } from "next";
import { DocsShell } from "@/components/document/docs-shell";
import { GateScreen } from "@/components/document/gate-screen";
import { docsAccess } from "@/lib/document/gate";

export const metadata: Metadata = {
  title: { default: "ERP documentation", template: "%s | ERP documentation" },
  description: "Private system documentation for the piping and tubular trading ERP.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

// Every request reads the docs cookie; nothing here may be cached or prerendered.
export const dynamic = "force-dynamic";

export default async function DocumentLayout({ children }: { children: React.ReactNode }) {
  const access = await docsAccess();
  if (access !== "ok") return <GateScreen disabled={access === "disabled"} />;
  return <DocsShell>{children}</DocsShell>;
}

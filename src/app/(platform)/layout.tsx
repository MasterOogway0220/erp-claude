import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { PlatformShell } from "@/components/platform/platform-shell";

/**
 * Layout for the SaaS operator's console (/superadmin/*). Separate from the
 * (dashboard) group on purpose: the console is not a tenant workspace, so it
 * has none of the tenant sidebar, topbar or company-scoped widgets.
 *
 * The role check runs on the server, before any console page renders. The
 * middleware only guarantees a session; it does not check the role.
 */
export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/superadmin/login");
  if (session.user.role !== "SUPER_ADMIN" || session.user.isSandbox) redirect("/");

  return <PlatformShell>{children}</PlatformShell>;
}

import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { PlatformShell } from "@/components/platform/platform-shell";

/**
 * Layout for the SaaS operator's console (/superadmin/*). Separate from the
 * (dashboard) group on purpose: the console is not a tenant workspace, so it
 * has none of the tenant sidebar, topbar or company-scoped widgets.
 *
 * The role check runs on the server, before any console page renders. The
 * middleware only sends signed-out visitors to /superadmin/login; it does not
 * check the role.
 */
export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/superadmin/login");
  // Anyone else gets a plain 404: the console is not advertised, and a
  // company user is never sent on into their own company's dashboard from here.
  if (session.user.role !== "SUPER_ADMIN" || session.user.isSandbox) notFound();

  return <PlatformShell>{children}</PlatformShell>;
}

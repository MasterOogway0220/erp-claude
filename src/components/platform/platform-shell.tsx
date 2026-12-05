"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SessionProvider } from "next-auth/react";
import { LayoutDashboard, Building2, LogOut } from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useLogout } from "@/hooks/use-logout";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/superadmin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/superadmin/companies", label: "Companies", icon: Building2, exact: false },
];

function NavLinks({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={className}>
      {NAV.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm",
              active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function UserBlock() {
  const { user } = useCurrentUser();
  const logout = useLogout();
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{user?.name ?? ""}</p>
        <p className="truncate text-xs text-muted-foreground">{user?.email ?? ""}</p>
      </div>
      <Button variant="ghost" size="icon" aria-label="Sign out" onClick={logout}>
        <LogOut className="h-4 w-4" />
      </Button>
    </div>
  );
}

/**
 * Chrome for the super admin console: a fixed left rail on desktop, a top bar
 * with the same links on small screens. Uses the app's own components and
 * theme tokens so the console reads as part of the same product.
 */
export function PlatformShell({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider refetchOnWindowFocus refetchWhenOffline={false}>
      <TooltipProvider delayDuration={0}>
        <div className="flex min-h-screen bg-background">
          <aside className="hidden w-60 shrink-0 flex-col border-r md:flex">
            <div className="border-b px-4 py-4">
              <p className="text-sm font-semibold">Platform Console</p>
              <p className="text-xs text-muted-foreground">Super Admin</p>
            </div>
            <NavLinks className="flex flex-1 flex-col gap-1 p-3" />
            <div className="border-t p-3">
              <UserBlock />
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex flex-col gap-2 border-b px-4 py-3 md:hidden">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Platform Console</p>
                <UserBlock />
              </div>
              <NavLinks className="flex gap-1" />
            </header>
            <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6">{children}</main>
          </div>
        </div>
      </TooltipProvider>
    </SessionProvider>
  );
}

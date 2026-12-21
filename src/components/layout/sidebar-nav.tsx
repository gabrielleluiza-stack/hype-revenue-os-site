"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { APP_MODULES, moduleHref } from "@/components/layout/modules";
import { cn } from "@/lib/utils";

export function isActive(pathname: string, href: string, isRoot: boolean): boolean {
  return isRoot ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({ org, onNavigate }: { org: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Módulos" className="flex flex-col gap-0.5">
      {APP_MODULES.map((m) => {
        const href = moduleHref(org, m.slug);
        const active = isActive(pathname, href, m.slug === "");
        return (
          <Link
            key={m.slug || "home"}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground",
              active &&
                "bg-primary/10 font-semibold text-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-primary hover:bg-primary/15",
            )}
          >
            <m.icon className={cn("size-4 shrink-0", active && "text-primary")} aria-hidden />
            <span className="flex-1">{m.label}</span>
            {m.depth === "Prévia" && (
              <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Prévia</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

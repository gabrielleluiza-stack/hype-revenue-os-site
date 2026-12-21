"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";

import { APP_MODULES, moduleHref } from "@/components/layout/modules";
import { SidebarNav, isActive } from "@/components/layout/sidebar-nav";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** Menu inferior no celular: 3 módulos principais + "Mais" com todos. */
export function MobileNav({ org }: { org: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const primary = APP_MODULES.filter((m) => m.mobilePrimary);
  const itemClass = "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground";

  return (
    <nav
      aria-label="Módulos principais"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-sidebar/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      {primary.map((m) => {
        const href = moduleHref(org, m.slug);
        const active = isActive(pathname, href, m.slug === "");
        return (
          <Link key={m.slug || "home"} href={href} aria-current={active ? "page" : undefined} className={cn(itemClass, active && "font-bold text-foreground")}>
            <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", active && "bg-primary/15 text-primary")}>
              <m.icon className="size-5" aria-hidden />
            </span>
            {m.label}
          </Link>
        );
      })}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger className={itemClass}>
          <span className="grid h-7 w-12 place-items-center rounded-full">
            <MoreHorizontal className="size-5" aria-hidden />
          </span>
          Mais
        </SheetTrigger>
        <SheetContent side="bottom">
          <SheetTitle>Todos os módulos</SheetTitle>
          <SheetDescription className="sr-only">Navegue para qualquer módulo da organização.</SheetDescription>
          <SidebarNav org={org} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </nav>
  );
}

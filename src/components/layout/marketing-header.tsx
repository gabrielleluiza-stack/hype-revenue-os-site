"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import { BrandLogo } from "@/components/layout/brand-logo";
import { MARKETING_NAV } from "@/components/layout/marketing-nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export function MarketingHeader() {
  const pathname = usePathname();
  const linkClass = (href: string) =>
    cn(
      "rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground",
      pathname === href && "bg-primary/10 text-foreground",
    );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-18 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="Hype Revenue OS, início">
          <BrandLogo priority />
          <span className="font-display text-lg font-bold leading-none">
            Revenue OS
          </span>
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-0.5 lg:flex">
          {MARKETING_NAV.map((item) => (
            <Link key={item.href} href={item.href} className={linkClass(item.href)}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="h-10 px-4">
            <Link href="/entrar">Ver demonstração</Link>
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="Abrir menu">
                <Menu aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetTitle>Menu</SheetTitle>
              <nav aria-label="Menu móvel" className="flex flex-col gap-1">
                <SheetClose asChild>
                  <Link href="/" className={linkClass("/")}>
                    Início
                  </Link>
                </SheetClose>
                {MARKETING_NAV.map((item) => (
                  <SheetClose asChild key={item.href}>
                    <Link href={item.href} className={linkClass(item.href)}>
                      {item.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

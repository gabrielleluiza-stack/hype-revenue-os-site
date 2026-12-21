"use client";

import { useTransition } from "react";
import Link from "next/link";
import { Building2, Check, ChevronsUpDown, LogOut, Repeat, UserRound } from "lucide-react";

import { BrandLogo } from "@/components/layout/brand-logo";
import { signOut } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type OrgOption = { slug: string; name: string };

export function TopBar({
  current,
  organizations,
  user,
}: {
  current: OrgOption;
  organizations: OrgOption[];
  user: { name: string; roleLabel: string; jobTitle: string | null };
}) {
  const [pending, startTransition] = useTransition();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-xl sm:px-6">
      <Link href={`/app/${current.slug}`} className="lg:hidden" aria-label="Command Center">
        <BrandLogo size="sm" />
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="max-w-[60vw] justify-start gap-2 px-3" aria-label="Trocar de organização">
            <Building2 className="text-primary" aria-hidden />
            <span className="truncate">{current.name}</span>
            <ChevronsUpDown className="text-muted-foreground" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Suas organizações</DropdownMenuLabel>
          {organizations.map((org) => (
            <DropdownMenuItem key={org.slug} asChild>
              <Link href={`/app/${org.slug}`}>
                <span className="flex-1">{org.name}</span>
                {org.slug === current.slug && <Check aria-label="atual" />}
              </Link>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/app">Ver todas</Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="flex-1" />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2 rounded-full pl-1.5" aria-label={`Menu de ${user.name}`}>
            <span className="grid size-6 place-items-center rounded-full bg-primary/15 text-primary">
              <UserRound className="size-3.5" aria-hidden />
            </span>
            <span className="hidden sm:inline">{user.name}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="text-sm text-foreground">{user.name}</span>
            <span>
              {user.jobTitle ? `${user.jobTitle} · ` : ""}
              {user.roleLabel} (perfil fictício)
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/entrar">
              <Repeat aria-hidden /> Trocar de perfil
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={pending} onSelect={() => startTransition(() => signOut())}>
            <LogOut aria-hidden /> Sair da demonstração
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

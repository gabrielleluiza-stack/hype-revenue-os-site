import Link from "next/link";

import { BrandLogo } from "@/components/layout/brand-logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { TopBar } from "@/components/layout/top-bar";
import { requireOrgContext } from "@/core/tenant/context";

export default async function OrganizationLayout({ children, params }: LayoutProps<"/app/[org]">) {
  const { org: slug } = await params;
  // ADR-004/005: organização que não existe ou da qual o usuário não é membro responde 404.
  const ctx = await requireOrgContext(slug);
  const org = ctx.organization;
  const organizations = ctx.organizations.map(({ slug, name }) => ({ slug, name }));

  return (
    <div className="flex flex-1">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 overflow-y-auto border-r bg-sidebar p-4 lg:flex">
        <Link href={`/app/${org.slug}`} className="flex items-center gap-3 px-2 pt-2" aria-label="Command Center">
          <BrandLogo size="sm" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-base font-bold tracking-tight">Revenue OS</span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Hype Consultorias</span>
          </span>
        </Link>
        <SidebarNav org={org.slug} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          current={{ slug: org.slug, name: org.name }}
          organizations={organizations}
          user={{ name: ctx.user.fullName, roleLabel: ctx.roleNames.join(", "), jobTitle: ctx.jobTitle }}
        />
        <main id="conteudo" className="flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12">
          {children}
        </main>
      </div>
      <MobileNav org={org.slug} />
    </div>
  );
}

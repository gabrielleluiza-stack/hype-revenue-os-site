import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";

import { BrandLogo } from "@/components/layout/brand-logo";
import { MARKETING_NAV } from "@/components/layout/marketing-nav";
import { SITE, mailLink, whatsappLink } from "@/lib/site";

export function MarketingFooter() {
  return (
    <footer className="mt-auto border-t bg-sidebar">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-3">
        <div className="flex flex-col gap-3">
          <BrandLogo size="lg" alt="Hype" />
          <p className="max-w-xs text-sm text-muted-foreground">
            {SITE.product}: {SITE.tagline} Um produto da {SITE.company}.
          </p>
        </div>
        <nav aria-label="Rodapé" className="grid grid-cols-2 content-start gap-1 text-sm">
          {MARKETING_NAV.map((item) => (
            <Link key={item.href} href={item.href} className="py-1.5 font-medium hover:underline">
              {item.label}
            </Link>
          ))}
          <Link href="/privacidade" className="py-1.5 font-medium hover:underline">
            Privacidade
          </Link>
          <Link href="/entrar" className="py-1.5 font-medium hover:underline">
            Entrar
          </Link>
        </nav>
        <div className="flex flex-col gap-3 text-sm">
          <h2 className="text-base font-bold">Fale com a Hype</h2>
          <a className="flex items-center gap-2 break-all hover:underline" href={mailLink("Hype Revenue OS", "")}>
            <Mail className="size-4" aria-hidden />
            {SITE.email}
          </a>
          <a
            className="flex items-center gap-2 hover:underline"
            href={whatsappLink("Olá! Quero saber mais sobre o Hype Revenue OS.")}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle className="size-4" aria-hidden />
            WhatsApp {SITE.phoneDisplay}
          </a>
        </div>
      </div>
      <p className="mx-auto w-full max-w-6xl border-t px-5 py-5 text-xs text-muted-foreground sm:px-8">
        © 2026 {SITE.company}. Ambiente local de desenvolvimento.
      </p>
    </footer>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Building2 } from "lucide-react";

import { getSessionUser } from "@/core/identity/session";
import { listOrganizationsFor } from "@/core/tenant/organizations";
import { readDemoDb } from "@/demo/store";

export const metadata: Metadata = { title: "Organizações" };

export default async function OrganizationPickerPage() {
  const user = await getSessionUser();
  if (!user) redirect("/entrar?next=/app");
  const organizations = listOrganizationsFor(readDemoDb(), user.id);

  return (
    <main id="conteudo" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 py-12 sm:px-8">
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Olá, {user.fullName.split(" ")[0]}</p>
        <h1 className="text-3xl font-bold">Escolha a organização</h1>
      </div>
      <ul className="flex flex-col gap-3">
        {organizations.map((org) => (
          <li key={org.slug}>
            <Link
              href={`/app/${org.slug}`}
              className="flex items-center gap-4 rounded-2xl border p-5 transition hover:border-primary/50"
            >
              <Building2 className="size-6 shrink-0" aria-hidden />
              <span className="flex flex-1 flex-col">
                <span className="font-semibold">{org.name}</span>
                <span className="text-sm text-muted-foreground">
                  {org.segment} · {org.headcount} pessoas
                </span>
              </span>
              <ArrowRight className="size-5" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

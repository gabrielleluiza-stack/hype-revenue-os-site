import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";

import { enterDemo } from "@/app/(auth)/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { config } from "@/core/config/env";
import { demoLoginCards } from "@/demo/fixtures/profiles";

export const metadata: Metadata = { title: "Entrar" };

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : "";

  if (config.dataSource !== "demo") {
    return (
      <section className="flex max-w-xl flex-col gap-4">
        <h1 className="text-3xl font-bold">Entrar</h1>
        <p>
          O login com e-mail e senha pelo Supabase local ainda não foi implementado (etapa do Supabase). Para ver a
          aplicação agora, use <code>DATA_SOURCE=demo</code> no <code>.env.local</code> e reinicie o servidor.
        </p>
      </section>
    );
  }

  return (
    <>
      <section className="flex flex-col gap-4">
        <Badge variant="accent">Modo demonstração</Badge>
        <h1 className="text-3xl font-bold sm:text-4xl">Escolha um perfil para explorar</h1>
        <div role="note" className="flex max-w-3xl gap-3 rounded-2xl border border-border-strong p-4">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p className="text-sm">
            <strong>Isto não é um login.</strong> Não há senha nem segurança: qualquer pessoa neste computador pode escolher
            qualquer perfil. Os dados são fictícios e ficam só nesta máquina. O login real chega na etapa do Supabase.
          </p>
        </div>
      </section>
      <ul className="grid gap-4 md:grid-cols-2">
        {demoLoginCards.map((p) => (
          <li key={p.profile.id} className="flex flex-col gap-3 rounded-2xl border p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold">{p.profile.full_name}</h2>
              <Badge variant="outline">{p.roleLabel}</Badge>
            </div>
            <p className="text-sm font-semibold">{p.jobTitle}</p>
            <p className="flex-1 text-sm text-muted-foreground">{p.description}</p>
            <form action={enterDemo}>
              <input type="hidden" name="profileId" value={p.profile.id} />
              <input type="hidden" name="next" value={nextPath} />
              <Button type="submit" className="w-full sm:w-auto">
                Entrar como {p.profile.full_name.split(" ")[0]}
              </Button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}

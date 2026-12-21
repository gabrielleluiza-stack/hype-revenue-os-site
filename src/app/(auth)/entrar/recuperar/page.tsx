import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function RecuperarPage() {
  return (
    <section className="flex max-w-xl flex-col gap-4">
      <h1 className="text-3xl font-bold">Recuperar senha</h1>
      <p>
        No modo demonstração não existem senhas, então não há o que recuperar. A recuperação por e-mail chega junto com o
        login real, na etapa do Supabase.
      </p>
      <Button asChild variant="outline" className="self-start">
        <Link href="/entrar">Voltar para a escolha de perfil</Link>
      </Button>
    </section>
  );
}

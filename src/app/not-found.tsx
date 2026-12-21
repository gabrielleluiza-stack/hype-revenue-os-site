import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="conteudo" className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-5 py-20">
      <p className="text-sm font-semibold text-muted-foreground">Erro 404</p>
      <h1 className="text-4xl font-bold">Página não encontrada</h1>
      <p className="text-muted-foreground">O endereço não existe ou você não tem acesso a ele.</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/">Ir para o site</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/app">Ir para a área privada</Link>
        </Button>
      </div>
    </main>
  );
}

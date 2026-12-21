import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Plus, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { can } from "@/core/authorization";
import { requireOrgContext } from "@/core/tenant/context";
import { EMPLOYMENT_STATUS_LABEL, orgQueries } from "@/domains/org";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pessoas" };

export default async function PessoasPage({ params, searchParams }: PageProps<"/app/[org]/configuracoes/pessoas">) {
  const { org } = await params;
  const { departamento } = await searchParams;
  const { authz } = await requireOrgContext(org);
  const all = orgQueries.directory(authz);
  const base = `/app/${org}/configuracoes/pessoas`;

  const departments = [...new Map(all.filter((p) => p.departmentId).map((p) => [p.departmentId!, p.departmentName!])).entries()].sort(
    (a, b) => a[1].localeCompare(b[1], "pt-BR"),
  );
  const filter = typeof departamento === "string" && departments.some(([id]) => id === departamento) ? departamento : null;
  const people = filter ? all.filter((p) => p.departmentId === filter) : all;

  return (
    <section aria-labelledby="titulo-pessoas" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-pessoas" className="text-xl font-bold">
            Pessoas ({people.length})
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Pessoa é diferente de usuário: quem não acessa o sistema também aparece aqui. Todo membro vê nome, cargo,
            departamento e gestor. E-mail e datas dependem do seu papel.
          </p>
        </div>
        {can(authz, "people.person.manage") && (
          <Button asChild>
            <Link href={`${base}/nova`}>
              <Plus aria-hidden />
              Nova pessoa
            </Link>
          </Button>
        )}
      </div>

      <nav aria-label="Filtrar por departamento" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-2">
          {[["", "Todos"] as const, ...departments].map(([id, name]) => {
            const active = (filter ?? "") === id;
            return (
              <li key={id || "todos"}>
                <Link
                  href={id ? `${base}?departamento=${id}` : base}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center rounded-full border px-3 text-sm",
                    active ? "border-primary/50 bg-accent font-semibold" : "hover:border-primary/50",
                  )}
                >
                  {name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <ul className="divide-y rounded-2xl border">
        {people.map((p) => (
          <li key={p.id}>
            <Link
              href={`${base}/${p.id}`}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 p-4 transition hover:bg-secondary md:grid-cols-[2fr_1.5fr_1.5fr_auto]"
            >
              <span className="flex min-w-0 items-center gap-3">
                <UserRound className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold">
                    {p.fullName}
                    {p.isMe && <span className="font-normal text-muted-foreground"> (você)</span>}
                  </span>
                  <span className="truncate text-sm text-muted-foreground">{p.jobTitle ?? "Sem cargo"}</span>
                </span>
              </span>
              <span className="col-start-1 row-start-2 truncate pl-8 text-sm md:col-start-auto md:row-start-auto md:pl-0">
                {p.departmentName ?? "Sem departamento"}
              </span>
              <span className="hidden truncate text-sm text-muted-foreground md:block">
                {p.managerName ? `Gestor(a): ${p.managerName}` : "Sem gestor(a)"}
              </span>
              <span className="row-span-2 flex items-center gap-2 md:row-span-1">
                {p.employmentStatus !== "active" && (
                  <Badge variant={p.employmentStatus === "terminated" ? "secondary" : "outline"}>
                    {EMPLOYMENT_STATUS_LABEL[p.employmentStatus]}
                  </Badge>
                )}
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

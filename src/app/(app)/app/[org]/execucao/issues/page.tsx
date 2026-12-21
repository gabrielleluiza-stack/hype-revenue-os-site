import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, ListChecks, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import { ISSUE_STATUS_LABEL, executionQueries } from "@/domains/execution";
import { cn } from "@/lib/utils";

import { setIssueRankAction } from "./actions";
import { RankForm } from "./_components/issue-forms";

export const metadata: Metadata = { title: "Issues da equipe" };

type Item = ReturnType<typeof executionQueries.issuesBoard>["weekly"][number];

/** Tela 6: issues da equipe (HU-EXE-08). */
export default async function IssuesPage({ params, searchParams }: PageProps<"/app/[org]/execucao/issues">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const board = executionQueries.issuesBoard(authz, { teamId: typeof sp.equipe === "string" ? sp.equipe : undefined });
  const base = `/app/${org}/execucao/issues`;

  if (!board.team) {
    return (
      <section className="rounded-2xl border p-8">
        <h2 className="text-xl font-bold">Nenhuma lista de issues no seu escopo</h2>
        <p className="text-muted-foreground">As issues ficam nas listas das equipes. Peça para ser incluída numa equipe.</p>
      </section>
    );
  }
  const team = board.team;
  const newHref = `${base}/nova?equipe=${team.id}`;

  const row = (i: Item, rankable: boolean) => (
    <li key={i.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={cn(
            "mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold",
            i.rank ? "border-primary bg-primary text-primary-foreground" : "border-dashed text-muted-foreground",
          )}
          aria-label={i.rank ? `Top ${i.rank}` : "Sem posição no top 3"}
        >
          {i.rank ?? "–"}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <Link href={`${base}/${i.id}`} className="font-semibold hover:underline">
            {i.title}
          </Link>
          <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>Registrada por {i.raisedBy}</span>
            <span>há {i.ageDays} dia(s)</span>
            {i.tasks > 0 && (
              <span className="inline-flex items-center gap-1">
                <ListChecks className="size-3.5" aria-hidden />
                {i.tasks} tarefa(s)
              </span>
            )}
            {i.old && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 text-xs font-semibold text-foreground">
                <CalendarClock className="size-3.5" aria-hidden />
                Aberta há mais de 30 dias
              </span>
            )}
          </span>
        </div>
      </div>
      {rankable && board.canResolve && <RankForm action={setIssueRankAction.bind(null, org)} issueId={i.id} rank={i.rank} title={i.title} />}
    </li>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold">Issues · {team.name}</h2>
          <p className="text-sm text-muted-foreground">
            {board.weekly.length} na lista semanal · {board.quarterly.length} na trimestral · top 3 com {board.ranksTaken.length} de 3 posições ocupadas
          </p>
        </div>
        {board.canCreate && (
          <Button asChild>
            <Link href={newHref}>
              <Plus aria-hidden />
              Registrar issue
            </Link>
          </Button>
        )}
      </div>

      {board.teams.length > 1 && (
        <nav aria-label="Equipes" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex w-max gap-2">
            {board.teams.map((t) => (
              <li key={t.id}>
                <Link
                  href={`${base}?equipe=${t.id}`}
                  aria-current={t.id === team.id ? "page" : undefined}
                  className={cn("inline-flex h-9 items-center rounded-full border px-3 text-sm font-semibold transition", t.id === team.id ? "border-primary bg-primary/10" : "hover:border-primary/50")}
                >
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <section aria-labelledby="semanal" className="flex flex-col gap-3">
        <h3 id="semanal" className="text-lg font-bold">
          Lista semanal
        </h3>
        {board.weekly.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed p-6">
            <p className="font-semibold">Nenhuma issue aberta</p>
            {board.canCreate && (
              <Button asChild variant="outline">
                <Link href={newHref}>Registrar issue</Link>
              </Button>
            )}
          </div>
        ) : (
          <ol className="divide-y rounded-2xl border">{board.weekly.map((i) => row(i, true))}</ol>
        )}
        {board.canResolve && (
          <p className="text-xs text-muted-foreground">O top 3 abre a discussão da próxima reunião. Para dar uma posição ocupada, libere-a antes na issue que a tem.</p>
        )}
      </section>

      <section aria-labelledby="trimestral" className="flex flex-col gap-3">
        <h3 id="trimestral" className="text-lg font-bold">
          Lista trimestral
        </h3>
        {board.quarterly.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed p-6 text-sm text-muted-foreground">Nada guardado para o planejamento trimestral.</p>
        ) : (
          <ul className="divide-y rounded-2xl border">{board.quarterly.map((i) => row(i, false))}</ul>
        )}
      </section>

      {board.closed.length > 0 && (
        <section aria-labelledby="encerradas" className="flex flex-col gap-3">
          <h3 id="encerradas" className="text-lg font-bold">
            Encerradas recentemente
          </h3>
          <ul className="divide-y rounded-2xl border">
            {board.closed.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                <Link href={`${base}/${i.id}`} className="font-semibold hover:underline">
                  {i.title}
                </Link>
                <span className="rounded-full border px-2.5 py-0.5 text-xs font-semibold">{ISSUE_STATUS_LABEL[i.status]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

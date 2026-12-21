import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, CircleCheck, CircleDashed, ListTodo, MessageSquareWarning } from "lucide-react";

import { PriorityStatusBadge } from "@/components/execution/priority-status";
import { ModuleHeader } from "@/components/layout/module-header";
import { findModule } from "@/components/layout/modules";
import { ValueStatusBadge } from "@/components/metrics/value-status";
import { requireOrgContext } from "@/core/tenant/context";
import { PRIORITY_STATUS_LABEL, executionQueries } from "@/domains/execution";
import { metricsQueries } from "@/domains/metrics";

export const metadata: Metadata = { title: "Command Center" };

const day = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

/**
 * Tela 12, Command Center fixo da E2: prioridades da empresa por status, painel da empresa,
 * issues abertas por equipe e tarefas vencidas por pessoa, mais a orientação de configuração inicial.
 */
export default async function CommandCenterPage({ params }: PageProps<"/app/[org]">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const cc = executionQueries.commandCenter(authz);
  const base = `/app/${org}`;

  const scorecards = metricsQueries.grid(authz).scorecards;
  const companyCard = scorecards.find((s) => s.teamId === null) ?? scorecards[0] ?? null;
  const grid = companyCard ? metricsQueries.grid(authz, { scorecardId: companyCard.id }) : null;
  // A semana corrente está em andamento: o painel mostra a última semana fechada.
  const lastWeekIdx = grid ? grid.weeks.findIndex((w) => w.current) - 1 : -1;
  const lastWeek = grid && lastWeekIdx >= 0 ? grid.weeks[lastWeekIdx] : null;

  const goals = cc.companyGoals.map((g) => ({ ...g, progress: g.metricId ? metricsQueries.goalProgress(authz, { metricId: g.metricId, subject: g.subject, endsOn: g.endsOn }) : null }));
  const pendingSetup = cc.setup.filter((s) => !s.done);
  const when = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: cc.timezone, weekday: "long", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader module={findModule("")} />

      {pendingSetup.length > 0 && (
        <section aria-labelledby="configuracao" className="flex flex-col gap-3 rounded-2xl border-2 border-dashed p-5">
          <h2 id="configuracao" className="text-lg font-bold">
            Configuração inicial
          </h2>
          <p className="text-sm text-muted-foreground">O Command Center se preenche à medida que a empresa monta a rotina de gestão.</p>
          <ul className="flex flex-col gap-2">
            {cc.setup.map((s) => (
              <li key={s.key} className="flex flex-wrap items-center gap-2 text-sm">
                {s.done ? <CircleCheck className="size-4 text-status-on-track" aria-hidden /> : <CircleDashed className="size-4 text-status-no-data" aria-hidden />}
                <span className={s.done ? "text-muted-foreground line-through" : "font-medium"}>
                  <span className="sr-only">{s.done ? "Feito: " : "Falta: "}</span>
                  {s.label}
                </span>
                {!s.done && s.allowed && (
                  <Link href={`${base}/${s.path}`} className="font-semibold underline">
                    Fazer agora
                  </Link>
                )}
                {!s.done && !s.allowed && <span className="text-muted-foreground">(quem administra a organização faz)</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="prioridades" className="flex flex-col gap-3 rounded-2xl border p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="prioridades" className="text-lg font-bold">
              Prioridades da empresa
            </h2>
            {cc.cycle && <span className="text-sm text-muted-foreground">{cc.cycle.name}, até {day(cc.cycle.endsOn)}</span>}
          </div>
          {cc.prioritiesByStatus.length === 0 ? (
            <p className="text-sm text-muted-foreground">{cc.cycle ? "Nenhuma prioridade da empresa neste trimestre." : "Nenhum trimestre ativo."}</p>
          ) : (
            cc.prioritiesByStatus.map((group) => (
              <div key={group.status} className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold">
                  {PRIORITY_STATUS_LABEL[group.status]} ({group.items.length})
                </h3>
                <ul className="flex flex-col gap-2">
                  {group.items.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                      <Link href={`${base}/execucao/prioridades/${p.id}`} className="text-sm font-medium hover:underline">
                        {p.title}
                      </Link>
                      <span className="flex items-center gap-2 text-xs text-muted-foreground">
                        {p.ownerName}
                        <PriorityStatusBadge status={p.status} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>

        <section aria-labelledby="painel-empresa" className="flex flex-col gap-3 rounded-2xl border p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="painel-empresa" className="text-lg font-bold">
              {companyCard ? companyCard.name : "Painel da empresa"}
            </h2>
            {lastWeek && <span className="text-sm text-muted-foreground">{lastWeek.label}</span>}
          </div>
          {!grid || grid.rows.length === 0 || lastWeekIdx < 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum indicador que seu papel possa ver.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {grid.rows.map((r) => {
                const c = r.cells[lastWeekIdx];
                return (
                  <li key={r.itemId} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span>
                      <span className="font-medium">{r.metric.name}</span>
                      {r.subject.kind !== "company" ? <span className="text-muted-foreground"> · {r.subject.label}</span> : null}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="tabular-nums">
                        {c.display}
                        {c.targetDisplay ? <span className="text-muted-foreground"> / {c.targetDisplay}</span> : null}
                      </span>
                      <ValueStatusBadge status={c.status} />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <Link href={`${base}/execucao/painel${companyCard ? `?painel=${companyCard.id}` : ""}`} className="w-fit text-sm font-semibold hover:underline">
            Abrir o painel semanal
          </Link>
        </section>

        <section aria-labelledby="issues-equipe" className="flex flex-col gap-3 rounded-2xl border p-5">
          <h2 id="issues-equipe" className="flex items-center gap-2 text-lg font-bold">
            <MessageSquareWarning className="size-5" aria-hidden />
            Issues abertas por equipe
          </h2>
          {cc.issuesByTeam.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma issue aberta nas equipes que você vê.</p>
          ) : (
            <ul className="divide-y">
              {cc.issuesByTeam.map((t) => (
                <li key={t.teamId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <Link href={`${base}/execucao/issues?equipe=${t.teamId}`} className="font-medium hover:underline">
                    {t.teamName}
                  </Link>
                  <span className="text-muted-foreground">
                    {t.weekly} da semana · {t.quarterly} do trimestre
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="vencidas" className="flex flex-col gap-3 rounded-2xl border p-5">
          <h2 id="vencidas" className="flex items-center gap-2 text-lg font-bold">
            <ListTodo className="size-5" aria-hidden />
            Tarefas vencidas por pessoa
          </h2>
          {cc.overdueByPerson.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma tarefa vencida no seu escopo.</p>
          ) : (
            <ul className="divide-y">
              {cc.overdueByPerson.map((p) => (
                <li key={p.userId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span className="font-medium">{p.name}</span>
                  <span className="text-status-off-track">
                    {p.count} vencida(s), a mais antiga desde {day(p.oldestDueOn)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href={`${base}/tarefas`} className="w-fit text-sm font-semibold hover:underline">
            Abrir minhas tarefas
          </Link>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="objetivos-empresa" className="flex flex-col gap-3 rounded-2xl border p-5">
          <h2 id="objetivos-empresa" className="text-lg font-bold">
            Objetivos da empresa
          </h2>
          {goals.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum objetivo ativo da empresa.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {goals.map((g) => (
                <li key={g.id} className="flex flex-col gap-1">
                  <Link href={`${base}/metas/objetivos/${g.id}`} className="text-sm font-medium hover:underline">
                    {g.title}
                  </Link>
                  {g.progress && !g.progress.restricted ? (
                    <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <ValueStatusBadge status={g.progress.status} />
                      {g.progress.value ?? "sem valor"}
                      {g.progress.target ? ` / meta ${g.progress.target}` : ""}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">Até {day(g.endsOn)}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="rotina" className="flex flex-col gap-3 rounded-2xl border p-5">
          <h2 id="rotina" className="flex items-center gap-2 text-lg font-bold">
            <CalendarClock className="size-5" aria-hidden />
            Rotina
          </h2>
          {cc.nextMeeting ? (
            <Link href={`${base}/execucao/reunioes/${cc.nextMeeting.id}`} className="text-sm hover:underline">
              <span className="font-semibold">{cc.nextMeeting.status === "in_progress" ? "Reunião em andamento" : "Próxima reunião"}:</span> {cc.nextMeeting.teamName}
              {cc.nextMeeting.status === "scheduled" ? `, ${when(cc.nextMeeting.scheduledFor)}` : ""}
            </Link>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma reunião agendada nas equipes que você vê.</p>
          )}
          {cc.plan ? (
            <div className="flex flex-col gap-1 text-sm">
              <Link href={`${base}/execucao/plano`} className="font-semibold hover:underline">
                Plano Estratégico, versão {cc.plan.version}
              </Link>
              {cc.plan.purpose && <p className="text-muted-foreground">{cc.plan.purpose}</p>}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">O Plano Estratégico ainda não foi publicado.</p>
          )}
        </section>
      </div>
    </div>
  );
}

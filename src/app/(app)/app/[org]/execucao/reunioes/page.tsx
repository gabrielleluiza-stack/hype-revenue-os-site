import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, Pencil, Plus, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import { MEETING_STATUS_LABEL, WEEKDAY_LABEL, executionQueries } from "@/domains/execution";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reuniões" };

const when = (iso: string, tz: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: tz, weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const rating = (n: number | null) => (n === null ? "sem notas" : `nota ${n.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}`);

/** Tela 10, Reuniões: séries e histórico (HU-EXE-09). */
export default async function ReunioesPage({ params, searchParams }: PageProps<"/app/[org]/execucao/reunioes">) {
  const { org } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const data = executionQueries.meetingsHome(authz, { teamId: typeof sp.equipe === "string" ? sp.equipe : undefined });
  const base = `/app/${org}/execucao/reunioes`;
  const tz = data.timezone;

  if (!data.team)
    return <p className="rounded-2xl border p-6 text-sm">Seu papel não vê reuniões de nenhuma equipe.</p>;

  return (
    <div className="flex flex-col gap-6">
      {sp.serie === "salva" && (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
          Série salva. A próxima reunião já está agendada.
        </p>
      )}
      {data.teams.length > 1 && (
        <nav aria-label="Equipes" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex w-max gap-2">
            {data.teams.map((t) => (
              <li key={t.id}>
                <Link
                  href={`${base}?equipe=${t.id}`}
                  aria-current={t.id === data.team!.id ? "page" : undefined}
                  className={cn("inline-flex rounded-full border-2 px-3 py-1 text-sm font-semibold", t.id === data.team!.id ? "border-primary bg-primary text-primary-foreground" : "hover:bg-secondary")}
                >
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Reuniões · {data.team.name}</h2>
        {data.canManage && (
          <Button asChild>
            <Link href={`${base}/serie/nova?equipe=${data.team.id}`}>
              <Plus aria-hidden />
              Nova série
            </Link>
          </Button>
        )}
      </div>

      {data.live.map((m) => (
        <Link key={m.id} href={`${base}/${m.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-status-on-track p-5 hover:bg-secondary">
          <span className="font-bold">Reunião em andamento: {m.seriesName ?? m.teamName}</span>
          <span className="text-sm font-semibold text-status-on-track">Entrar</span>
        </Link>
      ))}

      {data.series.length === 0 ? (
        <section className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed p-6">
          <h3 className="text-lg font-bold">Nenhuma série de reuniões nesta equipe</h3>
          <p className="text-muted-foreground">Uma série define dia, hora, quem facilita e os blocos da pauta.</p>
          {data.canManage && (
            <Button asChild>
              <Link href={`${base}/serie/nova?equipe=${data.team.id}`}>Criar série com o modelo da Hype</Link>
            </Button>
          )}
        </section>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {data.series.map((s) => (
            <li key={s.id} className="flex flex-col gap-3 rounded-2xl border p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">{s.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {WEEKDAY_LABEL[s.weekday]}, {s.startTime} · {s.duration} min · facilita {s.facilitator}
                    {s.noteTaker ? ` · anota ${s.noteTaker}` : ""}
                  </p>
                </div>
                {s.canManage && (
                  <Button asChild variant="outline" size="icon">
                    <Link href={`${base}/serie/${s.id}`}>
                      <Pencil aria-hidden />
                      <span className="sr-only">Editar a série {s.name}</span>
                    </Link>
                  </Button>
                )}
              </div>
              <p className="text-sm">{s.blocks.map((b) => `${b.label} ${b.minutes}`).join(" · ")}</p>
              {s.next && (
                <Link href={`${base}/${s.next.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary px-4 py-3 hover:underline">
                  <span className="flex items-center gap-2 font-semibold">
                    <CalendarClock className="size-4" aria-hidden />
                    Próxima: {when(s.next.scheduledFor, tz)}
                  </span>
                  <span className="text-sm">{MEETING_STATUS_LABEL[s.next.status]}</span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="historico" className="flex flex-col gap-3">
        <h3 id="historico" className="text-lg font-bold">
          Histórico
        </h3>
        {data.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma reunião encerrada ainda.</p>
        ) : (
          <ul className="divide-y rounded-2xl border">
            {data.history.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                <Link href={`${base}/${m.id}`} className="font-semibold hover:underline">
                  {when(m.scheduledFor, tz)}
                </Link>
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  {m.status === "completed" ? (
                    <>
                      <Star className="size-4" aria-hidden />
                      {rating(m.averageRating)} · {m.present} presente(s)
                    </>
                  ) : (
                    MEETING_STATUS_LABEL[m.status]
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

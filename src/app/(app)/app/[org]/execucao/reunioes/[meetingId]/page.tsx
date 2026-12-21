import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheckBig, Megaphone, Star } from "lucide-react";

import { PriorityStatusBadge } from "@/components/execution/priority-status";
import { TaskStatusBadge } from "@/components/execution/task-status";
import { ValueStatusBadge } from "@/components/metrics/value-status";
import { requireOrgContext } from "@/core/tenant/context";
import {
  ANNOUNCEMENT_KIND_LABEL,
  ATTENDANCE_LABEL,
  ISSUE_OUTCOME_LABEL,
  MEETING_STATUS_LABEL,
  PRIORITY_STATUS_LABEL,
  executionQueries,
} from "@/domains/execution";
import { metricsQueries } from "@/domains/metrics";

import {
  addAnnouncementAction,
  cancelMeetingAction,
  carryOverAction,
  convertAnnouncementAction,
  createIssueInMeetingAction,
  createTaskInMeetingAction,
  dropInMeetingAction,
  endMeetingAction,
  rateMeetingAction,
  resolveInMeetingAction,
  setAttendanceAction,
  setBlockAction,
  startMeetingAction,
} from "../actions";
import { BlockTimer } from "../_components/block-timer";
import { LiveRefresh } from "../_components/live-refresh";
import {
  AnnouncementForm,
  AttendanceForm,
  BlockBar,
  CancelMeetingForm,
  ConvertAnnouncementButton,
  EndMeetingForm,
  MeetingIssueActions,
  QuickIssueForm,
  QuickTaskForm,
  RatingForm,
  StartMeetingForm,
} from "../_components/meeting-forms";

export const metadata: Metadata = { title: "Reunião semanal" };

const DONE: Record<string, string> = {
  iniciada: "Reunião iniciada. Quem abrir esta página acompanha o bloco atual.",
  encerrada: "Reunião encerrada. Os presentes receberam a ata e a próxima reunião foi agendada.",
  cancelada: "Reunião cancelada. A próxima da série já está agendada.",
};

const day = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
const num = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

type Detail = NonNullable<ReturnType<typeof executionQueries.meeting>>;

/** Tela 5, Reunião Semanal de Gestão: conduzir (HU-EXE-10) e encerrar (HU-EXE-11). Fora do escopo: 404. */
export default async function ReuniaoPage({ params, searchParams }: PageProps<"/app/[org]/execucao/reunioes/[meetingId]">) {
  const { org, meetingId } = await params;
  const sp = await searchParams;
  const { authz } = await requireOrgContext(org);
  const m = executionQueries.meeting(authz, meetingId);
  if (!m) notFound();
  const when = (iso: string) =>
    new Date(iso).toLocaleString("pt-BR", { timeZone: m.timezone, weekday: "long", day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" });
  const title = m.seriesName ?? `Reunião de ${m.teamName}`;

  return (
    <div className="flex flex-col gap-6">
      {m.status === "in_progress" && <LiveRefresh />}
      <Link href={`/app/${org}/execucao/reunioes?equipe=${m.teamId}`} className="inline-flex w-fit items-center gap-1 text-sm font-semibold hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        Voltar às reuniões de {m.teamName}
      </Link>
      {typeof sp.feito === "string" && sp.feito in DONE && (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
          {DONE[sp.feito]}
        </p>
      )}

      <header className="flex flex-col gap-2">
        <span className="w-fit rounded-full border-2 px-2.5 py-0.5 text-xs font-semibold">{MEETING_STATUS_LABEL[m.status]}</span>
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-sm text-muted-foreground">
          {when(m.scheduledFor)} · facilita {m.facilitator}
        </p>
      </header>

      {m.status === "scheduled" && <Scheduled org={org} m={m} />}
      {m.status === "in_progress" && <Live org={org} m={m} authz={authz} block={typeof sp.bloco === "string" ? Number(sp.bloco) : null} />}
      {m.status === "completed" && <Minutes org={org} m={m} />}
      {m.status === "canceled" && <p className="rounded-2xl border p-5 text-sm">Esta reunião foi cancelada.</p>}
    </div>
  );
}

function Scheduled({ org, m }: { org: string; m: Detail }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <section aria-labelledby="pauta" className="flex flex-col gap-3 rounded-2xl border p-5">
        <h3 id="pauta" className="text-lg font-bold">
          Pauta
        </h3>
        <ol className="flex flex-col gap-2">
          {m.agenda.map((b) => (
            <li key={b.index} className="flex justify-between gap-3 rounded-xl bg-secondary px-4 py-2 text-sm">
              <span className="font-semibold">{b.label}</span>
              <span>{b.minutes} min</span>
            </li>
          ))}
        </ol>
      </section>
      <aside className="flex flex-col gap-4">
        {m.can.start ? (
          <>
            <div className="flex flex-col gap-3 rounded-2xl border p-5">
              <h3 className="text-lg font-bold">Começar</h3>
              <p className="text-sm text-muted-foreground">A pauta é copiada da série e cada bloco traz os dados da equipe.</p>
              <StartMeetingForm action={startMeetingAction.bind(null, org)} meetingId={m.id} />
            </div>
            <CancelMeetingForm action={cancelMeetingAction.bind(null, org)} meetingId={m.id} />
          </>
        ) : (
          <p className="rounded-2xl border p-5 text-sm">A reunião começa quando {m.facilitator} ou quem gerencia as reuniões da equipe iniciar.</p>
        )}
      </aside>
    </div>
  );
}

function Live({ org, m, authz, block }: { org: string; m: Detail; authz: Parameters<typeof metricsQueries.grid>[0]; block: number | null }) {
  const shown = m.agenda.find((b) => b.index === block) ?? m.agenda.find((b) => b.current) ?? m.agenda[0];
  const openIssues = m.issues.filter((i) => i.status === "open").map((i) => ({ value: i.id, label: i.title }));
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <BlockBar action={setBlockAction.bind(null, org)} meetingId={m.id} blocks={m.agenda} conduct={m.can.conduct} />
        {m.currentBlock?.startedAt && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold">Agora: {m.currentBlock.label}</p>
            <BlockTimer startedAt={m.currentBlock.startedAt} minutes={m.currentBlock.minutes} />
          </div>
        )}
        {!m.can.conduct && (
          <nav aria-label="Ver outro bloco" className="flex flex-wrap gap-2 text-sm">
            {m.agenda.map((b) => (
              <Link key={b.index} href={`?bloco=${b.index}`} className="underline" aria-current={b.index === shown.index ? "page" : undefined}>
                Ver {b.label.toLowerCase()}
              </Link>
            ))}
          </nav>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <section aria-labelledby="bloco" className="flex flex-col gap-4">
          <h3 id="bloco" className="text-xl font-bold">
            {shown.label}
          </h3>
          <BlockContent org={org} m={m} type={shown.type} authz={authz} />
        </section>

        <aside className="flex flex-col gap-4">
          <section aria-labelledby="presenca" className="flex flex-col gap-3 rounded-2xl border p-5">
            <h3 id="presenca" className="text-lg font-bold">
              Presença
            </h3>
            {m.can.conduct ? (
              m.attendees.map((a) => (
                <AttendanceForm key={a.userId} action={setAttendanceAction.bind(null, org)} meetingId={m.id} userId={a.userId} name={a.name} attendance={a.attendance} />
              ))
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                {m.attendees.map((a) => (
                  <li key={a.userId}>
                    {a.name}: {ATTENDANCE_LABEL[a.attendance].toLowerCase()}
                  </li>
                ))}
              </ul>
            )}
          </section>
          {m.can.createIssue && <QuickIssueForm action={createIssueInMeetingAction.bind(null, org)} meetingId={m.id} teamId={m.teamId} />}
          {m.can.conduct && m.can.createTask && (
            <QuickTaskForm action={createTaskInMeetingAction.bind(null, org)} meetingId={m.id} assignees={m.assignees} issues={openIssues} defaultDue={m.defaultDue} today={m.today} />
          )}
        </aside>
      </div>
    </div>
  );
}

function BlockContent({ org, m, type, authz }: { org: string; m: Detail; type: Detail["agenda"][number]["type"]; authz: Parameters<typeof metricsQueries.grid>[0] }) {
  switch (type) {
    case "opening":
      return <p className="max-w-prose text-muted-foreground">Confirme quem está presente, o tempo de cada bloco e o que a equipe precisa sair decidindo hoje.</p>;
    case "indicators":
      return <Indicators org={org} teamId={m.teamId} authz={authz} />;
    case "priorities":
      return m.priorities.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma prioridade da equipe no ciclo ativo.</p>
      ) : (
        <ul className="divide-y rounded-2xl border">
          {m.priorities.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
              <span className="flex flex-col">
                <Link href={`/app/${org}/execucao/prioridades/${p.id}`} className="font-semibold hover:underline">
                  {p.title}
                </Link>
                <span className="text-sm text-muted-foreground">{p.owner}</span>
              </span>
              <PriorityStatusBadge status={p.status} />
            </li>
          ))}
        </ul>
      );
    case "announcements":
      return (
        <div className="flex flex-col gap-4">
          {m.announcements.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum aviso ainda.</p>
          ) : (
            <ul className="divide-y rounded-2xl border">
              {m.announcements.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <span className="flex flex-col">
                    <span>{a.text}</span>
                    <span className="text-sm text-muted-foreground">
                      {ANNOUNCEMENT_KIND_LABEL[a.kind]} · {a.author}
                    </span>
                  </span>
                  {a.convertedIssueId ? (
                    <Link href={`/app/${org}/execucao/issues/${a.convertedIssueId}`} className="text-sm underline">
                      Virou issue
                    </Link>
                  ) : (
                    m.can.conduct && m.can.createIssue && <ConvertAnnouncementButton action={convertAnnouncementAction.bind(null, org)} announcementId={a.id} text={a.text} />
                  )}
                </li>
              ))}
            </ul>
          )}
          {m.can.participate && <AnnouncementForm action={addAnnouncementAction.bind(null, org)} meetingId={m.id} />}
        </div>
      );
    case "tasks_review":
      return !m.previousMeeting ? (
        <p className="text-sm text-muted-foreground">Esta é a primeira reunião da equipe: não há tarefas da reunião anterior.</p>
      ) : m.reviewTasks.length === 0 ? (
        <p className="text-sm text-muted-foreground">A reunião anterior não criou tarefas.</p>
      ) : (
        <ul className="divide-y rounded-2xl border">
          {m.reviewTasks.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
              <span className="flex flex-col">
                <Link href={`/app/${org}/tarefas/${t.id}`} className="font-semibold hover:underline">
                  {t.title}
                </Link>
                <span className="text-sm text-muted-foreground">
                  {t.assignee} · {t.overdue ? <strong className="text-status-off-track">venceu {day(t.dueOn)}</strong> : `prazo ${day(t.dueOn)}`}
                </span>
              </span>
              <TaskStatusBadge status={t.status} />
            </li>
          ))}
        </ul>
      );
    case "issues":
      return m.issues.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma issue aberta na lista semanal da equipe.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {m.issues.map((i) => (
            <li key={i.id} className="flex flex-col gap-3 rounded-2xl border p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="flex items-start gap-3">
                  {i.rank && <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i.rank}</span>}
                  <span className="flex flex-col">
                    <Link href={`/app/${org}/execucao/issues/${i.id}`} className="font-semibold hover:underline">
                      {i.title}
                    </Link>
                    <span className="text-sm text-muted-foreground">Registrada por {i.raisedBy}</span>
                  </span>
                </span>
                {i.outcome && <span className="rounded-full border-2 px-2.5 py-0.5 text-xs font-semibold">{ISSUE_OUTCOME_LABEL[i.outcome]}</span>}
              </div>
              {i.description && <p className="text-sm">{i.description}</p>}
              {m.can.conduct && i.canResolve && i.status === "open" && (
                <MeetingIssueActions
                  resolve={resolveInMeetingAction.bind(null, org)}
                  carryOver={carryOverAction.bind(null, org)}
                  drop={dropInMeetingAction.bind(null, org)}
                  meetingId={m.id}
                  issueId={i.id}
                  title={i.title}
                  assignees={m.assignees}
                  defaultDue={m.defaultDue}
                  today={m.today}
                />
              )}
            </li>
          ))}
        </ol>
      );
    case "closing":
      return (
        <div className="flex flex-col gap-4">
          <p className="text-sm">
            {m.votes} de {m.presentCount} presente(s) deram nota.
          </p>
          {m.can.rate && m.myRating && (
            <div className="rounded-2xl border p-5">
              <RatingForm action={rateMeetingAction.bind(null, org)} meetingId={m.id} current={m.myRating.rating} comment={m.myRating.comment} commentBelow={m.ratingCommentBelow} />
            </div>
          )}
          {m.can.conduct && <EndMeetingForm action={endMeetingAction.bind(null, org)} meetingId={m.id} notes={m.notes} />}
        </div>
      );
  }
}

/** Bloco de indicadores (RN-EXE-041): o painel da equipe na semana anterior, lido do motor de métricas. */
function Indicators({ org, teamId, authz }: { org: string; teamId: string; authz: Parameters<typeof metricsQueries.grid>[0] }) {
  const first = metricsQueries.grid(authz);
  const scorecard = first.scorecards.find((s) => s.teamId === teamId);
  if (!scorecard) return <p className="text-sm text-muted-foreground">A equipe ainda não tem painel semanal, ou ele está fora do seu acesso.</p>;
  const grid = metricsQueries.grid(authz, { scorecardId: scorecard.id });
  const week = grid.weeks.at(-2);
  const col = grid.weeks.length - 2;
  if (!week) return null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {scorecard.name}, semana {week.shortLabel}.{" "}
        <Link href={`/app/${org}/execucao/painel?painel=${scorecard.id}`} className="underline">
          Abrir o painel completo
        </Link>
      </p>
      <ul className="divide-y rounded-2xl border">
        {grid.rows.map((r) => {
          const c = r.cells[col];
          return (
            <li key={r.itemId} className="flex flex-wrap items-center justify-between gap-2 p-4">
              <span className="flex flex-col">
                <span className="font-semibold">{r.metric.name}</span>
                <span className="text-sm text-muted-foreground">
                  {r.subject.label} · {r.ownerName}
                </span>
              </span>
              <span className="flex items-center gap-3">
                <span className="text-sm tabular-nums">
                  {c.display}
                  {c.targetDisplay ? ` / meta ${c.targetDisplay}` : ""}
                </span>
                <ValueStatusBadge status={c.status} />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Ata (RN-EXE-046): o que mudou na reunião, a média das notas e as anotações. */
function Minutes({ org, m }: { org: string; m: Detail }) {
  const a = m.minutes!;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="ata" className="flex flex-col gap-4 rounded-2xl border p-5 lg:col-span-2">
        <h3 id="ata" className="flex items-center gap-2 text-lg font-bold">
          <CircleCheckBig className="size-5" aria-hidden />
          Ata
        </h3>
        <p className="flex items-center gap-2">
          <Star className="size-4" aria-hidden />
          {m.averageRating === null ? "Ninguém deu nota." : `Nota média ${num(m.averageRating)} (${m.votes} de ${m.presentCount} presentes votaram).`}
        </p>
        {m.notes && <p className="whitespace-pre-line">{m.notes}</p>}
        <p className="text-sm text-muted-foreground">Presentes: {m.attendees.filter((x) => x.attendance === "present").map((x) => x.name).join(", ") || "ninguém registrado"}.</p>
      </section>
      <MinutesList title="Issues resolvidas" empty="Nenhuma issue resolvida.">
        {a.resolvedIssues.map((i) => (
          <li key={i.id} className="flex flex-col p-3">
            <Link href={`/app/${org}/execucao/issues/${i.id}`} className="font-semibold hover:underline">
              {i.title}
            </Link>
            {i.resolution && <span className="text-sm text-muted-foreground">{i.resolution}</span>}
          </li>
        ))}
      </MinutesList>
      <MinutesList title="Tarefas criadas" empty="Nenhuma tarefa criada.">
        {a.tasks.map((t) => (
          <li key={t.id} className="flex flex-col p-3">
            <Link href={`/app/${org}/tarefas/${t.id}`} className="font-semibold hover:underline">
              {t.title}
            </Link>
            <span className="text-sm text-muted-foreground">
              {m.userNames[t.assigneeUserId] ?? "Responsável"} · prazo {day(t.dueOn)}
            </span>
          </li>
        ))}
      </MinutesList>
      <MinutesList title="Ficaram para a próxima" empty="Nada ficou para a próxima.">
        {[...a.carriedOver, ...a.droppedIssues.map((d) => ({ ...d, dropped: true }))].map((i) => (
          <li key={i.id} className="p-3">
            <Link href={`/app/${org}/execucao/issues/${i.id}`} className="hover:underline">
              {i.title}
            </Link>
            {"dropped" in i && <span className="text-sm text-muted-foreground"> (descartada)</span>}
          </li>
        ))}
      </MinutesList>
      <MinutesList title="Prioridades e avisos" empty="Sem mudanças de prioridade nem avisos.">
        {a.priorityChanges.map((p, n) => (
          <li key={`p${n}`} className="p-3">
            {p.title}: {PRIORITY_STATUS_LABEL[p.status].toLowerCase()}
          </li>
        ))}
        {a.announcements.map((x) => (
          <li key={x.id} className="flex items-start gap-2 p-3">
            <Megaphone className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {ANNOUNCEMENT_KIND_LABEL[x.kind]}: {x.text}
            </span>
          </li>
        ))}
      </MinutesList>
    </div>
  );
}

function MinutesList({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  const items = children.flat().filter(Boolean);
  return (
    <section className="flex flex-col gap-2">
      <h4 className="font-bold">{title}</h4>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : <ul className="divide-y rounded-2xl border">{items}</ul>}
    </section>
  );
}

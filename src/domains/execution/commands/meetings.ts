import { z } from "zod";

import { addDays, isoWeekday, localDate, zonedInstant } from "@/core/calendar";
import { DomainError, optionalId, parseInput, record, requirePermission } from "@/core/commands";
import { activeMembership, authorize, type AuthzContext } from "@/core/authorization";
import type { IssueRow, MeetingBlock, MeetingRow, MeetingSeriesRow } from "@/demo/schema";

import { EXECUTION_EVENTS } from "../events";
import { issueRef } from "../queries/work-shared";
import { MEETING_BLOCK_LABEL, MEETING_BLOCK_TYPES, MEETING_LEAD_DAYS, MEETING_STALE_HOURS, type ExecutionTables } from "../types";
import { canConduct, loadLiveMeeting, loadMeeting, recordDiscussion } from "./meeting-shared";

type Db = Readonly<ExecutionTables>;

const invalid = (fields: Record<string, string>) => new DomainError("Confira os campos destacados.", fields);

/* ---------- Agenda e datas ---------- */

/** Próxima ocorrência da série depois de `after` (data e hora locais da organização). */
export function nextOccurrence(series: Pick<MeetingSeriesRow, "weekday" | "start_time">, timezone: string, after: Date): Date {
  let day = localDate(after, timezone);
  for (let i = 0; i < 8; i++) {
    if (isoWeekday(day) === series.weekday) {
      const instant = zonedInstant(day, series.start_time, timezone);
      if (instant > after) return instant;
    }
    day = addDays(day, 1);
  }
  throw new Error("Série sem ocorrência na semana.");
}

function newMeetingRow(series: MeetingSeriesRow, scheduledFor: Date, now: Date): MeetingRow {
  const stamp = now.toISOString();
  return {
    id: crypto.randomUUID(),
    organization_id: series.organization_id,
    series_id: series.id,
    team_id: series.team_id,
    scheduled_for: scheduledFor.toISOString(),
    status: "scheduled",
    facilitator_user_id: series.facilitator_user_id,
    agenda: series.agenda_template.map((b) => ({ ...b })),
    current_block: null,
    started_at: null,
    ended_at: null,
    notes: null,
    average_rating: null,
    created_at: stamp,
    updated_at: stamp,
  };
}

/**
 * RN-EXE-048: garante a próxima reunião `scheduled` da série. No Supabase, o worker cobre o caso “7 dias antes”;
 * aqui a regra roda no encerramento, no cancelamento e ao salvar a série.
 * `after`: a próxima ocorrência é a primeira depois desse instante.
 */
export function ensureNextMeeting(tx: ExecutionTables, series: MeetingSeriesRow, after: Date, now: Date): MeetingRow | null {
  if (series.archived_at) return null;
  if (tx.meetings.some((m) => m.series_id === series.id && m.status === "scheduled")) return null;
  const tz = tx.organizations.find((o) => o.id === series.organization_id)!.timezone;
  const row = newMeetingRow(series, nextOccurrence(series, tz, after), now);
  tx.meetings.push(row);
  return row;
}

/** RN-EXE-048 (parte do worker): séries cuja próxima ocorrência está a até 7 dias e ainda não tem reunião agendada. */
export function seriesNeedingNext(db: Db, organizationId: string, now: Date) {
  const tz = db.organizations.find((o) => o.id === organizationId)!.timezone;
  return db.meeting_series
    .filter((s) => s.organization_id === organizationId && s.archived_at === null)
    .filter((s) => !db.meetings.some((m) => m.series_id === s.id && (m.status === "scheduled" || m.status === "in_progress")))
    .filter((s) => nextOccurrence(s, tz, now).getTime() - now.getTime() <= MEETING_LEAD_DAYS * 86_400_000)
    .map((s) => s.id);
}

/** RN-EXE-047: reuniões em andamento há mais de 4 horas, que o worker encerra como `completed` avisando o facilitador. */
export function staleMeetings(db: Db, now: Date) {
  return db.meetings
    .filter((m) => m.status === "in_progress" && m.started_at && now.getTime() - new Date(m.started_at).getTime() > MEETING_STALE_HOURS * 3_600_000)
    .map((m) => ({ meetingId: m.id, facilitatorUserId: m.facilitator_user_id }));
}

/* ---------- HU-EXE-09: série ---------- */

const minutes = z.preprocess(optionalId, z.coerce.number("Use um número.").int("Use minutos inteiros.").min(0, "Use 0 ou mais.").max(180, "Até 180 minutos.").optional());

export const seriesSchema = z.object({
  series_id: z.preprocess(optionalId, z.uuid().optional()),
  team_id: z.uuid("Escolha a equipe."),
  name: z.string().trim().min(3, "Use de 3 a 120 caracteres.").max(120, "Use de 3 a 120 caracteres."),
  weekday: z.coerce.number().int().min(1, "Escolha o dia.").max(7, "Escolha o dia."),
  start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use o formato HH:MM."),
  duration_minutes: z.coerce.number("Informe a duração.").int().min(30, "Entre 30 e 180 minutos.").max(180, "Entre 30 e 180 minutos."),
  facilitator_user_id: z.uuid("Escolha quem facilita."),
  note_taker_user_id: z.preprocess(optionalId, z.uuid().optional()),
  ...Object.fromEntries(MEETING_BLOCK_TYPES.map((t) => [`block_${t}`, minutes])),
});

/**
 * HU-EXE-09: cria ou edita a série (dia, hora, facilitador e blocos). A soma dos blocos tem de ser a duração.
 * Ao salvar, a próxima reunião aparece como `scheduled`; editar não muda reuniões já iniciadas (agenda copiada).
 */
export function saveSeries(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string; meetingId: string | null } {
  requirePermission(ctx, "execution.meeting.manage");
  const v = parseInput(seriesSchema, input) as z.infer<typeof seriesSchema> & Record<string, number | undefined>;
  const org = ctx.organizationId;
  if (!tx.teams.some((t) => t.id === v.team_id && t.organization_id === org && t.archived_at === null)) throw invalid({ team_id: "Equipe não encontrada." });
  if (!authorize(ctx, "execution.meeting.manage", { teamId: v.team_id })) throw invalid({ team_id: "Seu papel não configura reuniões desta equipe." });
  if (!activeMembership(tx, org, v.facilitator_user_id, now)) throw invalid({ facilitator_user_id: "Escolha um membro ativo." });
  if (v.note_taker_user_id && !activeMembership(tx, org, v.note_taker_user_id, now)) throw invalid({ note_taker_user_id: "Escolha um membro ativo." });

  const agenda: MeetingBlock[] = MEETING_BLOCK_TYPES.map((type) => ({ type, label: MEETING_BLOCK_LABEL[type], minutes: v[`block_${type}`] ?? 0 })).filter((b) => b.minutes > 0);
  const total = agenda.reduce((sum, b) => sum + b.minutes, 0);
  if (agenda.length === 0) throw invalid({ block_issues: "Inclua pelo menos um bloco." });
  if (total !== v.duration_minutes)
    throw invalid({ duration_minutes: `Os blocos somam ${total} minutos; a reunião tem ${v.duration_minutes}. Ajuste para fechar a conta.` });

  const stamp = now.toISOString();
  let series: MeetingSeriesRow;
  if (v.series_id) {
    const existing = tx.meeting_series.find((s) => s.id === v.series_id && s.organization_id === org);
    if (!existing || !authorize(ctx, "execution.meeting.manage", { teamId: existing.team_id })) throw new DomainError("Série não encontrada.");
    if (existing.team_id !== v.team_id) throw invalid({ team_id: "A equipe de uma série não muda. Crie outra série." });
    const before = { ...existing };
    Object.assign(existing, {
      name: v.name, weekday: v.weekday, start_time: v.start_time, duration_minutes: v.duration_minutes,
      facilitator_user_id: v.facilitator_user_id, note_taker_user_id: v.note_taker_user_id ?? null, agenda_template: agenda, updated_at: stamp,
    });
    series = existing;
    // A reunião ainda não iniciada acompanha a série; as já iniciadas guardam a própria cópia (dicionário E2).
    const tz = tx.organizations.find((o) => o.id === org)!.timezone;
    for (const m of tx.meetings.filter((x) => x.series_id === series.id && x.status === "scheduled"))
      Object.assign(m, { scheduled_for: nextOccurrence(series, tz, now).toISOString(), facilitator_user_id: series.facilitator_user_id, agenda: agenda.map((b) => ({ ...b })), updated_at: stamp });
    record(tx, ctx, { action: "update", table: "meeting_series", id: series.id, before, after: { ...series }, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meeting_series", payload: { series_id: series.id } }, now);
  } else {
    series = {
      id: crypto.randomUUID(), organization_id: org, team_id: v.team_id, name: v.name, weekday: v.weekday, start_time: v.start_time,
      duration_minutes: v.duration_minutes, facilitator_user_id: v.facilitator_user_id, note_taker_user_id: v.note_taker_user_id ?? null,
      agenda_template: agenda, archived_at: null, created_at: stamp, updated_at: stamp,
    };
    tx.meeting_series.push(series);
    record(tx, ctx, { action: "insert", table: "meeting_series", id: series.id, before: null, after: series, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meeting_series", payload: { series_id: series.id, team_id: series.team_id } }, now);
  }
  const next = ensureNextMeeting(tx, series, now, now);
  if (next) record(tx, ctx, { action: "insert", table: "meetings", id: next.id, before: null, after: next, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meetings", payload: { meeting_id: next.id, scheduled: true } }, now);
  return { id: series.id, meetingId: next?.id ?? tx.meetings.find((m) => m.series_id === series.id && m.status === "scheduled")?.id ?? null };
}

/* ---------- HU-EXE-10: conduzir ---------- */

/** Participantes: quem tem usuário nas equipes da reunião, mais facilitador e quem anota. */
function participantIds(tx: Db, m: MeetingRow): string[] {
  const series = m.series_id ? tx.meeting_series.find((s) => s.id === m.series_id) : undefined;
  const people = tx.team_memberships.filter((t) => t.team_id === m.team_id && t.ended_on === null).map((t) => tx.org_people.find((p) => p.id === t.person_id));
  const users = people.map((p) => p?.user_id).filter((u): u is string => Boolean(u));
  return [...new Set([m.facilitator_user_id, ...(series?.note_taker_user_id ? [series.note_taker_user_id] : []), ...users])];
}

const meetingId = z.object({ meeting_id: z.uuid() });

/**
 * RN-EXE-040 e RN-EXE-041: inicia a reunião. No máximo uma em andamento por equipe.
 * A pauta é copiada da série; os blocos leem dados vivos na tela. Todos começam presentes [Hipótese].
 */
export function startMeeting(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(meetingId, input);
  const m = loadMeeting(tx, ctx, v.meeting_id);
  if (!canConduct(ctx, m)) throw new DomainError("Só o facilitador ou quem gerencia as reuniões da equipe inicia a reunião (RN-EXE-040).");
  if (m.status !== "scheduled") throw new DomainError("invalid_transition: só uma reunião agendada pode ser iniciada.");
  const live = tx.meetings.find((x) => x.team_id === m.team_id && x.status === "in_progress");
  if (live) throw new DomainError("Já há uma reunião desta equipe em andamento. Encerre-a antes de iniciar outra.");

  const series = m.series_id ? tx.meeting_series.find((s) => s.id === m.series_id) : undefined;
  const before = { ...m, agenda: m.agenda.map((b) => ({ ...b })) };
  const stamp = now.toISOString();
  const agenda = (series?.agenda_template ?? m.agenda).map((b, i) => ({ type: b.type, label: b.label, minutes: b.minutes, started_at: i === 0 ? stamp : null }));
  Object.assign(m, { status: "in_progress", agenda, current_block: 0, started_at: stamp, updated_at: stamp });
  for (const userId of participantIds(tx, m))
    if (!tx.meeting_attendees.some((a) => a.meeting_id === m.id && a.user_id === userId))
      tx.meeting_attendees.push({ organization_id: m.organization_id, meeting_id: m.id, user_id: userId, attendance: "present", rating: null, rating_comment: null });
  record(tx, ctx, { action: "update", table: "meetings", id: m.id, before, after: { ...m }, event: EXECUTION_EVENTS.meetingStarted, aggregate: "meetings", payload: { meeting_id: m.id, team_id: m.team_id } }, now);
  return { id: m.id };
}

/** RN-EXE-042: muda o bloco atual. O tempo é indicativo: nada encerra sozinho. */
export function setMeetingBlock(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(z.object({ meeting_id: z.uuid(), block: z.coerce.number().int().min(0) }), input);
  const m = loadLiveMeeting(tx, ctx, v.meeting_id);
  if (v.block >= m.agenda.length) throw new DomainError("Bloco não encontrado.");
  if (v.block === m.current_block) return { id: m.id };
  const before = { current_block: m.current_block };
  m.agenda = m.agenda.map((b, i) => (i === v.block ? { ...b, started_at: now.toISOString() } : b));
  m.current_block = v.block;
  m.updated_at = now.toISOString();
  record(tx, ctx, { action: "update", table: "meetings", id: m.id, before, after: { current_block: m.current_block }, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meetings", payload: { meeting_id: m.id, current_block: m.current_block } }, now);
  return { id: m.id };
}

export function setAttendance(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(z.object({ meeting_id: z.uuid(), user_id: z.uuid(), attendance: z.enum(["present", "absent", "excused"], "Escolha a presença.") }), input);
  const m = loadLiveMeeting(tx, ctx, v.meeting_id);
  const a = tx.meeting_attendees.find((x) => x.meeting_id === m.id && x.user_id === v.user_id);
  if (!a) throw new DomainError("Pessoa fora da lista de participantes.");
  const before = { ...a };
  a.attendance = v.attendance;
  if (v.attendance !== "present") Object.assign(a, { rating: null, rating_comment: null });
  record(tx, ctx, { action: "update", table: "meeting_attendees", id: m.id, before, after: { ...a }, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meetings", payload: { meeting_id: m.id, user_id: a.user_id, attendance: a.attendance } }, now);
  return { id: m.id };
}

export const announcementSchema = z.object({
  meeting_id: z.uuid(),
  kind: z.enum(["customer", "team", "general"], "Escolha o tipo."),
  text: z.string("Escreva o aviso.").trim().min(3, "Use de 3 a 500 caracteres.").max(500, "Use de 3 a 500 caracteres."),
});

/** Aviso no bloco de avisos: quem conduz ou quem participa [Hipótese]. */
export function addAnnouncement(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(announcementSchema, input);
  const m = loadMeeting(tx, ctx, v.meeting_id);
  if (m.status !== "in_progress") throw new DomainError("A reunião não está em andamento.");
  if (!canConduct(ctx, m) && !tx.meeting_attendees.some((a) => a.meeting_id === m.id && a.user_id === ctx.userId))
    throw new DomainError("Só participantes registram avisos.");
  const row = { id: crypto.randomUUID(), organization_id: m.organization_id, meeting_id: m.id, author_user_id: ctx.userId, kind: v.kind, text: v.text, converted_issue_id: null, created_at: now.toISOString() };
  tx.meeting_announcements.push(row);
  record(tx, ctx, { action: "insert", table: "meeting_announcements", id: row.id, before: null, after: row, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meetings", payload: { meeting_id: m.id, announcement_id: row.id } }, now);
  return { id: row.id };
}

/** Um aviso que pede discussão vira issue semanal da equipe (`converted_issue_id`, origem `meeting`). */
export function convertAnnouncement(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  requirePermission(ctx, "execution.issue.create");
  const v = parseInput(z.object({ announcement_id: z.uuid() }), input);
  const a = tx.meeting_announcements.find((x) => x.id === v.announcement_id && x.organization_id === ctx.organizationId);
  if (!a) throw new DomainError("Aviso não encontrado.");
  const m = loadLiveMeeting(tx, ctx, a.meeting_id);
  if (a.converted_issue_id) throw new DomainError("Este aviso já virou issue.");
  if (!authorize(ctx, "execution.issue.create", { teamId: m.team_id, ownerUserIds: [ctx.userId] })) throw new DomainError("Seu papel não registra issues nesta equipe.");
  const stamp = now.toISOString();
  const issue: IssueRow = {
    id: crypto.randomUUID(), organization_id: m.organization_id, team_id: m.team_id, horizon: "weekly",
    title: a.text.length > 200 ? `${a.text.slice(0, 197)}...` : a.text, description: a.text.length > 200 ? a.text : null,
    raised_by: ctx.userId, owner_user_id: a.author_user_id, source: "meeting", priority_id: null, metric_id: null, goal_id: null, rank: null,
    status: "open", resolution: null, resolved_at: null, resolved_by: null, resolved_in_meeting_id: null, created_at: stamp, updated_at: stamp,
  };
  tx.issues.push(issue);
  a.converted_issue_id = issue.id;
  record(tx, ctx, { action: "insert", table: "issues", id: issue.id, before: null, after: issue, event: EXECUTION_EVENTS.issueCreated, aggregate: "issues", payload: { issue_id: issue.id, team_id: issue.team_id, horizon: issue.horizon, meeting_id: m.id } }, now);
  return { id: issue.id };
}

/** RN-EXE-044: issue discutida e não resolvida fica para a próxima (`carried_over`) e continua aberta. */
export function carryOverIssue(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(z.object({ meeting_id: z.uuid(), issue_id: z.uuid() }), input);
  const i = tx.issues.find((x) => x.id === v.issue_id && x.organization_id === ctx.organizationId);
  if (!i || !authorize(ctx, "execution.issue.read", issueRef(i))) throw new DomainError("Issue não encontrada.");
  const m = loadLiveMeeting(tx, ctx, v.meeting_id, i.team_id);
  if (i.status !== "open") throw new DomainError("Esta issue já está encerrada.");
  recordDiscussion(tx, m, i.id, "carried_over", now);
  record(tx, ctx, { action: "update", table: "meeting_issue_discussions", id: i.id, before: null, after: { meeting_id: m.id, issue_id: i.id, outcome: "carried_over" }, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meetings", payload: { meeting_id: m.id, issue_id: i.id, outcome: "carried_over" } }, now);
  return { id: i.id };
}

/* ---------- HU-EXE-11: encerrar ---------- */

export const ratingSchema = z.object({
  meeting_id: z.uuid(),
  rating: z.coerce.number("Escolha uma nota de 1 a 10.").int().min(1, "Escolha uma nota de 1 a 10.").max(10, "Escolha uma nota de 1 a 10."),
  rating_comment: z.preprocess(optionalId, z.string().trim().max(1000, "Até 1.000 caracteres.").optional()),
});

/** RN-EXE-045: cada participante presente dá a própria nota (1 a 10) no fechamento; o comentário é opcional. */
export function rateMeeting(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(ratingSchema, input);
  const m = loadMeeting(tx, ctx, v.meeting_id);
  if (m.status !== "in_progress") throw new DomainError("A nota é dada durante o fechamento da reunião.");
  const a = tx.meeting_attendees.find((x) => x.meeting_id === m.id && x.user_id === ctx.userId);
  if (!a || a.attendance !== "present") throw new DomainError("Só quem está presente dá nota (RN-EXE-045).");
  const before = { ...a };
  Object.assign(a, { rating: v.rating, rating_comment: v.rating_comment ?? null });
  record(tx, ctx, { action: "update", table: "meeting_attendees", id: m.id, before, after: { ...a }, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meetings", payload: { meeting_id: m.id, rated: true } }, now);
  return { id: m.id };
}

/** RN-EXE-045: média das notas dadas, ignorando quem não votou; uma casa decimal. */
export function averageRating(ratings: (number | null)[]): number | null {
  const given = ratings.filter((r): r is number => r !== null);
  if (given.length === 0) return null;
  return Math.round((given.reduce((s, r) => s + r, 0) / given.length) * 10) / 10;
}

/** RN-EXE-046: a ata, um resumo do que mudou durante a reunião. */
export function meetingMinutes(db: Db, m: MeetingRow) {
  const from = m.started_at ?? m.scheduled_for;
  const to = m.ended_at ?? new Date().toISOString();
  const teamPriorities = new Set(db.priorities.filter((p) => p.team_id === m.team_id).map((p) => p.id));
  const memberUsers = new Set(db.meeting_attendees.filter((a) => a.meeting_id === m.id).map((a) => a.user_id));
  return {
    resolvedIssues: db.issues.filter((i) => i.resolved_in_meeting_id === m.id && i.status === "resolved").map((i) => ({ id: i.id, title: i.title, resolution: i.resolution })),
    droppedIssues: db.meeting_issue_discussions.filter((d) => d.meeting_id === m.id && d.outcome === "dropped").map((d) => db.issues.find((i) => i.id === d.issue_id)!).map((i) => ({ id: i.id, title: i.title })),
    carriedOver: db.meeting_issue_discussions.filter((d) => d.meeting_id === m.id && d.outcome === "carried_over").map((d) => db.issues.find((i) => i.id === d.issue_id)!).map((i) => ({ id: i.id, title: i.title })),
    tasks: db.tasks.filter((t) => t.meeting_id === m.id).map((t) => ({ id: t.id, title: t.title, assigneeUserId: t.assignee_user_id, dueOn: t.due_on })),
    priorityChanges: db.priority_updates
      .filter((u) => u.created_at >= from && u.created_at <= to)
      .filter((u) => {
        const p = db.priorities.find((x) => x.id === u.priority_id);
        return p && (teamPriorities.has(p.id) || memberUsers.has(p.owner_user_id));
      })
      .map((u) => ({ priorityId: u.priority_id, title: db.priorities.find((p) => p.id === u.priority_id)!.title, status: u.status })),
    announcements: db.meeting_announcements.filter((a) => a.meeting_id === m.id).map((a) => ({ id: a.id, kind: a.kind, text: a.text })),
  };
}

/**
 * HU-EXE-11: encerra a reunião (in_progress → completed). Calcula a média (RN-EXE-045), avisa os presentes
 * com a ata (RN-EXE-046: no Supabase o worker envia o e-mail; aqui fica a notificação no app) e cria a próxima (RN-EXE-048).
 */
export function endMeeting(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string; nextId: string | null } {
  const v = parseInput(z.object({ meeting_id: z.uuid(), notes: z.preprocess(optionalId, z.string().trim().max(10000, "Até 10.000 caracteres.").optional()) }), input);
  const m = loadLiveMeeting(tx, ctx, v.meeting_id);
  const attendees = tx.meeting_attendees.filter((a) => a.meeting_id === m.id);
  const before = { ...m };
  const stamp = now.toISOString();
  Object.assign(m, {
    status: "completed", ended_at: stamp, current_block: null, updated_at: stamp,
    notes: v.notes ?? m.notes,
    average_rating: averageRating(attendees.filter((a) => a.attendance === "present").map((a) => a.rating)),
  });
  const minutesSummary = meetingMinutes(tx, m);
  const org = tx.organizations.find((o) => o.id === m.organization_id)!;
  const team = tx.teams.find((t) => t.id === m.team_id)!;
  for (const a of attendees.filter((x) => x.attendance === "present"))
    tx.notifications.push({
      id: crypto.randomUUID(), organization_id: m.organization_id, recipient_user_id: a.user_id, type: "meeting.minutes",
      title: `Ata da reunião de ${team.name}`,
      body: `${minutesSummary.resolvedIssues.length} issue(s) resolvida(s), ${minutesSummary.tasks.length} tarefa(s) criada(s).`,
      link_path: `/app/${org.slug}/execucao/reunioes/${m.id}`, entity_type: "meetings", entity_id: m.id, read_at: null, email_sent_at: null, created_at: stamp,
    });
  record(tx, ctx, {
    action: "update", table: "meetings", id: m.id, before, after: { ...m }, event: EXECUTION_EVENTS.meetingCompleted, aggregate: "meetings",
    payload: { meeting_id: m.id, team_id: m.team_id, average_rating: m.average_rating, issues_resolved: minutesSummary.resolvedIssues.length, tasks_created: minutesSummary.tasks.length },
  }, now);
  const series = m.series_id ? tx.meeting_series.find((s) => s.id === m.series_id) : undefined;
  const next = series ? ensureNextMeeting(tx, series, new Date(Math.max(now.getTime(), new Date(m.scheduled_for).getTime())), now) : null;
  if (next) record(tx, ctx, { action: "insert", table: "meetings", id: next.id, before: null, after: next, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meetings", payload: { meeting_id: next.id, scheduled: true } }, now);
  return { id: m.id, nextId: next?.id ?? null };
}

/** Cancela uma reunião agendada (motivo opcional, na auditoria) e agenda a seguinte da série (RN-EXE-048). */
export function cancelMeeting(tx: ExecutionTables, ctx: AuthzContext, input: unknown, now = new Date()): { id: string } {
  const v = parseInput(z.object({ meeting_id: z.uuid(), reason: z.preprocess(optionalId, z.string().trim().max(1000, "Até 1.000 caracteres.").optional()) }), input);
  const m = loadMeeting(tx, ctx, v.meeting_id);
  if (!canConduct(ctx, m)) throw new DomainError("Só o facilitador ou quem gerencia as reuniões da equipe cancela a reunião.");
  if (m.status !== "scheduled") throw new DomainError("invalid_transition: só uma reunião agendada pode ser cancelada.");
  const before = { ...m };
  Object.assign(m, { status: "canceled", updated_at: now.toISOString() });
  record(tx, ctx, { action: "update", table: "meetings", id: m.id, before, after: { ...m }, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meetings", payload: { meeting_id: m.id, canceled: true, reason: v.reason ?? null } }, now);
  const series = m.series_id ? tx.meeting_series.find((s) => s.id === m.series_id) : undefined;
  const next = series ? ensureNextMeeting(tx, series, new Date(Math.max(now.getTime(), new Date(m.scheduled_for).getTime())), now) : null;
  if (next) record(tx, ctx, { action: "insert", table: "meetings", id: next.id, before: null, after: next, event: EXECUTION_EVENTS.meetingUpdated, aggregate: "meetings", payload: { meeting_id: next.id, scheduled: true } }, now);
  return { id: m.id };
}

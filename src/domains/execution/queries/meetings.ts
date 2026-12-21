import { addDays, localDate } from "@/core/calendar";
import { authorize, can, type AuthzContext } from "@/core/authorization";
import type { MeetingRow, MeetingSeriesRow } from "@/demo/schema";

import { canConduct, canReadMeeting } from "../commands/meeting-shared";
import { meetingMinutes } from "../commands/meetings";
import { DEFAULT_AGENDA, MEETING_BLOCK_LABEL, MEETING_BLOCK_TYPES, MEETING_TASK_DEFAULT_DAYS, OPEN_TASK, RATING_COMMENT_BELOW, type ExecutionTables } from "../types";
import { priorityRef } from "./priorities";
import { activeMembers, issueRef, taskRef, teamName, userInScope } from "./work-shared";

type Db = Readonly<ExecutionTables>;

const name = (db: Db, userId: string | null) => (userId ? (db.profiles.find((p) => p.id === userId)?.full_name ?? "Pessoa removida") : null);

function meetingItem(db: Db, m: MeetingRow) {
  const attendees = db.meeting_attendees.filter((a) => a.meeting_id === m.id);
  return {
    id: m.id,
    teamId: m.team_id,
    teamName: teamName(db, m.team_id)!,
    status: m.status,
    scheduledFor: m.scheduled_for,
    startedAt: m.started_at,
    endedAt: m.ended_at,
    facilitator: name(db, m.facilitator_user_id)!,
    averageRating: m.average_rating,
    present: attendees.filter((a) => a.attendance === "present").length,
    seriesName: m.series_id ? (db.meeting_series.find((s) => s.id === m.series_id)?.name ?? null) : null,
  };
}

function seriesItem(db: Db, ctx: AuthzContext, s: MeetingSeriesRow) {
  const next = db.meetings
    .filter((m) => m.series_id === s.id && (m.status === "scheduled" || m.status === "in_progress"))
    .sort((a, b) => a.scheduled_for.localeCompare(b.scheduled_for))[0];
  return {
    id: s.id,
    name: s.name,
    weekday: s.weekday,
    startTime: s.start_time,
    duration: s.duration_minutes,
    facilitator: name(db, s.facilitator_user_id)!,
    noteTaker: name(db, s.note_taker_user_id),
    blocks: s.agenda_template.map((b) => ({ label: b.label, minutes: b.minutes })),
    next: next ? { ...meetingItem(db, next), canConduct: canConduct(ctx, next) } : null,
    canManage: authorize(ctx, "execution.meeting.manage", { teamId: s.team_id }),
  };
}

/** Tela 10: séries por equipe, reuniões em andamento e histórico com nota média. */
export function meetingsHome(db: Db, ctx: AuthzContext, opts: { teamId?: string } = {}) {
  const teams = db.teams
    .filter((t) => t.organization_id === ctx.organizationId && t.archived_at === null)
    .filter((t) => authorize(ctx, "execution.meeting.read", { teamId: t.id }))
    .map((t) => ({ id: t.id, name: t.name, mine: ctx.teamIds.has(t.id) }))
    .sort((a, b) => Number(b.mine) - Number(a.mine) || a.name.localeCompare(b.name, "pt-BR"));
  const team = teams.find((t) => t.id === opts.teamId) ?? teams[0] ?? null;
  const meetings = team ? db.meetings.filter((m) => m.organization_id === ctx.organizationId && m.team_id === team.id) : [];
  return {
    timezone: db.organizations.find((o) => o.id === ctx.organizationId)!.timezone,
    teams,
    team,
    series: team ? db.meeting_series.filter((s) => s.team_id === team.id && s.archived_at === null).map((s) => seriesItem(db, ctx, s)) : [],
    live: meetings.filter((m) => m.status === "in_progress").map((m) => meetingItem(db, m)),
    history: meetings
      .filter((m) => m.status === "completed" || m.status === "canceled")
      .sort((a, b) => b.scheduled_for.localeCompare(a.scheduled_for))
      .slice(0, 12)
      .map((m) => meetingItem(db, m)),
    canManage: team ? authorize(ctx, "execution.meeting.manage", { teamId: team.id }) : false,
  };
}

/** Formulário da série (HU-EXE-09). null se a pessoa não configura reuniões em nenhuma equipe ou a série não é dela. */
export function seriesForm(db: Db, ctx: AuthzContext, opts: { seriesId?: string; teamId?: string } = {}, now = new Date()) {
  if (!can(ctx, "execution.meeting.manage")) return null;
  const teams = db.teams
    .filter((t) => t.organization_id === ctx.organizationId && t.archived_at === null)
    .filter((t) => authorize(ctx, "execution.meeting.manage", { teamId: t.id }))
    .map((t) => ({ value: t.id, label: t.name }));
  if (teams.length === 0) return null;
  const s = opts.seriesId ? db.meeting_series.find((x) => x.id === opts.seriesId && x.organization_id === ctx.organizationId) : undefined;
  if (opts.seriesId && (!s || !authorize(ctx, "execution.meeting.manage", { teamId: s.team_id }))) return null;
  const blocks = MEETING_BLOCK_TYPES.map((type) => ({
    type,
    label: MEETING_BLOCK_LABEL[type],
    minutes: (s ? s.agenda_template : DEFAULT_AGENDA).find((b) => b.type === type)?.minutes ?? 0,
  }));
  const defaultTeam = s?.team_id ?? (teams.some((t) => t.value === opts.teamId) ? opts.teamId! : teams[0].value);
  return {
    series: s
      ? { id: s.id, teamId: s.team_id, name: s.name, weekday: s.weekday, startTime: s.start_time, duration: s.duration_minutes, facilitator: s.facilitator_user_id, noteTaker: s.note_taker_user_id ?? "" }
      : null,
    teams,
    defaultTeam,
    defaultName: `Reunião semanal de ${teams.find((t) => t.value === defaultTeam)!.label}`,
    members: activeMembers(db, ctx.organizationId, now),
    blocks,
  };
}

/**
 * Tela 5: a reunião com dados vivos por bloco (RN-EXE-041). null fora do escopo (404).
 * O bloco de indicadores é montado na tela a partir do motor de métricas (outro domínio).
 */
export function meetingDetail(db: Db, ctx: AuthzContext, id: string, now = new Date()) {
  const m = db.meetings.find((x) => x.id === id && x.organization_id === ctx.organizationId);
  if (!m || !canReadMeeting(db, ctx, m)) return null;
  const org = db.organizations.find((o) => o.id === m.organization_id)!;
  const today = localDate(now, org.timezone);
  const conduct = canConduct(ctx, m);
  const live = m.status === "in_progress";
  const attendees = db.meeting_attendees.filter((a) => a.meeting_id === m.id);
  const mine = attendees.find((a) => a.user_id === ctx.userId);
  const users = new Set(attendees.map((a) => a.user_id));

  const cycle = db.execution_cycles.find((c) => c.organization_id === m.organization_id && c.status === "active");
  const priorities = cycle
    ? db.priorities
        .filter((p) => p.cycle_id === cycle.id && (p.team_id === m.team_id || users.has(p.owner_user_id)))
        .filter((p) => authorize(ctx, "execution.priority.read", priorityRef(p)))
        .sort((a, b) => a.status.localeCompare(b.status) || a.title.localeCompare(b.title, "pt-BR"))
        .map((p) => ({ id: p.id, title: p.title, status: p.status, owner: name(db, p.owner_user_id)!, lastUpdateAt: p.last_update_at }))
    : [];

  // Tarefas criadas na reunião anterior da mesma equipe (RN-EXE-041).
  const previous = db.meetings
    .filter((x) => x.team_id === m.team_id && x.status === "completed" && x.id !== m.id && x.scheduled_for < m.scheduled_for)
    .sort((a, b) => b.scheduled_for.localeCompare(a.scheduled_for))[0];
  const reviewTasks = previous
    ? db.tasks
        .filter((t) => t.meeting_id === previous.id && authorize(ctx, "execution.task.read", taskRef(t)))
        .map((t) => ({ id: t.id, title: t.title, status: t.status, assignee: name(db, t.assignee_user_id)!, dueOn: t.due_on, overdue: OPEN_TASK.includes(t.status) && t.due_on < today }))
    : [];

  const discussions = db.meeting_issue_discussions.filter((d) => d.meeting_id === m.id);
  const issues = db.issues
    .filter((i) => i.team_id === m.team_id && i.horizon === "weekly" && (i.status === "open" || discussions.some((d) => d.issue_id === i.id)))
    .filter((i) => authorize(ctx, "execution.issue.read", issueRef(i)))
    .sort((a, b) => Number(a.status !== "open") - Number(b.status !== "open") || (a.rank ?? 9) - (b.rank ?? 9) || a.created_at.localeCompare(b.created_at))
    .map((i) => ({
      id: i.id,
      title: i.title,
      description: i.description,
      rank: i.rank,
      status: i.status,
      outcome: discussions.find((d) => d.issue_id === i.id)?.outcome ?? null,
      raisedBy: name(db, i.raised_by)!,
      canResolve: authorize(ctx, "execution.issue.resolve", issueRef(i)),
    }));

  const current = m.current_block !== null ? m.agenda[m.current_block] : null;
  const ratings = attendees.filter((a) => a.attendance === "present");
  return {
    id: m.id,
    status: m.status,
    teamId: m.team_id,
    teamName: teamName(db, m.team_id)!,
    seriesName: m.series_id ? (db.meeting_series.find((s) => s.id === m.series_id)?.name ?? null) : null,
    scheduledFor: m.scheduled_for,
    startedAt: m.started_at,
    endedAt: m.ended_at,
    timezone: org.timezone,
    facilitator: name(db, m.facilitator_user_id)!,
    agenda: m.agenda.map((b, i) => ({ index: i, type: b.type, label: b.label, minutes: b.minutes, startedAt: b.started_at ?? null, current: i === m.current_block })),
    currentBlock: current ? { index: m.current_block!, type: current.type, label: current.label, minutes: current.minutes, startedAt: current.started_at ?? null } : null,
    attendees: attendees
      .map((a) => ({ userId: a.user_id, name: name(db, a.user_id)!, attendance: a.attendance, voted: a.rating !== null }))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    myRating: mine ? { rating: mine.rating, comment: mine.rating_comment, present: mine.attendance === "present" } : null,
    votes: ratings.filter((a) => a.rating !== null).length,
    presentCount: ratings.length,
    averageRating: m.average_rating,
    ratingCommentBelow: RATING_COMMENT_BELOW,
    priorities,
    previousMeeting: previous ? { id: previous.id, scheduledFor: previous.scheduled_for } : null,
    reviewTasks,
    issues,
    announcements: db.meeting_announcements
      .filter((a) => a.meeting_id === m.id)
      .map((a) => ({ id: a.id, kind: a.kind, text: a.text, author: name(db, a.author_user_id)!, convertedIssueId: a.converted_issue_id })),
    notes: m.notes,
    minutes: m.status === "completed" ? meetingMinutes(db, m) : null,
    can: {
      conduct: conduct && live,
      start: conduct && m.status === "scheduled",
      cancel: conduct && m.status === "scheduled",
      participate: live && (conduct || Boolean(mine)),
      rate: live && mine?.attendance === "present",
      createIssue: live && authorize(ctx, "execution.issue.create", { teamId: m.team_id, ownerUserIds: [ctx.userId] }),
      createTask: live && can(ctx, "execution.task.create"),
    },
    assignees: activeMembers(db, ctx.organizationId, now).filter((a) => userInScope(db, ctx, "execution.task.create", a.value)),
    defaultDue: addDays(today, MEETING_TASK_DEFAULT_DAYS),
    today,
    userNames: Object.fromEntries([...users].map((u) => [u, name(db, u)!])),
  };
}

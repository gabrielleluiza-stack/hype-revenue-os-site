import { DomainError } from "@/core/commands";
import { authorize, type AuthzContext, type ResourceRef } from "@/core/authorization";
import type { MeetingIssueOutcome, MeetingRow } from "@/demo/schema";

import type { ExecutionTables } from "../types";

type Db = Readonly<ExecutionTables>;

export const meetingRef = (m: Pick<MeetingRow, "team_id" | "facilitator_user_id">): ResourceRef => ({
  teamId: m.team_id,
  ownerUserIds: [m.facilitator_user_id],
});

/** RN-EXE-040: conduz quem tem execution.meeting.manage na equipe ou é o facilitador designado. */
export const canConduct = (ctx: AuthzContext, m: Pick<MeetingRow, "team_id" | "facilitator_user_id">) =>
  m.facilitator_user_id === ctx.userId || authorize(ctx, "execution.meeting.manage", { teamId: m.team_id });

export const isAttendee = (db: Db, meetingId: string, userId: string) =>
  db.meeting_attendees.some((a) => a.meeting_id === meetingId && a.user_id === userId);

/** Lê a reunião ou responde como inexistente (ADR-004): equipe fora do escopo e não participante. */
export function canReadMeeting(db: Db, ctx: AuthzContext, m: MeetingRow) {
  return authorize(ctx, "execution.meeting.read", meetingRef(m)) || isAttendee(db, m.id, ctx.userId);
}

export function loadMeeting(tx: ExecutionTables, ctx: AuthzContext, id: string) {
  const m = tx.meetings.find((x) => x.id === id && x.organization_id === ctx.organizationId);
  if (!m || !canReadMeeting(tx, ctx, m)) throw new DomainError("Reunião não encontrada.");
  return m;
}

/** Reunião em andamento que a pessoa conduz (RN-EXE-040). Com `teamId`, também confere a equipe do registro. */
export function loadLiveMeeting(tx: ExecutionTables, ctx: AuthzContext, id: string, teamId?: string) {
  const m = loadMeeting(tx, ctx, id);
  if (!canConduct(ctx, m)) throw new DomainError("Só quem conduz a reunião faz isso (RN-EXE-040).");
  if (m.status !== "in_progress") throw new DomainError("A reunião não está em andamento.");
  if (teamId && teamId !== m.team_id) throw new DomainError("Esta issue é de outra equipe.");
  return m;
}

/** Registra o desfecho de uma issue na reunião (único por reunião e issue; o último vale). */
export function recordDiscussion(tx: ExecutionTables, m: MeetingRow, issueId: string, outcome: MeetingIssueOutcome, now: Date) {
  const existing = tx.meeting_issue_discussions.find((d) => d.meeting_id === m.id && d.issue_id === issueId);
  if (existing) Object.assign(existing, { outcome, discussed_at: now.toISOString() });
  else
    tx.meeting_issue_discussions.push({
      id: crypto.randomUUID(),
      organization_id: m.organization_id,
      meeting_id: m.id,
      issue_id: issueId,
      outcome,
      discussed_at: now.toISOString(),
    });
}

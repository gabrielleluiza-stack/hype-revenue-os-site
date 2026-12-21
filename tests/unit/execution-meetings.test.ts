import { describe, expect, it } from "vitest";

import { run } from "@/core/commands";
import type { DemoDatabase } from "@/demo/schema";
import { resolveIssue } from "@/domains/execution/commands/issues";
import {
  addAnnouncement,
  averageRating,
  cancelMeeting,
  carryOverIssue,
  convertAnnouncement,
  endMeeting,
  rateMeeting,
  saveSeries,
  seriesNeedingNext,
  setAttendance,
  setMeetingBlock,
  staleMeetings,
  startMeeting,
} from "@/domains/execution/commands/meetings";
import { createTask } from "@/domains/execution/commands/tasks";
import { meetingDetail, meetingsHome } from "@/domains/execution/queries/meetings";

import { NOW, ORG, USER, ctxFor, freshDb } from "./support/demo";

const team = (db: DemoDatabase, name: string) => db.teams.find((t) => t.name === name && t.organization_id === ORG.nuvem)!;
const scheduled = (db: DemoDatabase, teamName: string) => db.meetings.find((m) => m.team_id === team(db, teamName).id && m.status === "scheduled")!;
const issue = (db: DemoDatabase, title: string) => db.issues.find((i) => i.title === title)!;
const exec = <T extends object>(fn: () => T) => run(fn);
const blocks = (minutes: number[]) =>
  Object.fromEntries(["opening", "indicators", "priorities", "announcements", "tasks_review", "issues", "closing"].map((t, i) => [`block_${t}`, String(minutes[i] ?? 0)]));
const LATER = new Date("2026-12-21T12:05:00.000Z");

function started(db: DemoDatabase) {
  const m = scheduled(db, "Pré-vendas");
  const r = exec(() => startMeeting(db, ctxFor(db, "rafael"), { meeting_id: m.id }, LATER));
  if (!r.ok) throw new Error(r.error);
  return m;
}

describe("série de reuniões (HU-EXE-09)", () => {
  it("HU-EXE-09: blocos que somam 85 numa reunião de 90 dão erro; somando 90, a próxima reunião fica agendada", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "rafael");
    const base = { team_id: team(db, "Fechamento").id, name: "Revisão de propostas", weekday: "4", start_time: "15:00", duration_minutes: "90", facilitator_user_id: USER.rafael };
    const wrong = exec(() => saveSeries(db, ctx, { ...base, ...blocks([5, 10, 10, 5, 10, 40, 5]) }, NOW));
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) expect(wrong.fieldErrors?.duration_minutes).toMatch(/somam 85 minutos/);

    const ok = exec(() => saveSeries(db, ctx, { ...base, ...blocks([5, 10, 10, 5, 10, 45, 5]) }, NOW));
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    const next = db.meetings.find((m) => m.id === ok.meetingId)!;
    expect(next.status).toBe("scheduled");
    // Quinta, 24/12/2026, 15:00 em São Paulo (UTC-3).
    expect(next.scheduled_for).toBe("2026-12-24T18:00:00.000Z");
    expect(next.agenda.reduce((s, b) => s + b.minutes, 0)).toBe(90);
  });

  it("HU-EXE-09: membro sem execution.meeting.manage não configura série", () => {
    const db = freshDb();
    const r = exec(() => saveSeries(db, ctxFor(db, "bianca"), { team_id: team(db, "Pré-vendas").id, name: "Minha série", weekday: "1", start_time: "09:00", duration_minutes: "30", facilitator_user_id: USER.bianca, ...blocks([30]) }, NOW));
    expect(r.ok).toBe(false);
  });
});

describe("conduzir a reunião (HU-EXE-10, RN-EXE-040 a 044)", () => {
  it("RN-EXE-040: membro sem execution.meeting.manage que não é o facilitador não inicia", () => {
    const db = freshDb();
    const r = exec(() => startMeeting(db, ctxFor(db, "bianca"), { meeting_id: scheduled(db, "Pré-vendas").id }, LATER));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/RN-EXE-040/);
  });

  it("RN-EXE-040: o facilitador designado inicia mesmo sem execution.meeting.manage", () => {
    const db = freshDb();
    const series = db.meeting_series.find((s) => s.team_id === team(db, "Pré-vendas").id)!;
    const edit = exec(() =>
      saveSeries(db, ctxFor(db, "rafael"), { series_id: series.id, team_id: series.team_id, name: series.name, weekday: "1", start_time: "09:00", duration_minutes: "90", facilitator_user_id: USER.bianca, ...blocks([5, 10, 10, 5, 10, 45, 5]) }, NOW),
    );
    expect(edit.ok).toBe(true);
    expect(exec(() => startMeeting(db, ctxFor(db, "bianca"), { meeting_id: scheduled(db, "Pré-vendas").id }, LATER)).ok).toBe(true);
  });

  it("RN-EXE-041: ao iniciar, a pauta é copiada da série, o primeiro bloco começa e os participantes entram presentes", () => {
    const db = freshDb();
    const m = started(db);
    const series = db.meeting_series.find((s) => s.id === m.series_id)!;
    expect(m.status).toBe("in_progress");
    expect(m.agenda.map((b) => b.type)).toEqual(series.agenda_template.map((b) => b.type));
    expect(m.current_block).toBe(0);
    expect(m.agenda[0].started_at).toBe(LATER.toISOString());
    const who = db.meeting_attendees.filter((a) => a.meeting_id === m.id).map((a) => a.user_id).sort();
    expect(who).toEqual([USER.rafael, USER.bianca, USER.larissa].sort());
    expect(db.outbox_events.at(-1)!.event_type).toBe("execution.meeting.started");
  });

  it("RN-EXE-041: os blocos trazem prioridades, tarefas da reunião anterior e issues abertas por rank", () => {
    const db = freshDb();
    const m = started(db);
    const d = meetingDetail(db, ctxFor(db, "rafael"), m.id, LATER)!;
    expect(d.reviewTasks.map((t) => t.title)).toContain("Testar dois novos assuntos de e-mail frio");
    expect(d.issues.slice(0, 3).map((i) => i.rank)).toEqual([1, 2, 3]);
    expect(d.priorities.map((p) => p.title)).toContain("Padronizar a qualificação de leads");
  });

  it("HU-EXE-10: outra reunião da mesma equipe em andamento impede iniciar", () => {
    const db = freshDb();
    started(db);
    const ctx = ctxFor(db, "rafael");
    const second = exec(() => saveSeries(db, ctx, { team_id: team(db, "Pré-vendas").id, name: "Revisão extra", weekday: "5", start_time: "16:00", duration_minutes: "30", facilitator_user_id: USER.rafael, ...blocks([0, 0, 0, 0, 0, 30]) }, NOW));
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    const r = exec(() => startMeeting(db, ctx, { meeting_id: second.meetingId! }, LATER));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/em andamento/);
  });

  it("RN-EXE-042: mudar de bloco marca o início do bloco e não encerra nada", () => {
    const db = freshDb();
    const m = started(db);
    const later = new Date(LATER.getTime() + 20 * 60_000);
    expect(exec(() => setMeetingBlock(db, ctxFor(db, "rafael"), { meeting_id: m.id, block: "5" }, later)).ok).toBe(true);
    expect(m.current_block).toBe(5);
    expect(m.agenda[5].started_at).toBe(later.toISOString());
    expect(m.status).toBe("in_progress");
    expect(exec(() => setMeetingBlock(db, ctxFor(db, "bianca"), { meeting_id: m.id, block: "1" }, later)).ok).toBe(false);
  });

  it("HU-EXE-10 e RN-EXE-032: resolver na reunião com 2 tarefas grava meeting_id, issue_id, prazo +7 e resolved_in_meeting_id", () => {
    const db = freshDb();
    const m = started(db);
    const i = issue(db, "Leads de evento chegam sem cargo e sem tamanho da empresa");
    const r = exec(() =>
      resolveIssue(db, ctxFor(db, "rafael"), {
        issue_id: i.id,
        meeting_id: m.id,
        resolution: "O time de eventos passa a exigir cargo e porte no formulário.",
        task_1_title: "Pedir os campos obrigatórios ao time de eventos",
        task_1_assignee_user_id: USER.larissa,
        task_2_title: "Completar cargo e porte dos leads atuais",
        task_2_assignee_user_id: USER.bianca,
      }, LATER),
    );
    expect(r.ok).toBe(true);
    const tasks = db.tasks.filter((t) => t.meeting_id === m.id);
    expect(tasks).toHaveLength(2);
    for (const t of tasks) {
      expect(t.issue_id).toBe(i.id);
      expect(t.origin_type).toBe("meeting");
      expect(t.due_on).toBe("2026-12-28");
    }
    expect(i.status).toBe("resolved");
    expect(i.resolved_in_meeting_id).toBe(m.id);
    expect(db.meeting_issue_discussions.find((d) => d.meeting_id === m.id && d.issue_id === i.id)?.outcome).toBe("resolved");
  });

  it("RN-EXE-043: tarefa criada na reunião a partir de uma issue tem meeting_id, issue_id, origem meeting e prazo +7", () => {
    const db = freshDb();
    const m = started(db);
    const i = issue(db, "Taxa de resposta dos e-mails frios caiu para 2%");
    const r = exec(() => createTask(db, ctxFor(db, "rafael"), { meeting_id: m.id, issue_id: i.id, title: "Comparar a taxa por segmento", assignee_user_id: USER.bianca }, LATER));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const t = db.tasks.find((x) => x.id === r.id)!;
    expect(t).toMatchObject({ meeting_id: m.id, issue_id: i.id, origin_type: "meeting", due_on: "2026-12-28", team_id: m.team_id });
  });

  it("RN-EXE-044: issue discutida e não resolvida fica para a próxima e continua aberta", () => {
    const db = freshDb();
    const m = started(db);
    const i = issue(db, "Agenda dos executivos de contas lotada nas quintas");
    expect(exec(() => carryOverIssue(db, ctxFor(db, "rafael"), { meeting_id: m.id, issue_id: i.id }, LATER)).ok).toBe(true);
    expect(i.status).toBe("open");
    expect(db.meeting_issue_discussions.find((d) => d.meeting_id === m.id && d.issue_id === i.id)?.outcome).toBe("carried_over");
  });

  it("avisos: participante registra; quem conduz transforma em issue da equipe", () => {
    const db = freshDb();
    const m = started(db);
    const a = exec(() => addAnnouncement(db, ctxFor(db, "bianca"), { meeting_id: m.id, kind: "customer", text: "Cliente da feira pediu demonstração para janeiro, sem dono definido." }, LATER));
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    const c = exec(() => convertAnnouncement(db, ctxFor(db, "rafael"), { announcement_id: a.id }, LATER));
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect(db.issues.find((i) => i.id === c.id)).toMatchObject({ team_id: m.team_id, source: "meeting", horizon: "weekly" });
  });
});

describe("encerrar a reunião (HU-EXE-11, RN-EXE-045 a 048)", () => {
  it("HU-EXE-11 e RN-EXE-045: 5 presentes e 4 notas (8, 9, 7, 10) dão média 8,5", () => {
    expect(averageRating([8, 9, 7, 10, null])).toBe(8.5);
    expect(averageRating([null, null])).toBeNull();
  });

  it("RN-EXE-045: a média ignora quem não votou; ausente não vota", () => {
    const db = freshDb();
    const m = started(db);
    expect(exec(() => setAttendance(db, ctxFor(db, "rafael"), { meeting_id: m.id, user_id: USER.larissa, attendance: "absent" }, LATER)).ok).toBe(true);
    expect(exec(() => rateMeeting(db, ctxFor(db, "rafael"), { meeting_id: m.id, rating: "8" }, LATER)).ok).toBe(true);
    expect(exec(() => rateMeeting(db, ctxFor(db, "bianca"), { meeting_id: m.id, rating: "9", rating_comment: "" }, LATER)).ok).toBe(true);
    const absent = exec(() => rateMeeting(db, ctxFor(db, "larissa"), { meeting_id: m.id, rating: "3" }, LATER));
    expect(absent.ok).toBe(false);
    expect(exec(() => endMeeting(db, ctxFor(db, "rafael"), { meeting_id: m.id }, LATER)).ok).toBe(true);
    expect(m.average_rating).toBe(8.5);
  });

  it("HU-EXE-11, RN-EXE-046 e RN-EXE-048: ao encerrar, os presentes recebem a ata e a próxima reunião é criada", () => {
    const db = freshDb();
    const m = started(db);
    const r = exec(() => endMeeting(db, ctxFor(db, "rafael"), { meeting_id: m.id, notes: "Semana curta por causa do feriado." }, LATER));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(m.status).toBe("completed");
    const minutes = db.notifications.filter((n) => n.type === "meeting.minutes" && n.entity_id === m.id);
    expect(minutes.map((n) => n.recipient_user_id).sort()).toEqual([USER.rafael, USER.bianca, USER.larissa].sort());
    const next = db.meetings.find((x) => x.id === r.nextId)!;
    expect(next.status).toBe("scheduled");
    expect(next.scheduled_for).toBe("2026-12-28T12:00:00.000Z");
    expect(db.outbox_events.some((e) => e.event_type === "execution.meeting.completed")).toBe(true);
  });

  it("RN-EXE-047: reunião em andamento há mais de 4 horas aparece para o worker encerrar", () => {
    const db = freshDb();
    const m = started(db);
    expect(staleMeetings(db, new Date(LATER.getTime() + 3 * 3_600_000))).toEqual([]);
    expect(staleMeetings(db, new Date(LATER.getTime() + 4 * 3_600_000 + 60_000))).toEqual([{ meetingId: m.id, facilitatorUserId: USER.rafael }]);
  });

  it("RN-EXE-048: série sem reunião agendada e a até 7 dias da próxima data precisa de reunião nova", () => {
    const db = freshDb();
    expect(seriesNeedingNext(db, ORG.nuvem, NOW)).toEqual([]);
    const m = scheduled(db, "Pré-vendas");
    db.meetings.splice(db.meetings.indexOf(m), 1);
    expect(seriesNeedingNext(db, ORG.nuvem, NOW)).toEqual([m.series_id]);
  });

  it("cancelar uma reunião agendada exige conduzir e agenda a seguinte da série (RN-EXE-048)", () => {
    const db = freshDb();
    const m = scheduled(db, "Pré-vendas");
    expect(exec(() => cancelMeeting(db, ctxFor(db, "bianca"), { meeting_id: m.id }, NOW)).ok).toBe(false);
    expect(exec(() => cancelMeeting(db, ctxFor(db, "rafael"), { meeting_id: m.id, reason: "Feriado" }, NOW)).ok).toBe(true);
    expect(m.status).toBe("canceled");
    expect(scheduled(db, "Pré-vendas").scheduled_for).toBe("2026-12-28T12:00:00.000Z");
  });
});

describe("leitura das reuniões", () => {
  it("reunião de equipe fora do escopo não é encontrada (404)", () => {
    const db = freshDb();
    const fechamento = scheduled(db, "Fechamento");
    expect(meetingDetail(db, ctxFor(db, "bianca"), fechamento.id, NOW)).toBeNull();
    expect(meetingDetail(db, ctxFor(db, "roberta", "litoral"), fechamento.id, NOW)).toBeNull();
    expect(meetingDetail(db, ctxFor(db, "rafael"), fechamento.id, NOW)).not.toBeNull();
  });

  it("tela 10: histórico com nota média e a próxima reunião da série", () => {
    const db = freshDb();
    const home = meetingsHome(db, ctxFor(db, "bianca"));
    expect(home.team?.name).toBe("Pré-vendas");
    expect(home.series[0].next?.status).toBe("scheduled");
    expect(home.history.map((h) => h.averageRating)).toEqual([8, 8, 8]);
    expect(home.canManage).toBe(false);
  });
});

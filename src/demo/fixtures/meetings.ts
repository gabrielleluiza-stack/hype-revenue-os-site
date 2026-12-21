import { addDays, isoWeekday, localDate, zonedInstant } from "@/core/calendar";

import type { DemoDatabase, MeetingBlock, MeetingIssueOutcome, MeetingSeriesRow, TaskRow } from "../schema";
import { demoId } from "./ids";
import { NUVEM } from "./organizations";
import { BIANCA, MARINA, OTHER_MEMBERS, RAFAEL } from "./profiles";
import { litoralDadosStructure, nuvemAgilStructure, type StructureSpec } from "./structure";

/**
 * Reuniões Semanais de Gestão fictícias (E2, tela 10), com datas relativas a hoje.
 * Blocos e tempos são do modelo da Hype, configuráveis por empresa (D-11).
 */

const USER: Record<string, string> = {
  marina: MARINA.id,
  rafael: RAFAEL.id,
  bianca: BIANCA.id,
  ...Object.fromEntries(Object.entries(OTHER_MEMBERS).map(([k, p]) => [k, p.id])),
};

const block = (type: MeetingBlock["type"], label: string, minutes: number): MeetingBlock => ({ type, label, minutes });
const HYPE_AGENDA: MeetingBlock[] = [
  block("opening", "Abertura", 5),
  block("indicators", "Indicadores", 10),
  block("priorities", "Prioridades", 10),
  block("announcements", "Avisos", 5),
  block("tasks_review", "Revisão de tarefas", 10),
  block("issues", "Issues", 45),
  block("closing", "Fechamento", 5),
];
const SHORT_AGENDA: MeetingBlock[] = [
  block("opening", "Abertura", 5),
  block("indicators", "Indicadores", 10),
  block("priorities", "Prioridades", 5),
  block("tasks_review", "Revisão de tarefas", 10),
  block("issues", "Issues", 25),
  block("closing", "Fechamento", 5),
];

type PastMeeting = {
  /** Semanas atrás. */
  weeksAgo: number;
  ratings: Record<string, number | null>;
  notes?: string;
  discussions?: { issue: string; outcome: MeetingIssueOutcome }[];
  announcements?: { author: string; kind: "customer" | "team" | "general"; text: string }[];
  tasks?: { title: string; assignee: string; status: TaskRow["status"]; issue?: string }[];
};

type SeriesSpec = {
  team: string;
  name: string;
  weekday: number;
  start: string;
  facilitator: string;
  noteTaker?: string;
  agenda: MeetingBlock[];
  past: PastMeeting[];
};

const NUVEM_SERIES: SeriesSpec[] = [
  {
    team: "prevendas",
    name: "Reunião semanal de Pré-vendas",
    weekday: 1,
    start: "09:00",
    facilitator: "rafael",
    noteTaker: "bianca",
    agenda: HYPE_AGENDA,
    past: [
      {
        weeksAgo: 1,
        ratings: { rafael: 9, bianca: 8, larissa: 7 },
        notes: "Semana de evento: prioridade é qualificar os leads novos antes de sexta.",
        discussions: [{ issue: "Taxa de resposta dos e-mails frios caiu para 2%", outcome: "carried_over" }],
        announcements: [
          { author: "larissa", kind: "customer", text: "A Constru Fácil renovou por mais dois anos e pediu indicação de parceiros." },
          { author: "rafael", kind: "team", text: "O Ricardo termina a rampa na sexta e assume a fila de leads de parceiros." },
        ],
        tasks: [
          { title: "Testar dois novos assuntos de e-mail frio", assignee: "bianca", status: "in_progress", issue: "Taxa de resposta dos e-mails frios caiu para 2%" },
          { title: "Mandar ao marketing a lista de eventos do primeiro trimestre", assignee: "larissa", status: "done" },
        ],
      },
      { weeksAgo: 2, ratings: { rafael: 8, bianca: 8, larissa: null } },
      {
        weeksAgo: 3,
        ratings: { rafael: 7, bianca: 9, larissa: 8 },
        discussions: [{ issue: "Leads duplicados no CRM", outcome: "resolved" }],
      },
    ],
  },
  {
    team: "fechamento",
    name: "Reunião semanal de Fechamento",
    weekday: 2,
    start: "10:00",
    facilitator: "rafael",
    noteTaker: "thiago",
    agenda: SHORT_AGENDA,
    past: [
      { weeksAgo: 1, ratings: { rafael: 8, thiago: 9 } },
      { weeksAgo: 2, ratings: { rafael: 7, thiago: 7 } },
    ],
  },
];

const LITORAL_SERIES: SeriesSpec[] = [
  { team: "vendas", name: "Reunião semanal de Vendas", weekday: 3, start: "14:00", facilitator: "roberta", agenda: SHORT_AGENDA, past: [{ weeksAgo: 1, ratings: { roberta: 9 } }] },
];

const average = (values: (number | null)[]) => {
  const given = values.filter((v): v is number => v !== null);
  return given.length ? Math.round((given.reduce((s, v) => s + v, 0) / given.length) * 10) / 10 : null;
};

/** Próxima data local (hoje ou depois) no dia da semana, ainda por acontecer. */
function nextDate(weekday: number, start: string, timezone: string, now: Date): string {
  let day = localDate(now, timezone);
  while (isoWeekday(day) !== weekday || zonedInstant(day, start, timezone) <= now) day = addDays(day, 1);
  return day;
}

export function addMeetings(db: DemoDatabase, orgN: number, now: Date) {
  const orgId = demoId("organization", orgN, 1);
  const org = db.organizations.find((o) => o.id === orgId)!;
  const spec: StructureSpec = orgN === NUVEM ? nuvemAgilStructure : litoralDadosStructure;
  const teamId = (key: string) => demoId("team", orgN, spec.teams.findIndex((t) => t.key === key) + 1);
  const issue = (title: string) => {
    const i = db.issues.find((x) => x.organization_id === orgId && x.title === title);
    if (!i) throw new Error(`Issue desconhecida: ${title}`);
    return i;
  };
  let meetingN = 0;
  let extraN = 0;
  let taskN = 100;

  (orgN === NUVEM ? NUVEM_SERIES : LITORAL_SERIES).forEach((s, si) => {
    const duration = s.agenda.reduce((sum, b) => sum + b.minutes, 0);
    const series: MeetingSeriesRow = {
      id: demoId("meeting_series", orgN, si + 1),
      organization_id: orgId,
      team_id: teamId(s.team),
      name: s.name,
      weekday: s.weekday,
      start_time: s.start,
      duration_minutes: duration,
      facilitator_user_id: USER[s.facilitator],
      note_taker_user_id: s.noteTaker ? USER[s.noteTaker] : null,
      agenda_template: s.agenda,
      archived_at: null,
      created_at: addDays(localDate(now, org.timezone), -60) + "T12:00:00.000Z",
      updated_at: addDays(localDate(now, org.timezone), -60) + "T12:00:00.000Z",
    };
    db.meeting_series.push(series);
    const next = nextDate(s.weekday, s.start, org.timezone, now);

    for (const p of s.past) {
      const date = addDays(next, -7 * p.weeksAgo);
      const scheduled = zonedInstant(date, s.start, org.timezone);
      const started = new Date(scheduled.getTime() + 2 * 60_000).toISOString();
      const ended = new Date(scheduled.getTime() + (duration + 4) * 60_000).toISOString();
      const id = demoId("meeting", orgN, ++meetingN);
      db.meetings.push({
        id,
        organization_id: orgId,
        series_id: series.id,
        team_id: series.team_id,
        scheduled_for: scheduled.toISOString(),
        status: "completed",
        facilitator_user_id: series.facilitator_user_id,
        agenda: s.agenda.map((b) => ({ ...b, started_at: null })),
        current_block: null,
        started_at: started,
        ended_at: ended,
        notes: p.notes ?? null,
        average_rating: average(Object.values(p.ratings)),
        created_at: started,
        updated_at: ended,
      });
      for (const [user, rating] of Object.entries(p.ratings))
        db.meeting_attendees.push({ organization_id: orgId, meeting_id: id, user_id: USER[user], attendance: "present", rating, rating_comment: null });
      for (const d of p.discussions ?? []) {
        const i = issue(d.issue);
        db.meeting_issue_discussions.push({ id: demoId("meeting_discussion", orgN, ++extraN), organization_id: orgId, meeting_id: id, issue_id: i.id, outcome: d.outcome, discussed_at: ended });
        if (d.outcome === "resolved") Object.assign(i, { resolved_in_meeting_id: id, resolved_at: ended, updated_at: ended });
      }
      for (const a of p.announcements ?? [])
        db.meeting_announcements.push({ id: demoId("meeting_announcement", orgN, ++extraN), organization_id: orgId, meeting_id: id, author_user_id: USER[a.author], kind: a.kind, text: a.text, converted_issue_id: null, created_at: started });
      for (const t of p.tasks ?? []) {
        const linked = t.issue ? issue(t.issue) : null;
        db.tasks.push({
          id: demoId("task", orgN, ++taskN),
          organization_id: orgId,
          title: t.title,
          description: null,
          assignee_user_id: USER[t.assignee],
          created_by: series.facilitator_user_id,
          team_id: series.team_id,
          due_on: addDays(date, 9),
          priority: "normal",
          status: t.status,
          completion_criteria: null,
          origin_type: "meeting",
          origin_ref: id,
          meeting_id: id,
          priority_id: null,
          issue_id: linked?.id ?? null,
          goal_id: null,
          completed_at: t.status === "done" ? addDays(date, 3) + "T18:00:00.000Z" : null,
          completed_by: t.status === "done" ? USER[t.assignee] : null,
          canceled_reason: null,
          created_at: ended,
          updated_at: ended,
        });
      }
    }

    const scheduled = zonedInstant(next, s.start, org.timezone).toISOString();
    db.meetings.push({
      id: demoId("meeting", orgN, ++meetingN),
      organization_id: orgId,
      series_id: series.id,
      team_id: series.team_id,
      scheduled_for: scheduled,
      status: "scheduled",
      facilitator_user_id: series.facilitator_user_id,
      agenda: s.agenda.map((b) => ({ ...b })),
      current_block: null,
      started_at: null,
      ended_at: null,
      notes: null,
      average_rating: null,
      created_at: series.created_at,
      updated_at: series.created_at,
    });
  });
}

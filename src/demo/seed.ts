import { ROLE_TEMPLATES } from "@/core/authorization/matrix.generated";

import { LITORAL, NUVEM, demoOrganizations } from "./fixtures/organizations";
import { BIANCA, MARINA, OTHER_MEMBERS, PAULO, RAFAEL, demoProfiles } from "./fixtures/profiles";
import { addExecution } from "./fixtures/execution";
import { addMetrics } from "./fixtures/metrics";
import { addGoalsAndPlan } from "./fixtures/goals";
import { addMeetings } from "./fixtures/meetings";
import { addIssuesAndTasks } from "./fixtures/work";
import { SEEDED_AT, demoId } from "./fixtures/ids";
import { litoralDadosStructure, nuvemAgilStructure, type DemoUserKey, type StructureSpec } from "./fixtures/structure";
import type { DemoDatabase, OrganizationMemberRow, RoleRow } from "./schema";

/** Muda quando a forma dos dados semeados muda; um arquivo salvo de versão diferente é descartado. */
export const SEED_VERSION = 7;

export const USERS: Record<DemoUserKey, string> = {
  marina: MARINA.id,
  rafael: RAFAEL.id,
  bianca: BIANCA.id,
  ...(Object.fromEntries(Object.entries(OTHER_MEMBERS).map(([k, p]) => [k, p.id])) as Record<keyof typeof OTHER_MEMBERS, string>),
};

export const ROLE_NAMES: Record<keyof typeof ROLE_TEMPLATES, { name: string; description: string }> = {
  org_admin: { name: "Administração", description: "Administra a organização, pessoas, papéis e vê tudo." },
  manager: { name: "Gestão", description: "Conduz o próprio departamento e vê a própria linha de gestão." },
  member: { name: "Colaborador(a)", description: "Cuida do que é seu e vê o que é da sua equipe." },
  external_consultant: {
    name: "Consultoria externa",
    description: "Acesso temporário para apoiar a gestão. Nunca administra nem vê dados de pessoas.",
  },
};

function emailFor(name: string, domain: string): string {
  const [first, ...rest] = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(" ");
  return `${first}.${rest.at(-1)}@${domain}`;
}

function member(orgId: string, userId: string, extra: Partial<OrganizationMemberRow> = {}): OrganizationMemberRow {
  return {
    organization_id: orgId,
    user_id: userId,
    member_type: "internal",
    status: "active",
    expires_at: null,
    invited_by: MARINA.id,
    joined_at: SEEDED_AT,
    removed_at: null,
    created_at: SEEDED_AT,
    updated_at: SEEDED_AT,
    ...extra,
  };
}

function addStructure(db: DemoDatabase, orgN: number, spec: StructureSpec, emailDomain: string) {
  const orgId = demoId("organization", orgN, 1);
  const ids = (kind: "department" | "team" | "job_position" | "person", keys: { key: string }[]) =>
    new Map(keys.map((item, i) => [item.key, demoId(kind, orgN, i + 1)]));
  const dept = ids("department", spec.departments);
  const team = ids("team", spec.teams);
  const job = ids("job_position", spec.jobPositions);
  const person = ids("person", spec.people);
  const ref = (map: Map<string, string>, key: string | undefined) => {
    if (key === undefined) return null;
    const id = map.get(key);
    if (!id) throw new Error(`Chave desconhecida nos dados de demonstração: ${key}`);
    return id;
  };
  const stamps = { created_at: SEEDED_AT, updated_at: SEEDED_AT, archived_at: null };

  for (const d of spec.departments)
    db.departments.push({
      id: dept.get(d.key)!,
      organization_id: orgId,
      name: d.name,
      parent_id: ref(dept, d.parent),
      head_person_id: ref(person, d.head),
      ...stamps,
    });
  for (const t of spec.teams)
    db.teams.push({
      id: team.get(t.key)!,
      organization_id: orgId,
      department_id: ref(dept, t.department)!,
      name: t.name,
      lead_person_id: ref(person, t.lead),
      ...stamps,
    });
  for (const j of spec.jobPositions)
    db.job_positions.push({
      id: job.get(j.key)!,
      organization_id: orgId,
      name: j.name,
      seniority: j.seniority,
      sales_function: j.sales_function ?? null,
      description: null,
      ...stamps,
    });

  let membership = 0;
  for (const p of spec.people) {
    const userId = p.user ? USERS[p.user] : null;
    db.org_people.push({
      id: person.get(p.key)!,
      organization_id: orgId,
      user_id: userId,
      full_name: p.name,
      work_email: emailFor(p.name, emailDomain),
      job_position_id: ref(job, p.job),
      department_id: ref(dept, p.department),
      manager_person_id: ref(person, p.manager),
      employment_status: p.status ?? "active",
      started_on: p.started_on,
      ended_on: p.ended_on ?? null,
      created_by: MARINA.id,
      ...stamps,
    });
    for (const t of p.teams ?? []) {
      const teamSpec = spec.teams.find((x) => x.key === t)!;
      db.team_memberships.push({
        id: demoId("team_membership", orgN, ++membership),
        organization_id: orgId,
        team_id: ref(team, t)!,
        person_id: person.get(p.key)!,
        role_in_team: teamSpec.lead === p.key ? "lead" : "member",
        started_on: p.started_on,
        ended_on: null,
      });
    }
  }

  // Papéis-modelo copiados para a organização, editáveis depois (ADR-005).
  const roleKeys = Object.keys(ROLE_TEMPLATES) as (keyof typeof ROLE_TEMPLATES)[];
  roleKeys.forEach((key, i) => {
    const role: RoleRow = {
      id: demoId("role", orgN, i + 1),
      organization_id: orgId,
      key,
      name: ROLE_NAMES[key].name,
      description: ROLE_NAMES[key].description,
      is_system: true,
      ...stamps,
    };
    db.roles.push(role);
    for (const [permission_key, scope] of Object.entries(ROLE_TEMPLATES[key].permissions))
      db.role_permissions.push({ organization_id: orgId, role_id: role.id, permission_key, scope });
  });
}

function grant(db: DemoDatabase, orgId: string, userId: string, roleKey: keyof typeof ROLE_TEMPLATES) {
  const role = db.roles.find((r) => r.organization_id === orgId && r.key === roleKey)!;
  db.member_roles.push({
    organization_id: orgId,
    user_id: userId,
    role_id: role.id,
    granted_by: MARINA.id,
    granted_at: SEEDED_AT,
  });
}

/**
 * Monta o banco de demonstração do zero. Determinístico para o mesmo dia: os ciclos e
 * prioridades acompanham a data de hoje, para a demonstração nunca ficar "no passado".
 */
export function buildSeed(now: Date = new Date()): DemoDatabase {
  const db: DemoDatabase = {
    organizations: structuredClone(demoOrganizations),
    profiles: structuredClone(demoProfiles),
    organization_members: [],
    departments: [],
    teams: [],
    job_positions: [],
    org_people: [],
    team_memberships: [],
    roles: [],
    role_permissions: [],
    member_roles: [],
    audit_log: [],
    outbox_events: [],
    org_periods: [],
    execution_cycles: [],
    priorities: [],
    priority_milestones: [],
    priority_updates: [],
    metric_definitions: [],
    metric_definition_versions: [],
    metric_targets: [],
    metric_values: [],
    scorecards: [],
    scorecard_items: [],
    issues: [],
    tasks: [],
    task_dependencies: [],
    notifications: [],
    meeting_series: [],
    meetings: [],
    meeting_attendees: [],
    meeting_announcements: [],
    meeting_issue_discussions: [],
    goals: [],
    strategic_plans: [],
    strategic_plan_versions: [],
  };

  addStructure(db, NUVEM, nuvemAgilStructure, "nuvemagil.example");
  addStructure(db, LITORAL, litoralDadosStructure, "litoraldados.example");

  const nuvem = demoId("organization", NUVEM, 1);
  const litoral = demoId("organization", LITORAL, 1);

  db.organization_members.push(
    member(nuvem, MARINA.id, { invited_by: null }),
    member(nuvem, RAFAEL.id),
    member(nuvem, BIANCA.id),
    member(nuvem, PAULO.id, { member_type: "external_consultant", expires_at: "2027-06-30T23:59:59.000Z" }),
    member(litoral, MARINA.id, { invited_by: null }),
  );
  grant(db, nuvem, MARINA.id, "org_admin");
  grant(db, nuvem, RAFAEL.id, "manager");
  grant(db, nuvem, BIANCA.id, "member");
  grant(db, nuvem, PAULO.id, "external_consultant");
  grant(db, litoral, MARINA.id, "org_admin");

  // Outras pessoas com acesso, para dar responsáveis variados às prioridades e tarefas.
  const others: [string, DemoUserKey, keyof typeof ROLE_TEMPLATES][] = [
    [nuvem, "helena", "manager"],
    [nuvem, "andre", "manager"],
    [nuvem, "carolina", "manager"],
    [nuvem, "fernando", "manager"],
    [nuvem, "larissa", "member"],
    [nuvem, "thiago", "member"],
    [litoral, "roberta", "manager"],
    [litoral, "henrique", "manager"],
  ];
  for (const [org, key, role] of others) {
    db.organization_members.push(member(org, USERS[key]));
    grant(db, org, USERS[key], role);
  }

  addExecution(db, NUVEM, now);
  addExecution(db, LITORAL, now);
  addMetrics(db, NUVEM, now);
  addMetrics(db, LITORAL, now);
  addIssuesAndTasks(db, NUVEM, now);
  addIssuesAndTasks(db, LITORAL, now);
  addMeetings(db, NUVEM, now);
  addMeetings(db, LITORAL, now);
  addGoalsAndPlan(db, NUVEM, now);
  addGoalsAndPlan(db, LITORAL, now);

  return db;
}

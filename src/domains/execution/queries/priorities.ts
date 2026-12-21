import { daysBetween, localDate } from "@/core/calendar";
import { authorize, can, type AuthzContext, type ResourceRef } from "@/core/authorization";
import type { PriorityRow } from "@/demo/schema";

import {
  CLOSED_PRIORITY,
  OPEN_PRIORITY,
  STALE_AFTER_DAYS,
  type CycleView,
  type ExecutionTables,
  type PriorityDetail,
  type PriorityListItem,
} from "../types";

type Db = Readonly<ExecutionTables>;

export function priorityRef(p: Pick<PriorityRow, "owner_user_id" | "created_by" | "team_id" | "department_id">): ResourceRef {
  return { ownerUserIds: [p.owner_user_id, p.created_by], teamId: p.team_id, departmentId: p.department_id };
}

export function today(db: Db, organizationId: string, now = new Date()): string {
  const org = db.organizations.find((o) => o.id === organizationId)!;
  return localDate(now, org.timezone);
}

export function memberName(db: Db, userId: string): string {
  return db.profiles.find((p) => p.id === userId)?.full_name ?? "Pessoa removida";
}

const toCycle = (c: ExecutionTables["execution_cycles"][number]): CycleView => ({
  id: c.id,
  name: c.name,
  startsOn: c.starts_on,
  endsOn: c.ends_on,
  status: c.status,
});

export function listCycles(db: Db, ctx: AuthzContext): CycleView[] {
  return db.execution_cycles
    .filter((c) => c.organization_id === ctx.organizationId)
    .sort((a, b) => a.starts_on.localeCompare(b.starts_on))
    .map(toCycle);
}

function toItem(db: Db, p: PriorityRow, todayStr: string): PriorityListItem {
  const unit = p.team_id
    ? db.teams.find((t) => t.id === p.team_id)?.name
    : p.department_id
      ? db.departments.find((d) => d.id === p.department_id)?.name
      : null;
  const milestones = db.priority_milestones.filter((m) => m.priority_id === p.id);
  const daysSinceUpdate = p.last_update_at ? daysBetween(p.last_update_at.slice(0, 10), todayStr) : null;
  const reference = p.last_update_at?.slice(0, 10) ?? p.created_at.slice(0, 10);
  return {
    id: p.id,
    title: p.title,
    level: p.level,
    status: p.status,
    ownerUserId: p.owner_user_id,
    ownerName: memberName(db, p.owner_user_id),
    unitName: unit ?? null,
    teamId: p.team_id,
    departmentId: p.department_id,
    dueOn: p.due_on,
    daysSinceUpdate,
    // RN-EXE-022: sem atualização há 8 dias ou mais, destacada.
    stale: OPEN_PRIORITY.includes(p.status) && daysBetween(reference, todayStr) >= STALE_AFTER_DAYS,
    milestones: { done: milestones.filter((m) => m.done_at).length, total: milestones.length },
    copiedFromId: p.copied_from_id,
  };
}

/** Tela 1: prioridades de um ciclo (o ativo, por padrão), com filtros por equipe e responsável. */
export function cycleOverview(
  db: Db,
  ctx: AuthzContext,
  opts: { cycleId?: string; teamId?: string; ownerUserId?: string } = {},
  now = new Date(),
) {
  const cycles = listCycles(db, ctx);
  const cycle =
    cycles.find((c) => c.id === opts.cycleId) ?? cycles.find((c) => c.status === "active") ?? cycles.at(-1) ?? null;
  const todayStr = today(db, ctx.organizationId, now);
  const priorities = cycle
    ? db.priorities
        .filter((p) => p.organization_id === ctx.organizationId && p.cycle_id === cycle.id)
        .filter((p) => authorize(ctx, "execution.priority.read", priorityRef(p)))
        .filter((p) => !opts.teamId || p.team_id === opts.teamId)
        .filter((p) => !opts.ownerUserId || p.owner_user_id === opts.ownerUserId)
        .map((p) => toItem(db, p, todayStr))
        .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"))
    : [];
  return {
    cycles,
    cycle,
    priorities,
    canCreate: can(ctx, "execution.priority.create"),
    canManageCycles: can(ctx, "execution.cycle.manage"),
  };
}

/** Tela 2. null se não existe nesta organização ou está fora do escopo (a rota responde 404). */
export function priorityDetail(db: Db, ctx: AuthzContext, priorityId: string, now = new Date()): PriorityDetail | null {
  const p = db.priorities.find((x) => x.id === priorityId && x.organization_id === ctx.organizationId);
  if (!p || !authorize(ctx, "execution.priority.read", priorityRef(p))) return null;
  const cycle = db.execution_cycles.find((c) => c.id === p.cycle_id)!;
  const open = OPEN_PRIORITY.includes(p.status);
  return {
    ...toItem(db, p, today(db, ctx.organizationId, now)),
    description: p.description,
    successCriteria: p.success_criteria,
    closeNote: p.close_note,
    closedAt: p.closed_at,
    cycle: toCycle(cycle),
    milestoneList: db.priority_milestones
      .filter((m) => m.priority_id === p.id)
      .sort((a, b) => a.position - b.position)
      .map((m) => ({ id: m.id, title: m.title, dueOn: m.due_on, done: Boolean(m.done_at) })),
    updates: db.priority_updates
      .filter((u) => u.priority_id === p.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((u) => ({ id: u.id, authorName: memberName(db, u.author_user_id), status: u.status, note: u.note, createdAt: u.created_at })),
    can: {
      update: open && cycle.status !== "closed" && authorize(ctx, "execution.priority.update", priorityRef(p)),
      close: open && cycle.status !== "closed" && authorize(ctx, "execution.priority.close", priorityRef(p)),
      reopen: CLOSED_PRIORITY.includes(p.status) && cycle.status !== "closed" && authorize(ctx, "execution.priority.close", priorityRef(p)),
    },
  };
}

/** Opções do formulário de prioridade, limitadas ao que o escopo de criação alcança. */
export function priorityFormOptions(db: Db, ctx: AuthzContext) {
  if (!can(ctx, "execution.priority.create")) return null;
  const org = ctx.organizationId;
  const departments = db.departments
    .filter((d) => d.organization_id === org && !d.archived_at && authorize(ctx, "execution.priority.create", { departmentId: d.id }))
    .map((d) => ({ id: d.id, name: d.name }));
  const teams = db.teams
    .filter((t) => t.organization_id === org && !t.archived_at && authorize(ctx, "execution.priority.create", { teamId: t.id }))
    .map((t) => ({ id: t.id, name: t.name }));
  const members = db.organization_members
    .filter((m) => m.organization_id === org && m.status === "active")
    .map((m) => ({ id: m.user_id, name: memberName(db, m.user_id) }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const cycles = db.execution_cycles
    .filter((c) => c.organization_id === org && c.status !== "closed")
    .sort((a, b) => a.starts_on.localeCompare(b.starts_on))
    .map(toCycle);
  return { companyAllowed: authorize(ctx, "execution.priority.create", {}), departments, teams, members, cycles };
}

/** Tela 11: o que impede encerrar o ciclo ativo e o que vem depois. */
export function planningOverview(db: Db, ctx: AuthzContext, now = new Date()) {
  const org = ctx.organizationId;
  const cycles = listCycles(db, ctx);
  const active = cycles.find((c) => c.status === "active") ?? null;
  const planned = cycles.filter((c) => c.status === "planned");
  const todayStr = today(db, org, now);
  const inCycle = (id: string) => db.priorities.filter((p) => p.organization_id === org && p.cycle_id === id);
  return {
    active,
    planned,
    closed: cycles.filter((c) => c.status === "closed").reverse(),
    pending: active ? inCycle(active.id).filter((p) => OPEN_PRIORITY.includes(p.status)).map((p) => toItem(db, p, todayStr)) : [],
    notDone: active ? inCycle(active.id).filter((p) => p.status === "not_done").length : 0,
    canManage: can(ctx, "execution.cycle.manage"),
    canClosePriorities: can(ctx, "execution.priority.close"),
    canCreate: can(ctx, "execution.priority.create"),
  };
}

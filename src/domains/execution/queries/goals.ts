import { authorize, can, type AuthzContext, type ResourceRef } from "@/core/authorization";
import type { GoalRow, Subject } from "@/demo/schema";

import { goalRef } from "../commands/goals";
import { CLOSED_PRIORITY, type ExecutionTables, type GoalStatus, type GoalType, type PriorityStatus } from "../types";
import { memberName, priorityRef } from "./priorities";
import { activeMembers } from "./work-shared";

type Db = Readonly<ExecutionTables>;

export type GoalNode = {
  id: string;
  title: string;
  goalType: GoalType;
  status: GoalStatus;
  unitLabel: string;
  ownerName: string;
  startsOn: string;
  endsOn: string;
  metricId: string | null;
  /** Sujeito da métrica: a unidade do objetivo (empresa, departamento ou equipe). [Hipótese] EX-08. */
  subject: Subject;
  successCriteria: string | null;
  priorities: number;
  children: GoalNode[];
};

export const goalSubject = (g: Pick<GoalRow, "department_id" | "team_id">): Subject => ({ department_id: g.department_id, team_id: g.team_id, person_id: null });

export function unitLabel(db: Db, g: Pick<GoalRow, "department_id" | "team_id">): string {
  if (g.team_id) return db.teams.find((t) => t.id === g.team_id)?.name ?? "Equipe removida";
  if (g.department_id) return db.departments.find((d) => d.id === g.department_id)?.name ?? "Departamento removido";
  return "Empresa";
}

const visibleGoals = (db: Db, ctx: AuthzContext) =>
  db.goals.filter((g) => g.organization_id === ctx.organizationId && authorize(ctx, "execution.goal.read", goalRef(g)));

const visiblePriorities = (db: Db, ctx: AuthzContext, goalId: string) =>
  db.priorities.filter((p) => p.organization_id === ctx.organizationId && p.goal_id === goalId && authorize(ctx, "execution.priority.read", priorityRef(p)));

const GOAL_ORDER: Record<GoalStatus, number> = { active: 0, draft: 1, achieved: 2, not_achieved: 3, canceled: 4 };

/** Tela 8: árvore de objetivos visíveis. Um filho cujo pai está fora do escopo aparece na raiz. */
export function goalsTree(db: Db, ctx: AuthzContext) {
  const goals = visibleGoals(db, ctx);
  const ids = new Set(goals.map((g) => g.id));
  const toNode = (g: GoalRow, depth: number): GoalNode => ({
    id: g.id,
    title: g.title,
    goalType: g.goal_type,
    status: g.status,
    unitLabel: unitLabel(db, g),
    ownerName: memberName(db, g.owner_user_id),
    startsOn: g.starts_on,
    endsOn: g.ends_on,
    metricId: g.metric_id,
    subject: goalSubject(g),
    successCriteria: g.success_criteria,
    priorities: visiblePriorities(db, ctx, g.id).length,
    children: depth > 6 ? [] : sort(goals.filter((c) => c.parent_goal_id === g.id)).map((c) => toNode(c, depth + 1)),
  });
  const roots = sort(goals.filter((g) => !g.parent_goal_id || !ids.has(g.parent_goal_id))).map((g) => toNode(g, 0));
  return {
    roots,
    total: goals.length,
    canCreate: can(ctx, "execution.goal.manage"),
  };
}

function sort(goals: GoalRow[]) {
  return [...goals].sort((a, b) => GOAL_ORDER[a.status] - GOAL_ORDER[b.status] || a.ends_on.localeCompare(b.ends_on) || a.title.localeCompare(b.title, "pt-BR"));
}

/** Detalhe do objetivo. null fora do escopo (a rota responde 404). */
export function goalDetail(db: Db, ctx: AuthzContext, id: string) {
  const g = db.goals.find((x) => x.id === id && x.organization_id === ctx.organizationId);
  if (!g || !authorize(ctx, "execution.goal.read", goalRef(g))) return null;
  const parent = g.parent_goal_id ? db.goals.find((x) => x.id === g.parent_goal_id) : undefined;
  const children = sort(visibleGoals(db, ctx).filter((c) => c.parent_goal_id === g.id));
  const cycleName = (cycleId: string) => db.execution_cycles.find((c) => c.id === cycleId)?.name ?? "";
  const priorities = visiblePriorities(db, ctx, g.id).map((p) => ({
    id: p.id,
    title: p.title,
    status: p.status as PriorityStatus,
    ownerName: memberName(db, p.owner_user_id),
    cycleName: cycleName(p.cycle_id),
    canUnlink: authorize(ctx, "execution.priority.update", priorityRef(p)),
  }));
  const canManage = authorize(ctx, "execution.goal.manage", goalRef(g));
  const openCycles = new Set(db.execution_cycles.filter((c) => c.organization_id === ctx.organizationId && c.status !== "closed").map((c) => c.id));
  const linkable = db.priorities
    .filter(
      (p) =>
        p.organization_id === ctx.organizationId &&
        p.goal_id !== g.id &&
        openCycles.has(p.cycle_id) &&
        !CLOSED_PRIORITY.includes(p.status) &&
        authorize(ctx, "execution.priority.update", priorityRef(p)),
    )
    .map((p) => ({ id: p.id, title: p.title, cycleName: cycleName(p.cycle_id), linkedElsewhere: p.goal_id !== null }))
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
  return {
    goal: {
      id: g.id,
      title: g.title,
      description: g.description,
      goalType: g.goal_type,
      status: g.status,
      statusReason: g.status_reason,
      closedAt: g.closed_at,
      closedByName: g.closed_by ? memberName(db, g.closed_by) : null,
      unitLabel: unitLabel(db, g),
      ownerName: memberName(db, g.owner_user_id),
      startsOn: g.starts_on,
      endsOn: g.ends_on,
      metricId: g.metric_id,
      subject: goalSubject(g),
      successCriteria: g.success_criteria,
    },
    parent: parent && authorize(ctx, "execution.goal.read", goalRef(parent)) ? { id: parent.id, title: parent.title, status: parent.status } : null,
    children: children.map((c) => ({ id: c.id, title: c.title, status: c.status, unitLabel: unitLabel(db, c), ownerName: memberName(db, c.owner_user_id) })),
    priorities,
    linkable,
    canManage,
    canEdit: canManage && (g.status === "draft" || g.status === "active"),
    canActivate: canManage && g.status === "draft",
    canClose: canManage && g.status === "active",
    canReopen: canManage && g.status !== "draft" && g.status !== "active",
    canAddChild: can(ctx, "execution.goal.manage") && (g.status === "draft" || g.status === "active"),
  };
}

/** Descendentes de um objetivo (para não oferecer um deles como pai: `goal_cycle`). */
function descendants(db: Db, id: string): Set<string> {
  const out = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const c of db.goals.filter((g) => g.parent_goal_id === cur))
      if (!out.has(c.id)) {
        out.add(c.id);
        stack.push(c.id);
      }
  }
  return out;
}

/**
 * Opções do formulário de objetivo. null sem `execution.goal.manage` (ou sem alcance sobre o objetivo
 * editado); a rota responde 404.
 */
export function goalFormOptions(db: Db, ctx: AuthzContext, opts: { goalId?: string; parentId?: string } = {}, now = new Date()) {
  if (!can(ctx, "execution.goal.manage")) return null;
  const org = ctx.organizationId;
  const editing = opts.goalId ? db.goals.find((g) => g.id === opts.goalId && g.organization_id === org) : undefined;
  if (opts.goalId && (!editing || !authorize(ctx, "execution.goal.manage", goalRef(editing)) || (editing.status !== "draft" && editing.status !== "active"))) return null;

  const allUnits: { value: string; label: string; ref: ResourceRef }[] = [
    { value: "", label: "Empresa", ref: {} },
    ...db.departments.filter((d) => d.organization_id === org && !d.archived_at).map((d) => ({ value: `d:${d.id}`, label: `Departamento: ${d.name}`, ref: { departmentId: d.id } })),
    ...db.teams.filter((t) => t.organization_id === org && !t.archived_at).map((t) => ({ value: `t:${t.id}`, label: `Equipe: ${t.name}`, ref: { teamId: t.id } })),
  ];
  const units = allUnits.filter((u) => authorize(ctx, "execution.goal.manage", { ...u.ref, ownerUserIds: [ctx.userId] }) || authorize(ctx, "execution.goal.manage", u.ref));
  const owners = activeMembers(db, org, now).filter((m) => units.some((u) => authorize(ctx, "execution.goal.manage", { ...u.ref, ownerUserIds: [m.value] })));
  const blocked = editing ? descendants(db, editing.id).add(editing.id) : new Set<string>();
  const parents = sort(visibleGoals(db, ctx).filter((g) => !blocked.has(g.id) && (g.status === "draft" || g.status === "active"))).map((g) => ({
    value: g.id,
    label: `${g.title} (${unitLabel(db, g)})`,
  }));
  const parent = opts.parentId ? db.goals.find((g) => g.id === opts.parentId && g.organization_id === org) : undefined;
  const cycle = db.execution_cycles.find((c) => c.organization_id === org && c.status === "active");
  return {
    units: units.map(({ value, label }) => ({ value, label })),
    owners,
    parents,
    values: editing
      ? {
          goal_id: editing.id,
          title: editing.title,
          description: editing.description ?? "",
          goal_type: editing.goal_type,
          parent_goal_id: editing.parent_goal_id ?? "",
          owner_user_id: editing.owner_user_id,
          unit: editing.team_id ? `t:${editing.team_id}` : editing.department_id ? `d:${editing.department_id}` : "",
          metric_id: editing.metric_id ?? "",
          starts_on: editing.starts_on,
          ends_on: editing.ends_on,
          success_criteria: editing.success_criteria ?? "",
        }
      : {
          goal_id: "",
          title: "",
          description: "",
          goal_type: "result",
          parent_goal_id: parent && parents.some((p) => p.value === parent.id) ? parent.id : "",
          owner_user_id: owners.some((o) => o.value === ctx.userId) ? ctx.userId : (owners[0]?.value ?? ""),
          unit: units[0]?.value ?? "",
          metric_id: "",
          starts_on: cycle?.starts_on ?? "",
          ends_on: cycle?.ends_on ?? "",
          success_criteria: "",
        },
    status: editing?.status ?? null,
  };
}

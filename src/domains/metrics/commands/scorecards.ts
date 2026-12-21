import { z } from "zod";

import {
  DomainError,
  optionalId,
  parseInput,
  record,
  requirePermission,
} from "@/core/commands";
import {
  activeMembership,
  authorize,
  type AuthzContext,
} from "@/core/authorization";
import type { ScorecardItemRow } from "@/demo/schema";

import { METRICS_EVENTS } from "../events";
import {
  decodeSubject,
  personRefsForUser,
  sameSubject,
} from "../queries/shared";
import { MAX_SCORECARD_ITEMS, type MetricsTables } from "../types";

const invalid = (fields: Record<string, string>) =>
  new DomainError("Confira os campos destacados.", fields);

export const createScorecardSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Use de 3 a 80 caracteres.")
    .max(80, "Use de 3 a 80 caracteres."),
  team_id: z.preprocess(optionalId, z.uuid().optional()),
});

/** Tela 3, estado vazio: “Monte o painel da equipe”. team_id nulo = painel da empresa (dicionário E2). */
export function createScorecard(
  tx: MetricsTables,
  ctx: AuthzContext,
  input: unknown,
  now = new Date(),
): { id: string } {
  requirePermission(ctx, "metrics.scorecard.manage");
  const v = parseInput(createScorecardSchema, input);
  const org = ctx.organizationId;
  const team_id = v.team_id ?? null;
  if (
    team_id &&
    !tx.teams.some((t) => t.id === team_id && t.organization_id === org)
  )
    throw invalid({ team_id: "Equipe não encontrada." });
  if (!authorize(ctx, "metrics.scorecard.manage", { teamId: team_id }))
    throw new DomainError(
      team_id
        ? "Seu papel não monta painéis para esta equipe."
        : "Só quem gerencia painéis da empresa inteira cria o painel da empresa.",
    );
  if (
    tx.scorecards.some(
      (s) =>
        s.organization_id === org &&
        s.archived_at === null &&
        s.name.toLowerCase() === v.name.toLowerCase(),
    )
  )
    throw invalid({ name: "Já existe um painel com este nome." });
  const stamp = now.toISOString();
  const row = {
    id: crypto.randomUUID(),
    organization_id: org,
    name: v.name,
    team_id,
    archived_at: null,
    created_at: stamp,
    updated_at: stamp,
  };
  tx.scorecards.push(row);
  record(
    tx,
    ctx,
    {
      action: "insert",
      table: "scorecards",
      id: row.id,
      before: null,
      after: row,
      event: METRICS_EVENTS.scorecardCreated,
      aggregate: "scorecards",
      payload: { scorecard_id: row.id, team_id },
    },
    now,
  );
  return { id: row.id };
}

function loadScorecard(tx: MetricsTables, ctx: AuthzContext, id: string) {
  const sc = tx.scorecards.find(
    (s) =>
      s.id === id &&
      s.organization_id === ctx.organizationId &&
      s.archived_at === null,
  );
  if (!sc || !authorize(ctx, "metrics.scorecard.read", { teamId: sc.team_id }))
    throw new DomainError("Painel não encontrado.");
  if (!authorize(ctx, "metrics.scorecard.manage", { teamId: sc.team_id }))
    throw new DomainError("Seu papel não monta este painel.");
  return sc;
}

export const addItemSchema = z.object({
  scorecard_id: z.uuid(),
  metric_id: z.uuid("Escolha a métrica."),
  subject: z.string("Escolha o sujeito.").min(1, "Escolha o sujeito."),
  owner_user_id: z.uuid("Escolha o dono da linha."),
});

/**
 * HU-EXE-04. Adiciona uma linha ao painel: métrica, sujeito e dono (quem responde pela linha na reunião).
 * Limite de 25 linhas; único (painel, métrica, sujeito); o dono precisa estar no escopo de quem monta o painel.
 */
export function addScorecardItem(
  tx: MetricsTables,
  ctx: AuthzContext,
  input: unknown,
  now = new Date(),
): { id: string } {
  requirePermission(ctx, "metrics.scorecard.manage");
  const v = parseInput(addItemSchema, input);
  const org = ctx.organizationId;
  const sc = loadScorecard(tx, ctx, v.scorecard_id);

  const items = tx.scorecard_items.filter((i) => i.scorecard_id === sc.id);
  if (items.length >= MAX_SCORECARD_ITEMS)
    throw new DomainError(
      `O painel já tem ${MAX_SCORECARD_ITEMS} linhas, o limite. Retire uma antes de adicionar outra.`,
    );

  const metric = tx.metric_definitions.find(
    (m) => m.id === v.metric_id && m.organization_id === org,
  );
  if (!metric) throw invalid({ metric_id: "Métrica não encontrada." });
  if (metric.archived_at)
    throw invalid({ metric_id: "Esta métrica está arquivada." });

  const s = decodeSubject(v.subject);
  if (!s) throw invalid({ subject: "Escolha o sujeito." });
  const exists =
    (s.person_id === null ||
      tx.org_people.some(
        (p) => p.id === s.person_id && p.organization_id === org,
      )) &&
    (s.team_id === null ||
      tx.teams.some((t) => t.id === s.team_id && t.organization_id === org)) &&
    (s.department_id === null ||
      tx.departments.some(
        (d) => d.id === s.department_id && d.organization_id === org,
      ));
  if (!exists) throw invalid({ subject: "Sujeito não encontrado." });
  if (items.some((i) => i.metric_id === metric.id && sameSubject(i, s)))
    throw invalid({
      subject: "Esta métrica já está no painel para este sujeito.",
    });

  if (!activeMembership(tx, org, v.owner_user_id, now))
    throw invalid({
      owner_user_id: "O dono precisa ser membro ativo da organização.",
    });
  if (
    !personRefsForUser(tx, org, v.owner_user_id).some((r) =>
      authorize(ctx, "metrics.scorecard.manage", r),
    )
  )
    throw invalid({
      owner_user_id:
        "Esta pessoa está fora do seu escopo. Escolha alguém da sua equipe ou departamento.",
    });

  const stamp = now.toISOString();
  const row: ScorecardItemRow = {
    id: crypto.randomUUID(),
    organization_id: org,
    scorecard_id: sc.id,
    metric_id: metric.id,
    ...s,
    owner_user_id: v.owner_user_id,
    position: Math.max(0, ...items.map((i) => i.position)) + 1,
    created_at: stamp,
    updated_at: stamp,
  };
  tx.scorecard_items.push(row);
  record(
    tx,
    ctx,
    {
      action: "insert",
      table: "scorecard_items",
      id: row.id,
      before: null,
      after: row,
      event: METRICS_EVENTS.scorecardChanged,
      aggregate: "scorecards",
      payload: { scorecard_id: sc.id, item_id: row.id, change: "added" },
    },
    now,
  );
  return { id: row.id };
}

/** HU-EXE-04. Retira uma linha do painel. Valores e metas continuam na métrica (são do sujeito, não da linha). */
export function removeScorecardItem(
  tx: MetricsTables,
  ctx: AuthzContext,
  input: unknown,
  now = new Date(),
): { id: string } {
  requirePermission(ctx, "metrics.scorecard.manage");
  const v = parseInput(z.object({ item_id: z.uuid() }), input);
  const item = tx.scorecard_items.find(
    (i) => i.id === v.item_id && i.organization_id === ctx.organizationId,
  );
  if (!item) throw new DomainError("Linha não encontrada.");
  const sc = loadScorecard(tx, ctx, item.scorecard_id);
  tx.scorecard_items.splice(tx.scorecard_items.indexOf(item), 1);
  record(
    tx,
    ctx,
    {
      action: "delete",
      table: "scorecard_items",
      id: item.id,
      before: { ...item },
      after: null,
      event: METRICS_EVENTS.scorecardChanged,
      aggregate: "scorecards",
      payload: { scorecard_id: sc.id, item_id: item.id, change: "removed" },
    },
    now,
  );
  return { id: item.id };
}

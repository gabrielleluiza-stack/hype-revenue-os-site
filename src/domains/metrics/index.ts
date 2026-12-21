import "server-only";

import type { AuthzContext } from "@/core/authorization";
import { run } from "@/core/commands";

import { createMetric, updateMetric } from "./commands/definitions";
import {
  addScorecardItem,
  createScorecard,
  removeScorecardItem,
} from "./commands/scorecards";
import { setTarget } from "./commands/targets";
import { enterValue } from "./commands/values";
import { getMetricsStore } from "./infra";
import {
  metricCatalog,
  metricDetail,
  metricFormOptions,
} from "./queries/catalog";
import {
  cellDetail,
  scorecardEditor,
  scorecardGrid,
} from "./queries/scorecard";
import { goalProgress, metricChoices } from "./queries/progress";
import { ownerOptions, teamOptions } from "./queries/shared";
import type { MetricsTables } from "./types";

export * from "./types";
export { METRICS_EVENTS } from "./events";
export { formatMetricValue } from "./format";
export type { GoalProgress } from "./queries/progress";

/** Leituras do motor de métricas (ADR-008): catálogo, painel semanal e célula. */
export const metricsQueries = {
  catalog: (ctx: AuthzContext) => metricCatalog(getMetricsStore().read(), ctx),
  metric: (ctx: AuthzContext, id: string) =>
    metricDetail(getMetricsStore().read(), ctx, id),
  metricFormOptions: (ctx: AuthzContext, editingId?: string) =>
    metricFormOptions(getMetricsStore().read(), ctx, editingId),
  grid: (ctx: AuthzContext, opts?: { scorecardId?: string }) =>
    scorecardGrid(getMetricsStore().read(), ctx, opts),
  cell: (ctx: AuthzContext, itemId: string, periodId: string) =>
    cellDetail(getMetricsStore().read(), ctx, itemId, periodId),
  scorecardEditor: (ctx: AuthzContext, id: string) =>
    scorecardEditor(getMetricsStore().read(), ctx, id),
  teams: (ctx: AuthzContext) =>
    teamOptions(getMetricsStore().read(), ctx.organizationId),
  owners: (ctx: AuthzContext) =>
    ownerOptions(getMetricsStore().read(), ctx.organizationId, new Date()),
  goalProgress: (
    ctx: AuthzContext,
    input: Parameters<typeof goalProgress>[2],
  ) => goalProgress(getMetricsStore().read(), ctx, input),
  metricChoices: (ctx: AuthzContext) =>
    metricChoices(getMetricsStore().read(), ctx),
};

const bind =
  <R extends object>(
    command: (tx: MetricsTables, ctx: AuthzContext, input: unknown) => R,
  ) =>
  (ctx: AuthzContext, input: unknown) =>
    run(() => getMetricsStore().transaction((tx) => command(tx, ctx, input)));

/** Comandos do motor de métricas: validam, autorizam e gravam com auditoria e evento na mesma escrita. */
export const metricsCommands = {
  createMetric: bind(createMetric),
  updateMetric: bind(updateMetric),
  setTarget: bind(setTarget),
  enterValue: bind(enterValue),
  createScorecard: bind(createScorecard),
  addScorecardItem: bind(addScorecardItem),
  removeScorecardItem: bind(removeScorecardItem),
};

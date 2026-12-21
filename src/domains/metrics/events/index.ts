/**
 * Eventos do motor de métricas. `metrics.value.recorded` e `metrics.value.missing` vêm da spec E2 (seção 6).
 * Os de definição, meta e painel seguem o mesmo formato e alimentam só a auditoria por ora [Hipótese].
 */
export const METRICS_EVENTS = {
  definitionCreated: "metrics.definition.created",
  definitionUpdated: "metrics.definition.updated",
  targetSet: "metrics.target.set",
  valueRecorded: "metrics.value.recorded",
  valueMissing: "metrics.value.missing",
  scorecardCreated: "metrics.scorecard.created",
  scorecardChanged: "metrics.scorecard.changed",
} as const;

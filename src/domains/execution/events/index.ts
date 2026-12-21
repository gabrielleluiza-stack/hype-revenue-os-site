/** Eventos da E2 (spec, seção 6). Formato dominio.entidade.verbo_passado. */
export const EXECUTION_EVENTS = {
  cycleActivated: "execution.cycle.activated",
  cycleClosed: "execution.cycle.closed",
  priorityCreated: "execution.priority.created",
  priorityStatusChanged: "execution.priority.status_changed",
  priorityClosed: "execution.priority.closed",
  issueCreated: "execution.issue.created",
  issueResolved: "execution.issue.resolved",
  issueDropped: "execution.issue.dropped",
  /** [Hipótese] rank, horizonte, equipe e reabertura; a spec lista só criação e fechamento. */
  issueUpdated: "execution.issue.updated",
  meetingStarted: "execution.meeting.started",
  meetingCompleted: "execution.meeting.completed",
  /** [Hipótese] série salva, reunião agendada ou cancelada, bloco, presença, avisos, notas e issue adiada. */
  meetingUpdated: "execution.meeting.updated",
  goalStatusChanged: "execution.goal.status_changed",
  /** [Hipótese] criação e edição de objetivos e vínculo de prioridades. */
  goalUpdated: "execution.goal.updated",
  planPublished: "execution.plan.published",
  /** [Hipótese] rascunho do plano salvo. */
  planDraftSaved: "execution.plan.draft_saved",
  taskAssigned: "execution.task.assigned",
  taskCompleted: "execution.task.completed",
  /** [Hipótese] demais transições, cancelamento, reabertura e dependências. */
  taskUpdated: "execution.task.updated",
} as const;

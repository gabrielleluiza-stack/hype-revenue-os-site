import { describe, expect, it } from "vitest";

import { addDays } from "@/core/calendar";
import { run } from "@/core/commands";
import type { DemoDatabase } from "@/demo/schema";
import { createIssue, dropIssue, moveIssue, reopenIssue, resolveIssue, setIssueRank } from "@/domains/execution/commands/issues";
import { addDependency, cancelTask, changeTaskStatus, createTask, reopenTask } from "@/domains/execution/commands/tasks";
import { issueDetail, issuesBoard, myTasks, oldWeeklyIssues, taskDetail, tasksDueSoon } from "@/domains/execution/queries/work";

import { NOW, ORG, USER, ctxFor, freshDb } from "./support/demo";

const issue = (db: DemoDatabase, title: string) => db.issues.find((i) => i.title === title)!;
const task = (db: DemoDatabase, title: string) => db.tasks.find((t) => t.title === title)!;
const team = (db: DemoDatabase, name: string, org: keyof typeof ORG = "nuvem") => db.teams.find((t) => t.name === name && t.organization_id === ORG[org])!;
const user = (db: DemoDatabase, fullName: string) => db.org_people.find((p) => p.full_name === fullName)!.user_id!;
const TODAY = "2026-12-20";
const exec = <T extends object>(fn: () => T) => run(fn);

describe("issues (HU-EXE-08, RN-EXE-030 a 034)", () => {
  it("HU-EXE-08: registra issue na lista da própria equipe; fora dela, negado", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "bianca");
    const ok = exec(() => createIssue(db, ctx, { team_id: team(db, "Pré-vendas").id, title: "CRM lento para abrir a lista de leads" }, NOW));
    expect(ok.ok).toBe(true);
    expect(db.outbox_events.at(-1)!.event_type).toBe("execution.issue.created");
    const out = exec(() => createIssue(db, ctx, { team_id: team(db, "Squad Plataforma").id, title: "Outra equipe" }, NOW));
    expect(out.ok).toBe(false);
  });

  it("RN-EXE-031: com 3 issues no top 3, a 4ª só ganha posição depois de liberar uma", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "bianca");
    const fourth = issue(db, "Roteiro de ligação desatualizado depois da nova página de preços");
    const r = exec(() => setIssueRank(db, ctx, { issue_id: fourth.id, rank: "1" }, NOW));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Libere essa posição/);
    expect(exec(() => setIssueRank(db, ctx, { issue_id: issue(db, "Agenda dos executivos de contas lotada nas quintas").id, rank: "" }, NOW)).ok).toBe(true);
    expect(exec(() => setIssueRank(db, ctx, { issue_id: fourth.id, rank: "3" }, NOW)).ok).toBe(true);
    const ranks = db.issues.filter((i) => i.team_id === fourth.team_id && i.status === "open" && i.rank !== null).map((i) => i.rank).sort();
    expect(ranks).toEqual([1, 2, 3]);
  });

  it("HU-EXE-08: issue de equipe da qual não faço parte não é encontrada (404)", () => {
    const db = freshDb();
    expect(issueDetail(db, ctxFor(db, "bianca"), issue(db, "Tempo de build passou de 20 minutos").id, NOW)).toBeNull();
    expect(issueDetail(db, ctxFor(db, "roberta", "litoral"), issue(db, "Tempo de build passou de 20 minutos").id, NOW)).toBeNull();
    expect(issueDetail(db, ctxFor(db, "marina"), issue(db, "Tempo de build passou de 20 minutos").id, NOW)).not.toBeNull();
  });

  it("RN-EXE-030: mover para outra equipe exige poder resolver nas duas", () => {
    const db = freshDb();
    const i = issue(db, "Roteiro de ligação desatualizado depois da nova página de preços");
    const rafael = ctxFor(db, "rafael");
    const toCs = exec(() => moveIssue(db, rafael, { issue_id: i.id, team_id: team(db, "Contas e expansão").id, horizon: "weekly" }, NOW));
    expect(toCs.ok).toBe(false);
    expect(exec(() => moveIssue(db, rafael, { issue_id: i.id, team_id: team(db, "Fechamento").id, horizon: "weekly" }, NOW)).ok).toBe(true);
    expect(i.team_id).toBe(team(db, "Fechamento").id);
    expect(exec(() => moveIssue(db, ctxFor(db, "bianca"), { issue_id: issue(db, "Leads de evento chegam sem cargo e sem tamanho da empresa").id, team_id: team(db, "Fechamento").id, horizon: "weekly" }, NOW)).ok).toBe(false);
  });

  it("RN-EXE-032: resolver exige resolução, limpa o rank e cria as ações como tarefas da issue", () => {
    const db = freshDb();
    const i = issue(db, "Taxa de resposta dos e-mails frios caiu para 2%");
    const ctx = ctxFor(db, "rafael");
    const short = exec(() => resolveIssue(db, ctx, { issue_id: i.id, resolution: "ok" }, NOW));
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.fieldErrors?.resolution).toBeDefined();
    const bad = exec(() => resolveIssue(db, ctx, { issue_id: i.id, resolution: "Trocar o assunto e o primeiro parágrafo.", task_1_title: "Reescrever", task_1_assignee_user_id: USER.bianca, task_1_due_on: addDays(TODAY, -1) }, NOW));
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.fieldErrors?.task_1_due_on).toBeDefined();
    expect(i.status).toBe("open");
    const r = exec(() =>
      resolveIssue(db, ctx, {
        issue_id: i.id,
        resolution: "Trocar o assunto e o primeiro parágrafo; testar duas versões por duas semanas.",
        task_1_title: "Escrever duas versões do e-mail",
        task_1_assignee_user_id: USER.bianca,
        task_1_due_on: addDays(TODAY, 3),
        task_2_title: "Medir a taxa de resposta das duas versões",
        task_2_assignee_user_id: user(db, "Larissa Prado"),
        task_2_due_on: addDays(TODAY, 14),
      }, NOW),
    );
    expect(r).toMatchObject({ ok: true, tasks: 2 });
    expect(i).toMatchObject({ status: "resolved", rank: null, resolved_by: USER.rafael });
    // Só as criadas agora: a issue já tinha uma tarefa da reunião passada (seed).
    const created = db.tasks.filter((t) => t.issue_id === i.id && t.created_at === NOW.toISOString());
    expect(created).toHaveLength(2);
    expect(created.every((t) => t.origin_type === "issue" && t.origin_ref === i.id && t.team_id === i.team_id)).toBe(true);
  });

  it("RN-EXE-033: issues semanais abertas há mais de 30 dias aparecem para o planejamento e podem ir para a lista trimestral", () => {
    const db = freshDb();
    const old = oldWeeklyIssues(db, ctxFor(db, "marina"), NOW);
    expect(old.map((i) => i.title)).toEqual(["Ferramenta de discagem cai em chamadas longas", "Renovações vencendo sem aviso de 60 dias"]);
    const i = issue(db, "Ferramenta de discagem cai em chamadas longas");
    expect(exec(() => moveIssue(db, ctxFor(db, "marina"), { issue_id: i.id, team_id: i.team_id, horizon: "quarterly" }, NOW)).ok).toBe(true);
    expect(oldWeeklyIssues(db, ctxFor(db, "marina"), NOW)).toHaveLength(1);
  });

  it("RN-EXE-034: issue encerrada é só leitura; reabrir exige motivo", () => {
    const db = freshDb();
    const i = issue(db, "Leads duplicados no CRM");
    const ctx = ctxFor(db, "bianca");
    expect(exec(() => setIssueRank(db, ctx, { issue_id: i.id, rank: "1" }, NOW)).ok).toBe(false);
    const noReason = exec(() => reopenIssue(db, ctx, { issue_id: i.id }, NOW));
    expect(noReason.ok).toBe(false);
    expect(exec(() => reopenIssue(db, ctx, { issue_id: i.id, reason: "Os duplicados voltaram depois da importação." }, NOW)).ok).toBe(true);
    expect(i).toMatchObject({ status: "open", resolution: null, resolved_at: null });
    expect(db.outbox_events.at(-1)!.payload).toMatchObject({ reopened: true });
  });

  it("descartar exige motivo e limpa o rank", () => {
    const db = freshDb();
    const i = issue(db, "Agenda dos executivos de contas lotada nas quintas");
    expect(exec(() => dropIssue(db, ctxFor(db, "bianca"), { issue_id: i.id }, NOW)).ok).toBe(false);
    expect(exec(() => dropIssue(db, ctxFor(db, "bianca"), { issue_id: i.id, reason: "Resolvido com a nova escala." }, NOW)).ok).toBe(true);
    expect(i).toMatchObject({ status: "dropped", rank: null });
  });

  it("tela 6: a lista mostra o top 3 primeiro e a equipe da pessoa por padrão", () => {
    const db = freshDb();
    const board = issuesBoard(db, ctxFor(db, "bianca"), {}, NOW);
    expect(board.team!.name).toBe("Pré-vendas");
    expect(board.teams.map((t) => t.name)).toEqual(["Pré-vendas"]);
    expect(board.weekly.slice(0, 3).map((i) => i.rank)).toEqual([1, 2, 3]);
    expect(board.quarterly).toHaveLength(1);
    expect(board.closed.map((i) => i.title)).toContain("Leads duplicados no CRM");
  });
});

describe("tarefas (HU-EXE-12, RN-EXE-050 a 053)", () => {
  it("RN-EXE-050: membro com escopo team só atribui a colegas de equipe (e a si)", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "bianca");
    const base = { title: "Revisar a lista de contas-alvo", due_on: addDays(TODAY, 2) };
    expect(exec(() => createTask(db, ctx, { ...base, assignee_user_id: user(db, "Helena Vasconcelos") }, NOW)).ok).toBe(false);
    expect(exec(() => createTask(db, ctx, { ...base, assignee_user_id: user(db, "Larissa Prado") }, NOW)).ok).toBe(true);
    expect(exec(() => createTask(db, ctx, { ...base, assignee_user_id: USER.bianca }, NOW)).ok).toBe(true);
    expect(exec(() => createTask(db, ctxFor(db, "marina"), { ...base, assignee_user_id: user(db, "Helena Vasconcelos") }, NOW)).ok).toBe(true);
  });

  it("RN-EXE-051: tarefa com dependência aberta não conclui; a mensagem nomeia a bloqueante", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "bianca");
    const dependent = task(db, "Enriquecer os 40 leads do evento com cargo e porte");
    const r = exec(() => changeTaskStatus(db, ctx, { task_id: dependent.id, status: "done" }, NOW));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("Pedir ao time de eventos a planilha completa dos leads");
    expect(exec(() => changeTaskStatus(db, ctx, { task_id: task(db, "Pedir ao time de eventos a planilha completa dos leads").id, status: "done" }, NOW)).ok).toBe(true);
    expect(exec(() => changeTaskStatus(db, ctx, { task_id: dependent.id, status: "done" }, NOW)).ok).toBe(true);
    expect(dependent).toMatchObject({ status: "done", completed_by: USER.bianca });
    expect(dependent.completed_at).not.toBeNull();
    expect(db.outbox_events.at(-1)!.event_type).toBe("execution.task.completed");
  });

  it("RN-EXE-052: prazo no passado é rejeitado; tarefa vencida ganha o indicador sem mudar o status", () => {
    const db = freshDb();
    const r = exec(() => createTask(db, ctxFor(db, "bianca"), { title: "Tarefa atrasada", assignee_user_id: USER.bianca, due_on: addDays(TODAY, -1) }, NOW));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.fieldErrors?.due_on).toMatch(/RN-EXE-052/);
    const mine = myTasks(db, ctxFor(db, "bianca"), {}, NOW);
    const overdue = mine.buckets.overdue.find((t) => t.title === "Pedir ao time de eventos a planilha completa dos leads")!;
    expect(overdue).toMatchObject({ overdue: true, status: "open" });
    expect(mine.buckets.today.map((t) => t.title)).toEqual(["Ligar para os 15 leads aceitos ontem"]);
  });

  it("RN-EXE-053: atribuir a outra pessoa gera notificação task.assigned; a si mesmo, não", () => {
    const db = freshDb();
    const before = db.notifications.length;
    exec(() => createTask(db, ctxFor(db, "bianca"), { title: "Para mim", assignee_user_id: USER.bianca, due_on: addDays(TODAY, 1) }, NOW));
    expect(db.notifications.length).toBe(before);
    exec(() => createTask(db, ctxFor(db, "bianca"), { title: "Para a Larissa", assignee_user_id: user(db, "Larissa Prado"), due_on: addDays(TODAY, 1) }, NOW));
    expect(db.notifications.at(-1)).toMatchObject({ type: "task.assigned", recipient_user_id: user(db, "Larissa Prado"), body: "Para a Larissa" });
    expect(db.outbox_events.at(-1)!.event_type).toBe("execution.task.assigned");
  });

  it("RN-EXE-053: task.due_soon lista as tarefas abertas que vencem amanhã", () => {
    const db = freshDb();
    const soon = tasksDueSoon(db, ORG.nuvem, NOW).map((s) => db.tasks.find((t) => t.id === s.taskId)!.title).sort();
    expect(soon).toEqual(["Medir o tempo de cada etapa do build", "Propor alçada de desconto para o gestor de contas"]);
  });

  it("HU-EXE-12: reabrir uma tarefa concluída limpa completed_at e a auditoria registra a reabertura", () => {
    const db = freshDb();
    const t = task(db, "Registrar motivos de perda da semana");
    const r = exec(() => reopenTask(db, ctxFor(db, "bianca"), { task_id: t.id }, NOW));
    expect(r.ok).toBe(true);
    expect(t).toMatchObject({ status: "open", completed_at: null, completed_by: null });
    const audit = db.audit_log.at(-1)!;
    expect(audit).toMatchObject({ table_name: "tasks", record_id: t.id });
    expect(audit.old_values).toMatchObject({ status: "done" });
  });

  it("máquina de estados: bloqueada não vai direto para concluída; cancelar exige motivo", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "bianca");
    const blocked = task(db, "Testar a nova ferramenta de discagem");
    const r = exec(() => changeTaskStatus(db, ctx, { task_id: blocked.id, status: "done" }, NOW));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/invalid_transition/);
    expect(exec(() => cancelTask(db, ctx, { task_id: blocked.id }, NOW)).ok).toBe(false);
    expect(exec(() => cancelTask(db, ctx, { task_id: blocked.id, canceled_reason: "A ferramenta foi descartada." }, NOW)).ok).toBe(true);
    expect(blocked).toMatchObject({ status: "canceled", canceled_reason: "A ferramenta foi descartada." });
  });

  it("dependências: sem ciclos e só entre tarefas visíveis", () => {
    const db = freshDb();
    const ctx = ctxFor(db, "bianca");
    const a = task(db, "Pedir ao time de eventos a planilha completa dos leads");
    const b = task(db, "Enriquecer os 40 leads do evento com cargo e porte");
    const cycle = exec(() => addDependency(db, ctx, { task_id: a.id, depends_on_task_id: b.id }, NOW));
    expect(cycle.ok).toBe(false);
    if (!cycle.ok) expect(cycle.fieldErrors?.depends_on_task_id).toMatch(/ciclo/);
    const hidden = exec(() => addDependency(db, ctx, { task_id: a.id, depends_on_task_id: task(db, "Medir o tempo de cada etapa do build").id }, NOW));
    expect(hidden.ok).toBe(false);
  });

  it("tarefa fora do escopo de leitura responde como inexistente (404)", () => {
    const db = freshDb();
    expect(taskDetail(db, ctxFor(db, "bianca"), task(db, "Medir o tempo de cada etapa do build").id, NOW)).toBeNull();
    expect(taskDetail(db, ctxFor(db, "bianca"), task(db, "Atualizar o roteiro de ligação com os novos preços").id, NOW)).not.toBeNull();
    expect(taskDetail(db, ctxFor(db, "marina", "litoral"), task(db, "Atualizar o roteiro de ligação com os novos preços").id, NOW)).toBeNull();
  });
});

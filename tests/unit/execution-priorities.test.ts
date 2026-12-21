import { describe, expect, it } from "vitest";

import { run } from "@/core/commands";
import { activateCycle, closeCycle } from "@/domains/execution/commands/cycles";
import { addMilestone, closePriority, createPriority, reopenPriority, toggleMilestone, updatePriorityStatus } from "@/domains/execution/commands/priorities";
import { cycleOverview, priorityDetail } from "@/domains/execution/queries/priorities";
import { buildSeed } from "@/demo/seed";

import { NOW, ORG, USER, ctxFor } from "./support/demo";

const fail = (fn: () => unknown) => run(() => (fn(), {}));
const fresh = () => buildSeed(NOW);
const active = (db: ReturnType<typeof fresh>, org = ORG.nuvem) => db.execution_cycles.find((c) => c.organization_id === org && c.status === "active")!;
const prio = (db: ReturnType<typeof fresh>, title: string) => db.priorities.find((p) => p.title === title)!;
const team = (db: ReturnType<typeof fresh>, name: string) => db.teams.find((t) => t.name === name)!.id;
const dept = (db: ReturnType<typeof fresh>, name: string) => db.departments.find((d) => d.name === name && d.organization_id === ORG.nuvem)!.id;

const base = (db: ReturnType<typeof fresh>) => ({
  cycle_id: active(db).id,
  title: "Nova prioridade de teste",
  success_criteria: "Algo mensurável acontece até o fim do ciclo.",
  owner_user_id: USER.rafael,
  level: "department",
  department_id: dept(db, "Comercial"),
});

describe("dados de execução semeados", () => {
  it("têm um ciclo ativo por organização, o anterior encerrado e o próximo planejado (RN-EXE-002)", () => {
    const db = fresh();
    const nuvem = db.execution_cycles.filter((c) => c.organization_id === ORG.nuvem);
    expect(nuvem.map((c) => [c.name, c.status])).toEqual([["T3 2026", "closed"], ["T4 2026", "active"], ["T1 2027", "planned"]]);
    expect(db.execution_cycles.filter((c) => c.status === "active")).toHaveLength(2);
  });

  it("RN-EXE-026: a não concluída copiada guarda copied_from_id e a original continua not_done", () => {
    const db = fresh();
    const copy = db.priorities.find((p) => p.copied_from_id)!;
    expect(db.priorities.find((p) => p.id === copy.copied_from_id)?.status).toBe("not_done");
  });

  it("RN-EXE-022: prioridade sem atualização há 8 dias ou mais aparece destacada", () => {
    const db = fresh();
    const { priorities } = cycleOverview(db, ctxFor(db, "marina"), {}, NOW);
    const stale = priorities.filter((p) => p.stale).map((p) => p.title);
    expect(stale).toContain("Gerar 300 leads qualificados no trimestre");
    expect(stale).toContain("Agendar 60 reuniões qualificadas");
    expect(stale).not.toContain("Reduzir o ciclo de vendas para 45 dias");
  });
});

describe("HU-EXE-06 criar prioridades", () => {
  it("gestor cria prioridade do próprio departamento, com auditoria e evento", () => {
    const db = fresh();
    const { id } = createPriority(db, ctxFor(db, "rafael"), base(db), NOW);
    expect(prio(db, "Nova prioridade de teste")).toMatchObject({ id, status: "on_track", due_on: active(db).ends_on, created_by: USER.rafael });
    expect(db.outbox_events.at(-1)?.event_type).toBe("execution.priority.created");
  });

  it("nível team sem team_id é recusado", () => {
    const db = fresh();
    expect(fail(() => createPriority(db, ctxFor(db, "marina"), { ...base(db), level: "team", department_id: undefined }))).toMatchObject({ fieldErrors: { team_id: expect.any(String) } });
  });

  it("due_on depois do fim do ciclo é recusado", () => {
    const db = fresh();
    expect(fail(() => createPriority(db, ctxFor(db, "marina"), { ...base(db), due_on: "2027-02-01" }))).toMatchObject({ fieldErrors: { due_on: expect.any(String) } });
  });

  it("RN-EXE-020: o responsável precisa ser membro ativo", () => {
    const db = fresh();
    db.organization_members.find((m) => m.user_id === USER.rafael && m.organization_id === ORG.nuvem)!.status = "suspended";
    expect(fail(() => createPriority(db, ctxFor(db, "marina"), base(db)))).toMatchObject({ fieldErrors: { owner_user_id: expect.any(String) } });
    expect(fail(() => createPriority(db, ctxFor(db, "marina"), { ...base(db), owner_user_id: USER.roberta }))).toMatchObject({ fieldErrors: { owner_user_id: expect.any(String) } });
  });

  it("RN-EXE-021: a 8ª prioridade da pessoa gera alerta, mas é salva", () => {
    const db = fresh();
    const ctx = ctxFor(db, "marina");
    // Rafael já tem 1 prioridade no ciclo; com mais 6, chega a 7 sem alerta.
    let last: { warning?: string } = {};
    for (let i = 0; i < 6; i++) last = createPriority(db, ctx, { ...base(db), title: `Prioridade ${i + 1} do Rafael` }, NOW);
    expect(last.warning).toBeUndefined();
    const eighth = createPriority(db, ctx, { ...base(db), title: "Prioridade 8 do Rafael" }, NOW);
    expect(eighth.warning).toMatch(/7 ou mais/);
    expect(prio(db, "Prioridade 8 do Rafael")).toBeDefined();
  });

  it("gestor não cria fora do departamento nem no nível empresa; colaboradora não cria", () => {
    const db = fresh();
    const rafael = ctxFor(db, "rafael");
    expect(fail(() => createPriority(db, rafael, { ...base(db), department_id: dept(db, "Marketing") }))).toMatchObject({ ok: false });
    expect(fail(() => createPriority(db, rafael, { ...base(db), level: "company" }))).toMatchObject({ ok: false });
    expect(fail(() => createPriority(db, ctxFor(db, "bianca"), { ...base(db), level: "individual", team_id: team(db, "Pré-vendas") }))).toMatchObject({ ok: false });
  });
});

describe("HU-EXE-07 atualizar minha prioridade", () => {
  it("RN-EXE-023: off_track sem nota é recusado; com nota grava priority_updates", () => {
    const db = fresh();
    const p = prio(db, "Agendar 60 reuniões qualificadas");
    const bianca = ctxFor(db, "bianca");
    expect(fail(() => updatePriorityStatus(db, bianca, { priority_id: p.id, status: "off_track" }))).toMatchObject({ fieldErrors: { note: expect.any(String) } });
    const before = db.priority_updates.length;
    const result = updatePriorityStatus(db, bianca, { priority_id: p.id, status: "off_track", note: "Agenda dos clientes travou em dezembro." }, NOW);
    expect(db.priority_updates).toHaveLength(before + 1);
    expect(db.priority_updates.at(-1)).toMatchObject({ status: "off_track", author_user_id: USER.bianca });
    // RN-EXE-024: oferece criar issue, mas não cria.
    expect(result.offerIssue).toBe(true);
    expect(prio(db, "Agendar 60 reuniões qualificadas").last_update_at).toBe(NOW.toISOString());
  });

  it("membro não atualiza a prioridade de outra pessoa", () => {
    const db = fresh();
    const result = fail(() => updatePriorityStatus(db, ctxFor(db, "bianca"), { priority_id: prio(db, "Padronizar a qualificação de leads").id, status: "on_track" }));
    expect(result).toMatchObject({ ok: false, error: expect.stringMatching(/não permite/) });
  });

  it("gestor atualiza prioridades da equipe do seu departamento", () => {
    const db = fresh();
    expect(() => updatePriorityStatus(db, ctxFor(db, "rafael"), { priority_id: prio(db, "Agendar 60 reuniões qualificadas").id, status: "on_track", note: "Revisado na reunião." })).not.toThrow();
  });

  it("marcos: incluir dentro do ciclo e marcar como feito", () => {
    const db = fresh();
    const p = prio(db, "Agendar 60 reuniões qualificadas");
    const bianca = ctxFor(db, "bianca");
    expect(fail(() => addMilestone(db, bianca, { priority_id: p.id, title: "Fora do ciclo", due_on: "2027-03-01" }))).toMatchObject({ fieldErrors: { due_on: expect.any(String) } });
    const { id } = addMilestone(db, bianca, { priority_id: p.id, title: "30 reuniões feitas", due_on: active(db).ends_on }, NOW);
    toggleMilestone(db, bianca, { milestone_id: id }, NOW);
    expect(db.priority_milestones.find((m) => m.id === id)?.done_by).toBe(USER.bianca);
  });
});

describe("RN-EXE-025 fechar e reabrir", () => {
  it("fechar exige close_note e permissão de fechar", () => {
    const db = fresh();
    const p = prio(db, "Reduzir o ciclo de vendas para 45 dias");
    expect(fail(() => closePriority(db, ctxFor(db, "rafael"), { priority_id: p.id, status: "done" }))).toMatchObject({ fieldErrors: { close_note: expect.any(String) } });
    expect(fail(() => closePriority(db, ctxFor(db, "bianca"), { priority_id: prio(db, "Agendar 60 reuniões qualificadas").id, status: "done", close_note: "Feito." }))).toMatchObject({ ok: false });
    closePriority(db, ctxFor(db, "rafael"), { priority_id: p.id, status: "done", close_note: "Mediana de 42 dias." }, NOW);
    expect(prio(db, "Reduzir o ciclo de vendas para 45 dias")).toMatchObject({ status: "done", closed_by: USER.rafael });
  });

  it("reabrir exige motivo e ciclo não encerrado", () => {
    const db = fresh();
    const done = prio(db, "Montar a biblioteca de casos de sucesso");
    expect(fail(() => reopenPriority(db, ctxFor(db, "marina"), { priority_id: done.id }))).toMatchObject({ fieldErrors: { reason: expect.any(String) } });
    reopenPriority(db, ctxFor(db, "marina"), { priority_id: done.id, reason: "Faltou o caso do cliente piloto." }, NOW);
    expect(prio(db, "Montar a biblioteca de casos de sucesso")).toMatchObject({ status: "on_track", closed_at: null });
    const oldOne = prio(db, "Migrar a cobrança para o novo gateway");
    expect(fail(() => reopenPriority(db, ctxFor(db, "marina"), { priority_id: oldOne.id, reason: "Tentativa." }))).toMatchObject({ error: expect.stringMatching(/encerrado/) });
  });

  it("transição fora da máquina de estados é recusada (invalid_transition)", () => {
    const db = fresh();
    const done = prio(db, "Montar a biblioteca de casos de sucesso");
    expect(fail(() => updatePriorityStatus(db, ctxFor(db, "marina"), { priority_id: done.id, status: "on_track" }))).toMatchObject({ error: expect.stringMatching(/invalid_transition/) });
  });
});

describe("HU-EXE-02 abrir e encerrar o trimestre", () => {
  it("RN-EXE-003: com prioridades abertas, o encerramento é bloqueado e lista as pendentes", () => {
    const db = fresh();
    const result = fail(() => closeCycle(db, ctxFor(db, "marina"), { cycle_id: active(db).id, copy_not_done: true }));
    expect(result).toMatchObject({ ok: false, error: expect.stringMatching(/Reduzir o ciclo de vendas/) });
  });

  it("RN-EXE-026: com todas fechadas, encerra e copia as not_done para o próximo ciclo", () => {
    const db = fresh();
    const ctx = ctxFor(db, "marina");
    const cycle = active(db);
    const open = db.priorities.filter((p) => p.cycle_id === cycle.id && ["on_track", "off_track"].includes(p.status));
    open.forEach((p, i) => closePriority(db, ctx, { priority_id: p.id, status: i === 0 ? "not_done" : "done", close_note: "Encerrada no planejamento." }, NOW));
    const { copied } = closeCycle(db, ctx, { cycle_id: cycle.id, copy_not_done: "on" }, NOW);
    expect(copied).toBe(1);
    const next = db.execution_cycles.find((c) => c.organization_id === ORG.nuvem && c.status === "planned")!;
    const copy = db.priorities.find((p) => p.cycle_id === next.id)!;
    expect(copy).toMatchObject({ copied_from_id: open[0].id, status: "on_track", due_on: next.ends_on });
    expect(db.priorities.find((p) => p.id === open[0].id)?.status).toBe("not_done");
  });

  it("RN-EXE-001: não ativa um segundo ciclo enquanto há um ativo; ativa depois de encerrar", () => {
    const db = fresh();
    const ctx = ctxFor(db, "marina");
    const planned = db.execution_cycles.find((c) => c.organization_id === ORG.nuvem && c.status === "planned")!;
    expect(fail(() => activateCycle(db, ctx, { cycle_id: planned.id }))).toMatchObject({ error: expect.stringMatching(/ciclo ativo/) });
    db.priorities.filter((p) => p.cycle_id === active(db).id && ["on_track", "off_track"].includes(p.status)).forEach((p) => closePriority(db, ctx, { priority_id: p.id, status: "done", close_note: "Ok, feito." }, NOW));
    closeCycle(db, ctx, { cycle_id: active(db).id, copy_not_done: false }, NOW);
    activateCycle(db, ctx, { cycle_id: planned.id }, NOW);
    expect(active(db).id).toBe(planned.id);
  });

  it("só quem tem execution.cycle.manage encerra o ciclo", () => {
    const db = fresh();
    expect(fail(() => closeCycle(db, ctxFor(db, "rafael"), { cycle_id: active(db).id, copy_not_done: false }))).toMatchObject({ ok: false });
  });
});

describe("leitura e isolamento", () => {
  it("prioridade de outra organização não existe para quem está nesta", () => {
    const db = fresh();
    const litoral = db.priorities.find((p) => p.organization_id === ORG.litoral)!;
    expect(priorityDetail(db, ctxFor(db, "marina", "nuvem"), litoral.id, NOW)).toBeNull();
    expect(priorityDetail(db, ctxFor(db, "marina", "litoral"), litoral.id, NOW)?.title).toBe(litoral.title);
    expect(fail(() => updatePriorityStatus(db, ctxFor(db, "marina", "nuvem"), { priority_id: litoral.id, status: "on_track" }))).toEqual({ ok: false, error: "Prioridade não encontrada." });
  });

  it("filtros por equipe e responsável", () => {
    const db = fresh();
    const ctx = ctxFor(db, "marina");
    expect(cycleOverview(db, ctx, { teamId: team(db, "Pré-vendas") }, NOW).priorities.map((p) => p.title).sort()).toEqual(["Agendar 60 reuniões qualificadas", "Padronizar a qualificação de leads"]);
    expect(cycleOverview(db, ctx, { ownerUserId: USER.marina }, NOW).priorities).toHaveLength(2);
  });
});

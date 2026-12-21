import { expect, test } from "@playwright/test";

import { enterAs } from "./helpers";

/**
 * Testes que escrevem nos dados de demonstração. Rodam num projeto próprio ("escritas"),
 * em sequência e depois dos testes de leitura, para não interferir neles (playwright.config.ts).
 */
const BASE = "/app/nuvem-agil/configuracoes";
const EXEC = "/app/nuvem-agil/execucao";

test.describe("Configurações: administração altera dados", () => {

  test("cadastra e edita uma pessoa, e a mudança aparece no registro", async ({ page }) => {
    await enterAs(page, "Marina");
    await page.goto(`${BASE}/pessoas`);
    await page.getByRole("link", { name: "Nova pessoa" }).click();

    await page.getByRole("button", { name: "Cadastrar pessoa" }).click();
    await expect(page.getByText("Use de 2 a 120 caracteres.")).toBeVisible();

    await page.getByLabel("Nome completo").fill("Teresa Quintana");
    await page.getByLabel("E-mail de trabalho").fill("teresa.quintana@nuvemagil.example");
    await page.getByLabel("Departamento").selectOption({ label: "Comercial" });
    await page.getByLabel("Gestor(a)").selectOption({ label: "Rafael Tavares" });
    await page.getByRole("button", { name: "Cadastrar pessoa" }).click();
    await expect(page.getByRole("heading", { name: "Teresa Quintana" })).toBeVisible();
    await expect(page.getByText("Pessoa cadastrada.")).toBeVisible();

    await page.getByLabel("Situação").selectOption("on_leave");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(page.getByText("Alterações salvas.")).toBeVisible();

    await page.goto(`${BASE}/registro`);
    await expect(page.getByText(/Marina Couto\s+criou pessoa/)).toBeVisible();
    await expect(page.getByText(/Marina Couto\s+alterou pessoa/)).toBeVisible();
  });

  test("cria equipe e inclui pessoa", async ({ page }) => {
    await enterAs(page, "Marina");
    await page.goto(`${BASE}/estrutura`);
    await page.getByLabel("Nome", { exact: true }).last().fill("Parcerias");
    await page.locator("#team-dep").selectOption({ label: "· Comercial" });
    await page.getByRole("button", { name: "Criar equipe" }).click();
    await expect(page.getByText("Equipe criada.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Parcerias", level: 4 })).toBeVisible();

    await page.getByLabel("Incluir em Parcerias").selectOption({ label: "Diego Martins" });
    await page.locator("form").filter({ has: page.getByLabel("Incluir em Parcerias") }).getByRole("button", { name: "Incluir" }).click();
    await expect(page.getByRole("button", { name: "Retirar Diego Martins de Parcerias" })).toBeVisible();
  });

  test("não deixa a organização sem administração", async ({ page }) => {
    await enterAs(page, "Marina");
    await page.goto(`${BASE}/papeis`);
    await page.getByLabel("Papel de Marina Couto").selectOption({ label: "Colaborador(a)" });
    await page.getByRole("listitem").filter({ hasText: "Marina Couto" }).getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText(/precisa de ao menos uma pessoa na Administração/)).toBeVisible();
  });

});

test.describe("Execução: escritas", () => {

  test("HU-EXE-07: a responsável atualiza o status; fora do rumo exige nota", async ({ page }) => {
    await enterAs(page, "Bianca");
    await page.goto(EXEC);
    await page.getByRole("link", { name: /Agendar 60 reuniões qualificadas/ }).click();
    await page.getByLabel("Status", { exact: true }).selectOption("off_track");
    await page.getByRole("button", { name: "Registrar atualização" }).click();
    await expect(page.getByText("Explique o que está fora do rumo.")).toBeVisible();
    await expect(page.getByLabel("Status", { exact: true })).toHaveValue("off_track"); // o erro não apaga o que foi escolhido
    await page.getByLabel("Nota").fill("Muitos leads adiaram para janeiro.");
    await page.getByRole("button", { name: "Registrar atualização" }).click();
    await expect(page.getByText(/registre uma issue na lista da equipe/)).toBeVisible();
    await expect(page.getByText("Muitos leads adiaram para janeiro.")).toBeVisible();
  });

  test("HU-EXE-06: o gestor cria uma prioridade do departamento", async ({ page }) => {
    await enterAs(page, "Rafael");
    await page.goto(EXEC);
    await page.getByRole("link", { name: "Nova prioridade" }).click();
    await page.getByLabel("Título").fill("Treinar o time em negociação");
    await page.getByLabel("Critério de sucesso").fill("Todo o time de Fechamento passou pelo treinamento.");
    await page.getByLabel("Responsável").selectOption({ label: "Thiago Ferraz" });
    await page.getByLabel("Nível").selectOption("department");
    await page.getByLabel("Departamento").selectOption({ label: "Comercial" });
    await page.getByRole("button", { name: "Criar prioridade" }).click();
    await expect(page.getByRole("heading", { name: "Treinar o time em negociação" })).toBeVisible();
    await expect(page.getByText("Prioridade criada.")).toBeVisible();
  });
});

test.describe("Métricas e painel semanal: escritas", () => {
  const PAINEL = "/app/nuvem-agil/execucao/painel";

  test("HU-EXE-05: lança o valor da semana e corrige com motivo, sem perder o histórico", async ({
    page,
  }) => {
    await enterAs(page, "Bianca");
    await page.goto(PAINEL);
    await page
      .getByRole("link", {
        name: /^Reuniões agendadas, Bianca Lemos, .*Lançar ou corrigir$/,
      })
      .last()
      .click();
    await expect(
      page.getByRole("heading", { name: "Lançar valor" }),
    ).toBeVisible();
    await page.getByLabel("Valor").fill("12");
    await page.getByRole("button", { name: "Lançar valor" }).click();
    await expect(page.getByText("Valor lançado.")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Corrigir valor" }),
    ).toBeVisible();

    await page.getByLabel("Valor").fill("15");
    await page.getByRole("button", { name: "Registrar correção" }).click();
    await expect(
      page.getByText("Uma correção exige motivo (RN-EXE-010)."),
    ).toBeVisible();
    await expect(page.getByLabel("Valor")).toHaveValue("15");

    await page
      .getByLabel("Motivo da correção")
      .fill("Somei as reuniões remarcadas.");
    await page.getByRole("button", { name: "Registrar correção" }).click();
    await expect(page.getByText(/Correção registrada/)).toBeVisible();
    await expect(page.getByText("Substituído")).toBeVisible();
    await expect(
      page.getByText("Motivo da correção: Somei as reuniões remarcadas."),
    ).toBeVisible();
  });

  test("HU-EXE-03: a administração cria uma métrica de fórmula e define a meta", async ({
    page,
  }) => {
    await enterAs(page, "Marina");
    await page.goto("/app/nuvem-agil/metas/nova");
    await page.getByLabel("Nome").fill("Reuniões por lead");
    await page.getByLabel("Unidade").selectOption("percent");
    await page.getByLabel("Fonte").selectOption("formula");
    await page
      .getByLabel("Métrica A")
      .selectOption({ label: "Reuniões agendadas" });
    await page.getByLabel("Métrica B").selectOption({ label: "Leads aceitos" });
    await page.getByLabel("Multiplicar o resultado por").fill("100");
    await page.getByRole("button", { name: "Criar métrica" }).click();
    await expect(
      page.getByRole("heading", { name: "Reuniões por lead" }),
    ).toBeVisible();
    await expect(page.getByText(/Métrica criada/)).toBeVisible();
    await expect(
      page.getByText("Divisão: Reuniões agendadas ÷ Leads aceitos × 100"),
    ).toBeVisible();

    await page
      .getByLabel("Para quem")
      .selectOption({ label: "Equipe: Pré-vendas" });
    await page.getByLabel("Meta por semana").fill("20");
    await page.getByRole("button", { name: "Gravar meta" }).click();
    await expect(page.getByText(/Meta gravada em \d+ semana/)).toBeVisible();
  });

  test("HU-EXE-04: o gestor adiciona uma linha ao painel da equipe; dono fora do escopo é recusado", async ({
    page,
  }) => {
    await enterAs(page, "Rafael");
    await page.goto(PAINEL);
    await page.getByRole("link", { name: "Painel de Pré-vendas" }).click();
    await expect(
      page.getByRole("heading", { name: /Painel de Pré-vendas$/ }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Montar painel" }).click();
    await page.getByLabel("Métrica").selectOption({ label: "Leads aceitos" });
    await page
      .getByLabel("Sujeito")
      .selectOption({ label: "Pessoa: Bianca Lemos" });
    await page
      .getByLabel("Dono da linha")
      .selectOption({ label: "Helena Vasconcelos" });
    await page.getByRole("button", { name: "Adicionar linha" }).click();
    await expect(page.getByText(/fora do seu escopo/)).toBeVisible();
    await page
      .getByLabel("Dono da linha")
      .selectOption({ label: "Bianca Lemos" });
    await page.getByRole("button", { name: "Adicionar linha" }).click();
    await expect(page.getByText("Linha adicionada ao painel.")).toBeVisible();
    await expect(page.getByText("5 de 25 linhas")).toBeVisible();
  });
});

test.describe("Issues e tarefas: escritas", () => {
  test("HU-EXE-08 e RN-EXE-031/032: registra, disputa o top 3 e resolve com uma ação que vira tarefa", async ({ page }) => {
    await enterAs(page, "Bianca");
    await page.goto(`${EXEC}/issues`);
    await page.getByRole("link", { name: "Registrar issue" }).click();
    await page.getByRole("button", { name: "Registrar issue" }).click();
    await expect(page.getByText("Use de 3 a 200 caracteres.")).toBeVisible();
    await page.getByLabel("Título").fill("Planilha de leads de parceiros sem padrão de colunas");
    await page.getByRole("button", { name: "Registrar issue" }).click();
    await expect(page.getByRole("heading", { name: "Planilha de leads de parceiros sem padrão de colunas" })).toBeVisible();
    await expect(page.getByText(/Issue registrada na lista semanal/)).toBeVisible();

    // RN-EXE-031: a posição 1 já é de outra issue.
    await page.getByLabel(/Posição no top 3 de/).selectOption("1");
    await page.getByRole("button", { name: /Salvar posição de/ }).click();
    await expect(page.getByRole("alert").filter({ hasText: "RN-EXE-031" })).toContainText("Leads de evento chegam sem cargo");

    // RN-EXE-032: resolução com uma ação.
    await page.getByLabel("Resolução").fill("Vamos publicar um modelo único de planilha para os parceiros.");
    await page.getByLabel("Ação 1").fill("Publicar o modelo de planilha para parceiros");
    await page.getByLabel("Responsável").first().selectOption({ label: "Bianca Lemos" });
    const due = page.getByLabel("Prazo").first();
    await due.fill((await due.getAttribute("min"))!);
    await page.getByRole("button", { name: "Resolver issue" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Issue resolvida. 1 tarefa(s) criada(s)." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Publicar o modelo de planilha para parceiros" })).toBeVisible();
  });

  test("HU-EXE-12: conclui em um clique e reabre a tarefa criada pela issue", async ({ page }) => {
    await enterAs(page, "Bianca");
    await page.goto("/app/nuvem-agil/tarefas");
    await page.getByRole("button", { name: "Concluir “Publicar o modelo de planilha para parceiros”" }).click();
    const done = page.getByRole("region", { name: "Concluídas nos últimos 7 dias" });
    await done.getByRole("link", { name: "Publicar o modelo de planilha para parceiros" }).click();
    await expect(page.getByText("Concluída", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Reabrir tarefa" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Tarefa reaberta." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Começar" })).toBeVisible();
  });

  test("RN-EXE-052: nova tarefa não aceita prazo no passado", async ({ page }) => {
    await enterAs(page, "Rafael");
    await page.goto("/app/nuvem-agil/tarefas/nova");
    await page.getByLabel("Título").fill("Revisar metas de reuniões da rampa");
    await page.getByLabel("Responsável").selectOption({ label: "Bianca Lemos" });
    await page.getByLabel("Prazo").fill("2020-01-02");
    await page.getByRole("button", { name: "Criar tarefa" }).click();
    await expect(page.getByText(/RN-EXE-052/).first()).toBeVisible();
    const due = page.getByLabel("Prazo");
    await due.fill((await due.getAttribute("min"))!);
    await page.getByRole("button", { name: "Criar tarefa" }).click();
    await expect(page.getByText("Tarefa criada para Bianca Lemos.")).toBeVisible();
  });

  test("botões de Minhas tarefas têm comportamento: cada Concluir tira a tarefa da lista aberta", async ({ page }) => {
    await enterAs(page, "Rafael");
    await page.goto("/app/nuvem-agil/tarefas");
    const complete = page.getByRole("button", { name: /^Concluir “/ });
    const total = await complete.count();
    expect(total).toBeGreaterThan(0);
    for (let left = total; left > 0; left--) {
      await complete.first().click();
      await expect(complete).toHaveCount(left - 1);
    }
    await expect(page.getByRole("heading", { name: "Tudo em dia" })).toBeVisible();
  });
});

test.describe("Reunião semanal: escritas", () => {
  test("HU-EXE-09: blocos que não fecham com a duração dão erro; ajustados, a série é salva com a próxima reunião", async ({ page }) => {
    await enterAs(page, "Rafael");
    await page.goto(`${EXEC}/reunioes`);
    await page.getByRole("link", { name: "Nova série" }).click();
    await page.getByLabel("Nome").fill("Revisão de propostas");
    await page.getByLabel("Equipe").selectOption({ label: "Fechamento" });
    await page.getByLabel("Quem facilita").selectOption({ label: "Rafael Tavares" });
    await page.getByLabel("Issues", { exact: true }).fill("40");
    await expect(page.getByText("Os blocos somam 85 de 90 minutos.")).toBeVisible();
    await page.getByRole("button", { name: "Salvar série" }).click();
    await expect(page.getByText(/somam 85 minutos; a reunião tem 90/)).toBeVisible();
    await page.getByLabel("Issues", { exact: true }).fill("45");
    await page.getByRole("button", { name: "Salvar série" }).click();
    await expect(page.getByText("Série salva. A próxima reunião já está agendada.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Revisão de propostas" })).toBeVisible();
  });

  test("HU-EXE-10 e HU-EXE-11: conduz, resolve com tarefa, adia, recebe notas e encerra com ata", async ({ browser }) => {
    const page = await browser.newPage();
    await enterAs(page, "Rafael");
    await page.goto(`${EXEC}/reunioes`);
    await page.getByRole("link", { name: "Pré-vendas", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Reuniões · Pré-vendas" })).toBeVisible();
    await page.getByRole("link", { name: /^Próxima:/ }).click();
    await page.getByRole("button", { name: "Iniciar reunião" }).click();
    await expect(page.getByText(/Reunião iniciada/)).toBeVisible();
    const url = page.url().split("?")[0];

    // Quem participa acompanha o bloco atual sem recarregar (atualização a cada 2 segundos no modo demonstração).
    const member = await browser.newPage();
    await enterAs(member, "Bianca");
    await member.goto(url);
    await expect(member.getByText("Agora: Abertura")).toBeVisible();

    await page.getByRole("button", { name: /^Issues/ }).click();
    await expect(page.getByText("Agora: Issues")).toBeVisible();
    await expect(member.getByText("Agora: Issues")).toBeVisible({ timeout: 6000 });

    await page.getByText("Resolver “Leads de evento chegam sem cargo e sem tamanho da empresa”").click();
    await page.getByLabel("Resolução").first().fill("O time de eventos passa a exigir cargo e porte no formulário.");
    await page.getByLabel("Tarefa 1 (opcional)").first().fill("Pedir os campos obrigatórios ao time de eventos");
    await page.getByLabel("Responsável da tarefa 1").first().selectOption({ label: "Bianca Lemos" });
    await page.getByRole("button", { name: "Resolver issue" }).first().click();
    const resolved = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: "Leads de evento chegam sem cargo e sem tamanho da empresa" }) });
    await expect(resolved.getByText("Resolvida", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Deixar “Taxa de resposta dos e-mails frios caiu para 2%” para a próxima reunião" }).click();
    const carried = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: "Taxa de resposta dos e-mails frios caiu para 2%" }) });
    await expect(carried.getByText("Fica para a próxima", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: /^Fechamento/ }).click();
    await expect(page.getByText("Agora: Fechamento")).toBeVisible();
    await member.goto(url);
    await member.getByLabel("Sua nota para a reunião (1 a 10)").selectOption("9");
    await member.getByRole("button", { name: "Registrar nota" }).click();
    await expect(member.getByText("Nota registrada.")).toBeVisible();

    await page.getByLabel("Sua nota para a reunião (1 a 10)").selectOption("8");
    await page.getByRole("button", { name: "Registrar nota" }).click();
    await expect(page.getByText("Nota registrada.")).toBeVisible();
    await page.getByRole("button", { name: "Encerrar reunião" }).click();
    await expect(page.getByText(/Reunião encerrada/)).toBeVisible();
    await expect(page.getByText(/Nota média 8,5 \(2 de 3 presentes votaram\)/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Pedir os campos obrigatórios ao time de eventos" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Taxa de resposta dos e-mails frios caiu para 2%" })).toBeVisible();
    await member.close();
    await page.close();
  });
});

test.describe("Objetivos e Plano Estratégico: escritas", () => {
  test("HU-EXE-13: desdobra um objetivo, não oferece descendente como pai (goal_cycle), fecha com motivo e reabre", async ({ page }) => {
    await enterAs(page, "Marina");
    await page.goto("/app/nuvem-agil/metas/objetivos");
    await page.getByRole("link", { name: "Fechar 3 negócios por semana" }).click();
    await page.getByRole("link", { name: "Desdobrar" }).click();
    await expect(page.getByLabel("Objetivo pai")).toHaveValue(/[0-9a-f-]{36}/);
    await page.getByLabel("Título").fill("Enviar 12 propostas por semana");
    await page.getByLabel("Unidade").selectOption({ label: "Equipe: Fechamento" });
    await page.getByLabel("Responsável").selectOption({ label: "Thiago Ferraz" });
    await page.getByLabel("Critério de sucesso").fill("Doze propostas enviadas em cada semana do trimestre.");
    await page.getByLabel(/Ativar já/).check();
    await page.getByRole("button", { name: "Criar objetivo" }).click();
    await expect(page.getByText("Objetivo criado.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Enviar 12 propostas por semana" })).toBeVisible();

    // goal_cycle: o formulário nem oferece um descendente como pai (o comando recusa; ver testes unitários).
    await page.goto("/app/nuvem-agil/metas/objetivos");
    await page.getByRole("link", { name: "Chegar a R$ 125 mil de receita recorrente mensal" }).click();
    await page.getByRole("link", { name: "Editar objetivo" }).click();
    const parents = page.getByLabel("Objetivo pai").locator("option");
    await expect(parents.filter({ hasText: "Ter o plano Enterprise com 5 clientes pagantes" })).toHaveCount(1);
    await expect(parents.filter({ hasText: "Aceitar 60 leads por semana" })).toHaveCount(0);
    await expect(parents.filter({ hasText: "Enviar 12 propostas por semana" })).toHaveCount(0);

    await page.goto("/app/nuvem-agil/metas/objetivos");
    await page.getByRole("link", { name: "Enviar 12 propostas por semana" }).click();
    await page.getByLabel("Como fecha").selectOption({ label: "Cancelado" });
    await page.getByLabel("Motivo", { exact: true }).fill("A meta de propostas entrou no painel da equipe.");
    await page.getByRole("button", { name: "Fechar objetivo" }).click();
    await expect(page.getByText("Objetivo fechado. O motivo ficou registrado.")).toBeVisible();
    await expect(page.getByText(/A meta de propostas entrou no painel da equipe\./)).toBeVisible();
    await page.getByLabel("Motivo para reabrir").fill("Voltamos a acompanhar pelo objetivo.");
    await page.getByRole("button", { name: "Reabrir objetivo" }).click();
    await expect(page.getByText("Objetivo reaberto.")).toBeVisible();
  });

  test("HU-EXE-14: salva o rascunho e publica a versão 3, que avisa o time e mantém a 2 no histórico", async ({ page }) => {
    await enterAs(page, "Marina");
    await page.goto("/app/nuvem-agil/execucao/plano/rascunho");
    await page.getByLabel("Propósito").fill("Dar previsibilidade às vendas de empresas de software.");
    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page.getByText("Rascunho salvo. A versão publicada não mudou.")).toBeVisible();
    await page.getByRole("button", { name: "Publicar versão 3" }).click();
    await expect(page.getByText(/Escreva a nota de mudança/)).toBeVisible();
    await page.getByLabel("Nota de mudança").fill("Propósito reescrito depois do planejamento.");
    await page.getByRole("button", { name: "Publicar versão 3" }).click();
    await expect(page.getByText("Versão 3 publicada. Todos os membros foram avisados.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Plano Estratégico · versão 3" })).toBeVisible();
    await expect(page.getByText("Dar previsibilidade às vendas de empresas de software.")).toBeVisible();
    const history = page.getByRole("region", { name: "Histórico de versões" });
    await expect(history.getByRole("link", { name: "Versão 3 (vigente)" })).toBeVisible();
    await expect(history.getByRole("link", { name: "Versão 2", exact: true })).toBeVisible();
  });
});

test.describe("Dados de demonstração", () => {
  test("reiniciar os dados volta ao estado inicial", async ({ page }) => {
    await enterAs(page, "Marina");
    await page.goto(`${BASE}/dados-demo`);
    await page.getByRole("button", { name: "Reiniciar dados de demonstração" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reiniciar" }).click();
    await expect(page.getByText("Dados reiniciados.")).toBeVisible();
    await page.goto(`${BASE}/pessoas`);
    await expect(page.getByRole("link", { name: /^Teresa Quintana/ })).toHaveCount(0);
  });
});

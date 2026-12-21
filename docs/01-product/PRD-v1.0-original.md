# PRD v1.0 (original, referência histórica)

> Documento original recebido em 19/12/2026. Onde ele conflita com ADRs, glossário (D-11) ou specs aprovadas, estes prevalecem. Diagramas originais foram perdidos na exportação.

HYPE REVENUE OS
PRD definitivo + arquitetura técnica + modelo de dados + plano de implementação
Direcionamento estratégico consolidado
 Produto SaaS + plataforma proprietária


Versão: 1.0 — Documento de definição do produto
Empresa: Hype Consultorias
Categoria: Revenue Operations & Business Execution Platform
Modelo: Multiempresa (Multi-tenant SaaS) + operação própria Hype
Objetivo: Construir uma plataforma integrada de gestão empresarial, execução estratégica, CRM, desenvolvimento de pessoas e inteligência de receita.

A partir das suas definições, considero que estamos desenvolvendo um produto de tecnologia independente, e não apenas uma ferramenta interna da consultoria.

A Hype será a primeira organização usuária e também a proprietária do produto.

A plataforma deverá atender empresas de diferentes segmentos, portes e modelos de negócio, desde operações comerciais pequenas até organizações com departamentos estruturados, múltiplas equipes, gestores e operações de receita recorrente.
1. Definição executiva do produto
hype.
REVENUE OS
BUSINESS EXECUTION · REVENUE INTELLIGENCE · HIGH PERFORMANCE

Turn strategy into execution.

O sistema operacional de gestão, execução e desenvolvimento de empresas orientadas a resultados.
01. Manage

Gestão de empresa, pessoas, metas e processos.

02. Execute

Rocks, tarefas, compromissos e operações.

03. Develop

Competências, coaching, carreira e performance.

04. Optimize

IA, automações, inteligência e melhoria contínua.



1.1 Posicionamento
O Hype Revenue OS não será posicionado simplesmente como CRM.

Será uma plataforma de gestão integrada que conecta:
- Estratégia empresarial.
- Execução organizacional.
- Gestão comercial.
- Gestão de clientes e carteiras.
- Desenvolvimento de colaboradores.
- Gestão de performance.
- Automação operacional.
- Inteligência artificial especializada.
1.2 Proposta de valor
O produto deverá responder cinco perguntas fundamentais:
1. Onde queremos chegar? — Estratégia, visão, metas e Rocks.
2. Como estamos performando? — Indicadores, scorecards e resultados.
3. O que precisa ser feito? — Tarefas, prioridades, processos e automações.
4. Quem precisa evoluir? — Competências, coaching e desenvolvimento.
5. O que precisamos corrigir? — Issues, análise de causas e inteligência artificial.
O grande diferencial será manter essas respostas conectadas dentro da mesma plataforma.
2. Decisões estratégicas e requisitos obrigatórios
As definições abaixo passam a ser a referência do produto.
Dimensão	Decisão consolidada
Público	Empresas de diferentes segmentos
Metodologia	EOS completo
Gestão comercial	SDR, BDR, closer e liderança
Gestão de carteiras	Aquisição, retenção e expansão
IA	Agentes especializados
Comercialização	SaaS + ferramenta da Hype
Arquitetura	Multiempresa
Interface	Site público + aplicação privada
Idioma inicial	Português brasileiro
Moeda inicial	Real brasileiro
Dispositivos	Web responsiva
Requisito estrutural
O produto deve separar três camadas:
- Hype Platform: marca, site público, aquisição e administração global.
- Hype Revenue OS: produto utilizado pelas empresas assinantes.
- Hype Operations: ambiente interno da Hype, com seus próprios dados e processos.
A Hype Operations utilizará os mesmos módulos disponibilizados aos clientes, mas poderá possuir recursos administrativos adicionais por meio de permissões específicas.

Isso evita desenvolver dois sistemas diferentes.
3. PRD — Product Requirements Document
3.1 Arquitetura funcional do produto
A plataforma será dividida em 10 domínios funcionais.
Mapa de módulos
01
Executive Command Center

Visão executiva e inteligência empresarial.


02
EOS Management

Vision, People, Data, Issues, Process e Traction.


03
CRM & Revenue

Leads, contatos, empresas, negócios e pipelines.


04
Portfolio Intelligence

Saúde de contas, retenção e expansão.


05
Sales Performance

SDR, BDR, closer, coaching e desenvolvimento.


06
People & Talent

Estrutura organizacional, competências e carreira.


07
Goals & Execution

Metas, tarefas, Rocks e compromissos.


08
Automation Engine

Workflows, regras e execução automatizada.


09
AI Agent Center

Agentes especializados e inteligência contextual.


10
Knowledge & Enablement

Playbooks, treinamento e certificações.



3.2 Módulo 01 — Executive Command Center
Objetivo: permitir que proprietários, diretores e gestores entendam a situação da organização sem precisar consultar diversos relatórios.
Funcionalidades
- Dashboard executivo.
- Indicadores estratégicos.
- Metas corporativas.
- Evolução dos Rocks.
- Saúde das equipes.
- Saúde das carteiras.
- Receita realizada e prevista.
- Indicadores operacionais.
- Issues críticas.
- Alertas e recomendações de IA.
- Comparação entre períodos.
Perfis de visualização
Perfil	Visão
CEO	Empresa inteira
Diretor	Área sob responsabilidade
Gestor	Equipe
Colaborador	Indicadores individuais
Consultor Hype	Organizações autorizadas
Os dados devem ser atualizados conforme sua origem: em tempo real quando possível, ou conforme a frequência de integração.
3.3 Módulo 02 — EOS Management
A implementação será estruturada pelos seis componentes do EOS.

Uma observação de produto: o EOS é uma metodologia e marca de terceiros. O sistema deverá oferecer suporte à metodologia, respeitar eventuais direitos sobre materiais, ferramentas e conteúdos oficiais e não se apresentar como produto oficialmente certificado ou afiliado à EOS Worldwide sem autorização.
A. Vision
- Visão de longo prazo.
- Core Values.
- Core Focus.
- 10-Year Target.
- Marketing Strategy.
- 3-Year Picture.
- 1-Year Plan.
- Metas e prioridades.
- Comunicação estratégica.
B. People
- Organograma.
- Accountability Chart.
- Assentos e responsabilidades.
- Perfil dos colaboradores.
- Avaliação de aderência à função.
- Competências.
- Histórico de desenvolvimento.
C. Data
- Scorecards.
- KPIs.
- Metas semanais.
- Indicadores por função.
- Tendências.
- Alertas.
- Histórico de resultados.
D. Issues
- Identificação de problemas.
- Lista de prioridades.
- Discussão.
- Análise de causa.
- Plano de resolução.
- Responsável e prazo.
- Histórico de soluções.
E. Process
- Mapeamento de processos.
- Documentação.
- Procedimentos operacionais.
- Responsáveis.
- Versões.
- Aprovação.
- Indicadores de aderência.
F. Traction
- Rocks trimestrais.
- Atualizações semanais.
- To-do lists.
- Reuniões estruturadas.
- Level 10 Meeting.
- Registro de decisões.
- Acompanhamento dos compromissos.
Requisito: Rocks, Issues, Scorecards, metas e tarefas precisam compartilhar relacionamentos no banco. Não serão módulos isolados.
4. CRM & Revenue — Gestão comercial completa
4.1 Gestão de leads e contatos
O CRM deverá suportar tanto vendas B2B quanto B2C, com possibilidade de personalizar campos e processos.

Cadastro de contatos:
- Nome, e-mail, telefone e WhatsApp.
- Empresa e cargo.
- Origem e campanha.
- Segmento e perfil.
- Responsável.
- Status comercial.
- Histórico de interações.
- Consentimentos e preferências de comunicação.
- Campos personalizados.
Funcionalidades:
- Importação e exportação.
- Deduplicação.
- Segmentação.
- Distribuição automática.
- Enriquecimento de dados por integrações autorizadas.
- Histórico completo.
- Associação com negócios, tarefas e atividades.
4.2 Gestão de empresas e contas
Cadastro de organizações comerciais:
- Identificação fiscal.
- Segmento e porte.
- Localização.
- Receita estimada.
- Número de funcionários.
- Potencial de compra.
- Classificação ICP.
- Responsável pela conta.
- Contatos relacionados.
- Contratos e produtos.
- Histórico de relacionamento.
4.3 Pipeline configurável
Cada organização poderá criar múltiplos pipelines, com etapas e critérios próprios.

Exemplos de pipelines:
- Prospecção.
- Pré-vendas.
- Vendas consultivas.
- Expansão.
- Renovação.
- Parcerias.
Cada oportunidade deverá possuir valor, responsável, estágio, previsão de fechamento, produtos, origem, atividades e histórico.
Requisitos funcionais
ID	Requisito	Prioridade
CRM-001	Criar e editar contatos	P0
CRM-002	Criar e editar empresas	P0
CRM-003	Criar negócios	P0
CRM-004	Configurar pipelines	P0
CRM-005	Movimentar oportunidades	P0
CRM-006	Registrar atividades	P0
CRM-007	Histórico de alterações	P0
CRM-008	Campos personalizados	P1
CRM-009	Importação em massa	P1
CRM-010	Deduplicação inteligente	P1
CRM-011	Previsão de receita	P1
CRM-012	Integrações externas	P2
P0 significa obrigatório para o MVP; P1, evolução próxima; P2, expansão.
5. Portfolio Intelligence — Gestão de carteiras
O módulo terá duas frentes independentes, mas conectadas.


Aquisição e vendas

Prospects, oportunidades, potencial e conversão.

Retenção e expansão

Engajamento, risco, renovação e crescimento.


5.1 Health Score configurável
O cálculo será baseado em fatores ponderados.

Exemplo de fórmula:
\[
H=\sum_{i=1}^{n}w_i s_i
\]

Onde:
- \(H\): Health Score.
- \(w_i\): peso de cada dimensão.
- \(s_i\): pontuação normalizada da dimensão.
- A soma dos pesos deverá ser igual a 1.
O sistema deverá guardar não apenas a pontuação, mas também os fatores que contribuíram para ela e a versão da fórmula utilizada.

Isso permite explicar por que uma conta foi classificada como crítica.
5.2 Indicadores
Aquisição:
- Contas trabalhadas.
- Cobertura de ICP.
- Conversão em oportunidades.
- Potencial de receita.
- Contas sem abordagem.
- Tempo até primeiro contato.
Retenção:
- Renovação.
- Churn.
- Receita recorrente.
- Expansão.
- Engajamento.
- Adoção.
- Satisfação.
- Risco de cancelamento.
Regras importantes:
- Uma conta sem dados suficientes deverá aparecer como sem classificação, não como saudável.
- O sistema deverá diferenciar risco previsto de churn efetivamente ocorrido.
- A IA não poderá inventar motivos para uma classificação.
- Alterações manuais de Health Score deverão gerar auditoria.
6. Sales Performance — Gestão completa de profissionais comerciais
Este módulo será desenvolvido para quatro funções principais.
Função	Indicadores centrais
SDR	Atividades, conexão, qualificação e reuniões
BDR	Prospecção, contas estratégicas e oportunidades
Closer/AE	Conversão, receita, ticket e ciclo
Gestor	Resultado da equipe, desenvolvimento e previsibilidade
6.1 Motor de indicadores individuais
Cada função terá um modelo de scorecard configurável.

O gestor poderá definir:
- Indicadores de atividade.
- Indicadores de qualidade.
- Indicadores de conversão.
- Indicadores de resultado.
- Metas.
- Pesos.
- Frequência de acompanhamento.
- Limites de alerta.
Não devemos utilizar um score universal que compare um SDR com um closer.

Cada cargo terá um modelo próprio.
6.2 Avaliação e desenvolvimento
O módulo incluirá:
- Matriz de competências.
- Avaliações individuais.
- Avaliação do gestor.
- Autoavaliação.
- Evidências.
- Análise de chamadas.
- Transcrições.
- Feedback.
- PDI.
- Trilhas de treinamento.
- Certificações.
- Evolução histórica.
O sistema deve permitir configurar competências por cargo, nível e senioridade.
6.3 Desenvolvimento de carreira
Uma evolução importante será o mapa de carreira.

Exemplo:
Trilha de carreira comercial
SDR Júnior

Fundamentos, CRM, abordagem e qualificação.

SDR Pleno

Consistência, investigação e autonomia.

SDR Sênior

Alta qualidade, referência técnica e mentoria.

Liderança de Pré-vendas

Gestão, coaching, indicadores e estratégia.


As progressões não serão automáticas por tempo de casa. Precisarão de critérios objetivos, avaliação humana e aprovação conforme as políticas da empresa.
7. People & Talent — Gestão de pessoas
O módulo deverá atender também colaboradores que não atuam em vendas.
Estrutura organizacional
- Departamentos.
- Cargos.
- Gestores.
- Equipes.
- Organograma.
- Responsabilidades.
- Competências.
- Níveis de senioridade.
- Trilhas de carreira.
Gestão de desempenho
- Ciclos de avaliação.
- Objetivos individuais.
- Feedbacks.
- PDI.
- Avaliações 180° ou 360°, se configuradas.
- Reuniões 1:1.
- Plano de sucessão.
- Histórico profissional.
Princípio de privacidade
O gestor terá acesso aos dados necessários para gerenciar sua equipe, mas não automaticamente a todo conteúdo pessoal ou confidencial do colaborador.

Avaliações, anotações privadas e feedbacks precisarão de escopo específico de visibilidade.
8. Goals & Execution — Metas e execução
O sistema deverá trabalhar com hierarquia de objetivos.
Organização
   └── Departamento
         └── Equipe
               └── Colaborador
                     ├── Metas
                     ├── Rocks
                     ├── Indicadores
                     └── Tarefas


8.1 Motor de metas
Cada meta terá:
- Identificador.
- Organização.
- Objetivo relacionado.
- Responsável.
- Período.
- Valor inicial.
- Valor-alvo.
- Valor atual.
- Unidade.
- Método de cálculo.
- Frequência.
- Fonte de dados.
- Status.
- Histórico.
O sistema deverá distinguir:
- Meta de resultado.
- Meta de atividade.
- Meta de qualidade.
- Meta de desenvolvimento.
- Meta estratégica.
8.2 Rocks
Os Rocks deverão permitir:
- Criação por trimestre ou outro ciclo configurável.
- Um responsável principal.
- Critério de sucesso.
- Marcos intermediários.
- Atualizações periódicas.
- Vínculo com metas.
- Vínculo com tarefas.
- Registro de obstáculos.
- Avaliação de conclusão.
8.3 Gestão de tarefas
Toda tarefa deverá possuir:
- Responsável.
- Criador.
- Prazo.
- Prioridade.
- Origem.
- Entidade relacionada.
- Dependências.
- Status.
- Critério de conclusão.
- Histórico.
A origem poderá ser manual, automática, reunião, Rock, PDI, CRM ou agente de IA.
9. Automation Engine — Motor de automações
O motor será uma infraestrutura transversal.
9.1 Tipos de gatilho
Categoria	Exemplos
CRM	Novo lead, mudança de etapa
EOS	Rock em risco, Issue criada
Metas	Indicador abaixo da meta
Pessoas	PDI vencido, avaliação pendente
Carteiras	Health Score em queda
Tarefas	Atraso, conclusão, dependência
Tempo	Data, frequência, recorrência
Integrações	Webhook recebido
9.2 Tipos de ação
- Criar tarefa.
- Atribuir responsável.
- Atualizar propriedade.
- Enviar notificação.
- Criar Issue.
- Abrir plano de ação.
- Solicitar aprovação.
- Executar integração.
- Acionar agente de IA.
- Escalar para gestor.
9.3 Requisitos técnicos
O motor deverá implementar:
- Filas de execução.
- Idempotência.
- Retry com backoff.
- Logs.
- Dead-letter queue.
- Controle de execução duplicada.
- Limites por organização.
- Versionamento de automações.
- Aprovação para ações sensíveis.
- Monitoramento de falhas.
Uma automação que envia uma notificação pode ser executada automaticamente. Uma automação que altera metas, avaliações ou dados críticos deverá respeitar permissões e regras de aprovação.
10. AI Agent Center — Arquitetura de agentes especializados
A escolha por agentes especializados muda significativamente a arquitetura do produto.

Não recomendo criar um chatbot genérico com acesso irrestrito ao banco. O Hype Revenue OS terá agentes com funções, ferramentas, permissões, objetivos e limites de atuação próprios.
10.1 Catálogo de agentes
Hype AI Workforce
AGENTES ESPECIALIZADOS POR DOMÍNIO
CEO Intelligence Agent

Analisa o desempenho global, metas e prioridades estratégicas.


EOS Agent

Acompanha Rocks, Issues, Scorecards e execução.


Sales Manager Agent

Analisa funis, conversão, produtividade e previsibilidade.


SDR Coach Agent

Avalia conversas, competências, abordagem e desenvolvimento.


Portfolio Agent

Identifica riscos, oportunidades, expansão e contas desassistidas.


Customer Success Agent

Analisa engajamento, adoção, retenção e renovação.


Performance Agent

Identifica desvios, padrões e oportunidades de melhoria.


Automation Agent

Propõe e executa automações autorizadas.


People Development Agent

Apoia competências, PDIs, treinamentos e carreira.


Process Intelligence Agent

Analisa aderência, gargalos e eficiência operacional.



10.2 Responsabilidades e limites
Agente	Pode executar	Exige aprovação
CEO Intelligence	Consultas e análises	Alterações estratégicas
EOS	Identificação de desvios	Criar ou concluir Rocks
Sales Manager	Análises e recomendações	Alterar metas e atribuições
SDR Coach	Avaliações preliminares	Aprovar avaliações finais
Portfolio	Detectar riscos	Alterar responsáveis
Customer Success	Recomendar intervenções	Enviar comunicações externas
Performance	Criar diagnósticos	Aplicar medidas de gestão
Automation	Executar fluxos permitidos	Ativar automações críticas
People Development	Recomendar desenvolvimento	Aprovar promoções ou avaliações
Process Intelligence	Identificar gargalos	Publicar mudanças de processos
O sistema terá três níveis de autonomia:
- Nível 1 — Consultivo: analisa e recomenda.
- Nível 2 — Assistido: prepara ações e aguarda aprovação.
- Nível 3 — Autônomo: executa ações previamente autorizadas e reversíveis, dentro de limites definidos.
Não haverá autonomia irrestrita para ações que afetem pessoas, remuneração, avaliações, contratos, comunicações sensíveis ou dados de clientes.
10.3 Orquestrador central
Os agentes deverão operar através de um orquestrador.





10.4 Arquitetura de cada agente
Cada agente terá:
- Identidade e versão.
- Objetivo.
- Instruções.
- Ferramentas autorizadas.
- Escopo organizacional.
- Limite de execução.
- Modelo de IA.
- Limite de custo.
- Políticas de aprovação.
- Memória operacional controlada.
- Histórico de execuções.
- Avaliação de qualidade.
10.5 Exemplos de agentes em funcionamento
Caso 1 — Queda na conversão de SDR

O agente Sales Manager detecta queda no indicador. Solicita ao SDR Coach análise de ligações. O agente identifica padrões e prepara um diagnóstico. O gestor recebe recomendações e aprova o plano de desenvolvimento.

Caso 2 — Carteira em risco

O Portfolio Agent identifica uma conta com queda de engajamento e oportunidades paradas. Cria um diagnóstico e sugere uma tarefa de recuperação para o responsável.

Caso 3 — Rock em risco

O EOS Agent detecta ausência de atualização, prazo próximo e dependências não concluídas. Alerta o responsável e apresenta o histórico da execução.

Caso 4 — Meta fora do esperado

O Performance Agent identifica um desvio persistente, investiga os indicadores associados e sugere abertura de Issue para discussão na próxima reunião.
10.6 Memória e conhecimento dos agentes
Precisamos distinguir três tipos de memória:
1. Contexto transacional: informações atuais dos módulos, sempre consultadas com autorização.
2. Conhecimento empresarial: playbooks, processos, políticas e materiais aprovados.
3. Histórico do agente: análises, decisões, resultados e execuções anteriores.
A memória não poderá servir como mecanismo para contornar as permissões do CRM.

Os agentes deverão respeitar a mesma separação de dados e permissões dos usuários.
11. Arquitetura técnica definitiva
Minha recomendação é iniciar com um monólito modular, acompanhado de workers assíncronos, e não com dezenas de microsserviços.

Isso reduz custo e complexidade sem impedir que os domínios sejam separados posteriormente.
11.1 Stack recomendada
Arquitetura tecnológica


Next.js + React + TypeScript

Aplicação web, site público, APIs e interface autenticada.




Supabase

PostgreSQL gerenciado, autenticação, storage e realtime.




PostgreSQL

Banco transacional e estrutura relacional.




Redis

Cache, filas rápidas, rate limiting e coordenação.




Temporal ou motor de workflows gerenciado

Execução durável de processos complexos e agentes.




Vercel

Deploy da aplicação e distribuição web.




GitHub

Versionamento, CI/CD e revisão de código.



Camadas adicionais
Camada	Tecnologia sugerida
Interface	Tailwind CSS + shadcn/ui
Formulários	React Hook Form + Zod
Gráficos	Recharts
API	Route Handlers / serviços internos
Validação	Zod
Testes	Vitest + Playwright
Testes SQL	pgTAP
Monitoramento	Sentry + OpenTelemetry
IA	Camada de abstração de provedores
Busca semântica	PostgreSQL + pgvector
Documentos	Supabase Storage
A escolha do motor de execução deve ser feita conforme a complexidade real. Temporal é especialmente interessante quando um workflow precisa sobreviver a falhas, aguardar aprovação humana ou permanecer ativo por períodos prolongados. 
Temporal Documentation+2


Não é necessário colocar Temporal no MVP. Podemos começar com uma fila e um worker gerenciado, mantendo uma interface de execução que permita evolução.
11.2 Arquitetura lógica
Diagrama inválido ou não compatível

flowchart TB
 WEB["Site Público / CRM Web"] --> EDGE["CDN / Web Layer"]
 EDGE --> APP["Next.js Application"]
 APP --> AUTH["Authentication and Authorization"]
 AUTH --> API["Application Services"]
 API --> DB[("PostgreSQL")]
 API --> CACHE[("Redis")]
 API --> STORAGE["Object Storage"]
 API --> EVENTS["Event Outbox"]
 EVENTS --> WORKERS["Background Workers"]
 WORKERS --> AUTO["Automation Engine"]
 WORKERS --> AI["AI Orchestrator"]
 WORKERS --> INT["Integration Services"]
 AI --> MODELS["AI Model Providers"]
 INT --> EXT["HubSpot / WhatsApp / Email / Calendar"]
 DB --> ANALYTICS["Reporting and Metrics"]
```

## 11.3 Separação dos domínios no código

A aplicação deverá possuir módulos independentes, com interfaces internas bem definidas.

```text
src/
├── app/
│   ├── (marketing)/
│   ├── (auth)/
│   ├── app/
│   └── api/
│
├── modules/
│   ├── organizations/
│   ├── identity/
│   ├── crm/
│   ├── revenue/
│   ├── eos/
│   ├── goals/
│   ├── scorecards/
│   ├── people/
│   ├── performance/
│   ├── portfolio/
│   ├── automation/
│   ├── agents/
│   ├── enablement/
│   ├── integrations/
│   └── billing/
│
├── core/
│   ├── authorization/
│   ├── events/
│   ├── audit/
│   ├── tenant-context/
│   └── observability/
│
├── components/
├── infrastructure/
├── database/
└── tests/
```

Cada domínio será responsável por seus serviços, tipos, regras de negócio e testes.

---

# 12. Banco de dados relacional — modelo definitivo

A estrutura deverá ser projetada para multi-tenancy, integridade referencial e evolução dos módulos.

## 12.1 Regras de modelagem

1. Toda informação operacional pertence a uma organização.
2. Usuários podem participar de várias organizações.
3. Cada organização possui sua própria configuração.
4. Relacionamentos devem respeitar o mesmo `organization_id`.
5. Alterações relevantes precisam de auditoria.
6. Valores financeiros devem usar `NUMERIC`, nunca ponto flutuante.
7. Datas devem ser armazenadas com timezone adequado.
8. Dados históricos de indicadores não devem ser sobrescritos.
9. Avaliações e documentos devem possuir controles próprios.
10. Campos personalizados devem manter tipos e validações.

## 12.2 Domínio de identidade e organizações

| Tabela | Campos principais |
|---|---|
| `organizations` | id, name, slug, status, timezone, settings |
| `profiles` | id, full_name, email, avatar_url |
| `organization_members` | organization_id, user_id, status |
| `roles` | id, organization_id, name |
| `permissions` | id, key, description |
| `role_permissions` | role_id, permission_id |
| `member_roles` | organization_id, user_id, role_id |
| `departments` | organization_id, name, parent_id |
| `teams` | organization_id, department_id, name |
| `job_positions` | organization_id, name, level |
| `team_members` | team_id, user_id, role |
| `invitations` | organization_id, email, token_hash, expires_at |

`profiles` representa a identidade global; `organization_members` representa o vínculo de um usuário com cada empresa.

Isso permite que uma pessoa trabalhe em mais de uma organização, sem misturar seus dados.

## 12.3 Domínio CRM

| Tabela | Responsabilidade |
|---|---|
| `contacts` | Pessoas e leads |
| `companies` | Contas comerciais |
| `deals` | Oportunidades |
| `pipelines` | Funis |
| `pipeline_stages` | Etapas |
| `deal_contacts` | Contatos de um negócio |
| `activities` | Interações |
| `tasks` | Tarefas |
| `notes` | Anotações |
| `products` | Produtos e serviços |
| `deal_products` | Itens de negócios |
| `custom_properties` | Definições personalizadas |
| `custom_property_values` | Valores |
| `sources` | Origem dos leads |
| `campaigns` | Campanhas |
| `record_owners` | Responsáveis |
| `record_history` | Histórico de alterações |

## 12.4 Domínio EOS

| Tabela | Responsabilidade |
|---|---|
| `strategic_visions` | Visões empresariais |
| `vision_elements` | Elementos da visão |
| `strategic_cycles` | Ciclos estratégicos |
| `rocks` | Prioridades |
| `rock_owners` | Responsáveis |
| `rock_updates` | Atualizações |
| `rock_milestones` | Marcos |
| `accountability_seats` | Estrutura de responsabilidades |
| `seat_assignments` | Ocupantes de funções |
| `issues` | Problemas |
| `issue_discussions` | Discussões |
| `issue_resolutions` | Soluções |
| `processes` | Processos |
| `process_versions` | Versões |
| `process_steps` | Etapas |
| `meetings` | Reuniões |
| `meeting_attendees` | Participantes |
| `meeting_agenda_items` | Pauta |
| `meeting_todos` | Compromissos |
| `meeting_issues` | Issues discutidas |

Os termos e modelos oficiais deverão ser tratados com cuidado de propriedade intelectual. O produto pode oferecer suporte à gestão dos seis componentes, mas conteúdos licenciados, materiais e ferramentas proprietárias não devem ser reproduzidos sem autorização.

## 12.5 Domínio de metas e indicadores

| Tabela | Responsabilidade |
|---|---|
| `goals` | Objetivos e metas |
| `goal_assignments` | Responsáveis |
| `goal_relationships` | Desdobramento hierárquico |
| `goal_progress` | Evolução |
| `scorecards` | Scorecards |
| `scorecard_metrics` | Indicadores |
| `metric_targets` | Metas dos indicadores |
| `metric_entries` | Resultados históricos |
| `metric_sources` | Origem dos dados |
| `metric_alert_rules` | Regras de alerta |

## 12.6 Domínio People & Performance

| Tabela | Responsabilidade |
|---|---|
| `competencies` | Competências |
| `position_competencies` | Competências por cargo |
| `competency_levels` | Níveis esperados |
| `assessment_cycles` | Ciclos de avaliação |
| `performance_reviews` | Avaliações |
| `competency_assessments` | Notas por competência |
| `assessment_evidence` | Evidências |
| `development_plans` | PDIs |
| `development_goals` | Objetivos de desenvolvimento |
| `development_actions` | Ações |
| `coaching_sessions` | Sessões de coaching |
| `call_reviews` | Avaliação de ligações |
| `call_review_scores` | Pontuações |
| `career_paths` | Trilhas de carreira |
| `career_levels` | Níveis |
| `training_courses` | Cursos |
| `training_enrollments` | Inscrições |
| `certifications` | Certificações |

## 12.7 Domínio Portfolio Intelligence

| Tabela | Responsabilidade |
|---|---|
| `portfolio_segments` | Segmentos |
| `portfolio_assignments` | Responsáveis |
| `health_score_models` | Modelos de saúde |
| `health_score_factors` | Fatores |
| `health_score_snapshots` | Pontuações históricas |
| `health_score_evidence` | Evidências |
| `account_risks` | Riscos |
| `account_opportunities` | Oportunidades |
| `renewals` | Renovações |
| `subscriptions` | Contratos recorrentes |
| `customer_interactions` | Interações |
| `expansion_plans` | Planos de expansão |

## 12.8 Domínio Automation & AI

| Tabela | Responsabilidade |
|---|---|
| `workflows` | Automações |
| `workflow_versions` | Versões |
| `workflow_triggers` | Gatilhos |
| `workflow_conditions` | Condições |
| `workflow_actions` | Ações |
| `workflow_executions` | Execuções |
| `workflow_execution_steps` | Etapas executadas |
| `automation_queue` | Fila |
| `agent_definitions` | Cadastro de agentes |
| `agent_versions` | Versões |
| `agent_tools` | Ferramentas |
| `agent_permissions` | Autorizações |
| `agent_sessions` | Sessões |
| `agent_runs` | Execuções |
| `agent_messages` | Mensagens |
| `agent_approvals` | Aprovações |
| `agent_knowledge_sources` | Fontes de conhecimento |
| `agent_cost_usage` | Consumo |
| `ai_evaluations` | Avaliações de qualidade |

## 12.9 Domínio SaaS, integração e auditoria

| Tabela | Responsabilidade |
|---|---|
| `plans` | Planos |
| `plan_features` | Recursos dos planos |
| `organization_subscriptions` | Assinaturas |
| `usage_counters` | Consumo |
| `invoices` | Faturas |
| `payments` | Pagamentos |
| `integrations` | Integrações |
| `integration_credentials` | Credenciais protegidas |
| `integration_sync_logs` | Sincronizações |
| `webhook_endpoints` | Endpoints |
| `webhook_deliveries` | Entregas |
| `notifications` | Notificações |
| `audit_logs` | Auditoria |
| `outbox_events` | Eventos pendentes |
| `data_retention_policies` | Retenção |
| `consent_records` | Consentimentos |

## 12.10 Relacionamentos principais

<CodeBlock language="mermaid" editable>
erDiagram
 ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : has
 PROFILES ||--o{ ORGANIZATION_MEMBERS : joins
 ORGANIZATIONS ||--o{ DEPARTMENTS : owns
 ORGANIZATIONS ||--o{ CONTACTS : owns
 ORGANIZATIONS ||--o{ COMPANIES : owns
 ORGANIZATIONS ||--o{ DEALS : owns
 ORGANIZATIONS ||--o{ ROCKS : owns
 ORGANIZATIONS ||--o{ GOALS : owns
 ORGANIZATIONS ||--o{ SCORECARDS : owns
 ORGANIZATIONS ||--o{ WORKFLOWS : owns
 ORGANIZATIONS ||--o{ AGENT_DEFINITIONS : owns
 COMPANIES ||--o{ CONTACTS : contains
 COMPANIES ||--o{ DEALS : generates
 PIPELINES ||--o{ PIPELINE_STAGES : contains
 PIPELINE_STAGES ||--o{ DEALS : classifies
 DEALS ||--o{ ACTIVITIES : tracks
 ROCKS ||--o{ ROCK_UPDATES : receives
 GOALS ||--o{ GOAL_PROGRESS : measures
 SCORECARDS ||--o{ SCORECARD_METRICS : contains
 SCORECARD_METRICS ||--o{ METRIC_ENTRIES : records
 PROFILES ||--o{ PERFORMANCE_REVIEWS : receives
 PROFILES ||--o{ DEVELOPMENT_PLANS : owns
 COMPANIES ||--o{ HEALTH_SCORE_SNAPSHOTS : measures
 WORKFLOWS ||--o{ WORKFLOW_EXECUTIONS : runs
 AGENT_DEFINITIONS ||--o{ AGENT_RUNS : executes









12.11 Regras de integridade
O modelo deverá utilizar:
- UUIDs como identificadores primários.
- Chaves estrangeiras compostas quando necessário para garantir consistência entre organizações.
- Índices compostos por organization_id e campos de busca.
- JSONB apenas para configurações e estruturas realmente variáveis.
- Tabelas relacionais para dados que precisam de consultas e relatórios.
- Versionamento de modelos de indicadores e fórmulas.
- Snapshots históricos para métricas calculadas.
- Soft delete somente onde houver justificativa operacional e jurídica.
Não recomendo armazenar todo o CRM em JSON. Isso dificultaria consultas, relacionamentos, validação e relatórios.
13. Modelo de permissões e segurança
A segurança será uma parte estrutural do produto.
13.1 Modelo RBAC + ABAC
Vamos utilizar duas camadas:

RBAC — Role-Based Access Control

Determina o que cada perfil pode fazer.

ABAC — Attribute-Based Access Control

Determina quais registros o usuário pode acessar conforme atributos como organização, equipe, departamento, propriedade e relacionamento com o registro.

Exemplo: um gestor pode ter permissão para visualizar negócios da equipe, mas não necessariamente os dados privados de desenvolvimento de colaboradores de outros departamentos.
13.2 Matriz de acesso
Funcionalidade	Super Admin Hype	Admin empresa	Gestor	Colaborador
Administração global	Sim	Não	Não	Não
Configurações da empresa	Suporte	Sim	Parcial	Não
Usuários	Global	Sim	Equipe	Próprio perfil
CRM	Suporte autorizado	Total	Escopo da equipe	Escopo atribuído
Pipelines	Suporte autorizado	Total	Configurável	Consulta/operação
Rocks	Suporte autorizado	Total	Departamento	Próprios
Scorecards	Suporte autorizado	Total	Equipe	Próprios
Issues	Suporte autorizado	Total	Escopo autorizado	Participação
Avaliações	Não automaticamente	Restrito	Equipe autorizada	Próprias
PDI	Não automaticamente	Restrito	Equipe autorizada	Próprio
Agentes de IA	Administração global técnica	Configuração local	Uso autorizado	Uso autorizado
Auditoria	Global técnica	Organização	Escopo limitado	Não
O acesso do Super Admin Hype aos dados dos clientes não deverá ser irrestrito por padrão. Suporte operacional deverá utilizar acesso temporário, justificado e auditado.
13.3 Segurança multiempresa
A organização será a fronteira de isolamento dos dados.

A implementação deverá combinar:
- RLS no PostgreSQL.
- Validação de autorização no servidor.
- Controle de sessão.
- MFA para perfis administrativos.
- Segredos armazenados fora do navegador.
- Logs de acesso.
- Proteção contra abuso de API.
- Criptografia em trânsito e em repouso.
- Backups e recuperação.
- Testes automatizados de isolamento.
O Supabase documenta o uso de RLS como mecanismo de autorização no próprio PostgreSQL e recomenda políticas específicas por operação, com testes de permissão. 
Supabase Docs+2


A documentação do Next.js também recomenda centralizar a autorização em uma camada de acesso a dados e fazer verificações seguras no servidor, em vez de depender apenas da interface. 
nextjs.org+1


Teste obrigatório: um usuário da organização A nunca poderá consultar, alterar, exportar ou inferir dados da organização B, mesmo manipulando requisições diretamente.
14. Fluxos operacionais completos
A plataforma será construída em torno de fluxos de negócio, e não apenas de telas.
14.1 Onboarding de uma nova empresa





O onboarding deverá oferecer um assistente de configuração:
1. Dados da empresa.
2. Segmento e modelo de negócio.
3. Tamanho da equipe.
4. Estrutura organizacional.
5. Objetivos estratégicos.
6. Processos comerciais.
7. Indicadores.
8. Configuração dos módulos.
9. Convite dos usuários.
A plataforma deverá permitir modelos iniciais por segmento, sem obrigar todas as empresas a utilizar a mesma estrutura.
14.2 Fluxo de execução estratégica
Visão empresarial
      ↓
Objetivos estratégicos
      ↓
Metas corporativas
      ↓
Metas departamentais
      ↓
Rocks trimestrais
      ↓
Responsáveis e marcos
      ↓
Tarefas executáveis
      ↓
Acompanhamento semanal
      ↓
Avaliação de resultados
      ↓
Revisão estratégica


14.3 Fluxo de desenvolvimento de SDR
Cadastro do profissional
      ↓
Definição do cargo e competências
      ↓
Metas e Scorecard
      ↓
Acompanhamento operacional
      ↓
Análise de ligações e reuniões
      ↓
Avaliação do gestor + evidências
      ↓
Diagnóstico de competências
      ↓
PDI
      ↓
Treinamento + Coaching
      ↓
Reavaliação
      ↓
Histórico de evolução


14.4 Fluxo de saúde da carteira
Cadastro da conta
      ↓
Definição de responsáveis
      ↓
Coleta de dados
      ↓
Cálculo do Health Score
      ↓
Identificação de riscos
      ↓
Priorização
      ↓
Plano de ação
      ↓
Execução
      ↓
Reavaliação da saúde


14.5 Fluxo de reunião de gestão
Preparação automática da pauta
      ↓
Atualização dos Scorecards
      ↓
Revisão dos Rocks
      ↓
Headlines
      ↓
Revisão dos compromissos
      ↓
Identificação de Issues
      ↓
Discussão e resolução
      ↓
Novos To-dos
      ↓
Registro e acompanhamento


14.6 Fluxo de agente de IA
Evento ou solicitação
      ↓
Verificação de identidade
      ↓
Validação de permissões
      ↓
Seleção do agente
      ↓
Coleta de contexto autorizado
      ↓
Análise
      ↓
Proposta de ação
      ↓
Verificação de política
      ↓
Aprovação humana, se necessária
      ↓
Execução
      ↓
Auditoria e avaliação


15. Telas e experiência do usuário
A interface deverá priorizar clareza operacional, velocidade e densidade de informação sem sobrecarregar o usuário.
15.1 Estrutura de navegação
hype.
REVENUE OS

WORKSPACE
Command Center

EOS Management

CRM & Revenue

Portfolio Intelligence

Sales Performance

People & Talent

Goals & Execution

Automation Engine

AI Agent Center

Knowledge & Enablement

Configurações


15.2 Telas obrigatórias
Domínio	Telas
Acesso	Login, cadastro, recuperação e convite
Command Center	Dashboard, indicadores, alertas
EOS	Vision, People, Data, Issues, Process, Traction
CRM	Leads, contatos, empresas, negócios
Revenue	Pipelines, forecast e atividades
Portfolio	Carteiras, Health Score, riscos
Performance	Scorecards, avaliações, coaching
People	Organograma, cargos, competências
Goals	Metas, Rocks, execução
Meetings	Agenda, pauta, decisões e To-dos
Automation	Construtor, execuções e logs
AI	Agentes, conversas, aprovações e custos
Enablement	Playbooks, cursos e certificações
Admin	Organização, usuários, permissões e integrações
SaaS	Plano, consumo, assinatura e cobrança
15.3 Padrões de interface
- Navegação lateral recolhível.
- Pesquisa global.
- Filtros persistentes.
- Tabelas com colunas configuráveis.
- Visualização em Kanban.
- Dashboards personalizados.
- Timeline de atividades.
- Histórico de auditoria.
- Formulários com validação.
- Notificações centralizadas.
- Interface responsiva.
- Acessibilidade por teclado.
A identidade visual deverá continuar usando a base preta, branca, amarela, verde e coral da Hype, com uso consistente de cores sem depender exclusivamente delas para comunicar status.
16. Segurança, LGPD e governança de dados
Este produto trabalhará com dados de clientes, funcionários, gravações, transcrições, avaliações e indicadores de desempenho.

Portanto, a governança não será uma funcionalidade secundária.
16.1 Requisitos LGPD
- Definição de controlador e operador por operação.
- Registro de finalidades de tratamento.
- Base legal adequada para cada finalidade.
- Controle de consentimento quando aplicável.
- Atendimento aos direitos dos titulares.
- Política de retenção.
- Exclusão e anonimização quando cabíveis.
- Gestão de incidentes.
- Controle de compartilhamento.
- Registro de operações de tratamento.
A ANPD distingue controlador e operador conforme suas responsabilidades no tratamento de dados. Essa definição deverá ser feita por relação contratual e operação, e não apenas pelo tipo de usuário do sistema. 
Serviços e Informações do Brasil+1

16.2 Dados de colaboradores
As avaliações de performance, gravações de chamadas e PDIs exigirão cuidados adicionais.

Requisitos:
- Acesso restrito.
- Finalidade documentada.
- Transparência sobre monitoramento.
- Retenção configurável.
- Registro de acesso.
- Correção de dados.
- Possibilidade de contestação de avaliações.
- Revisão humana das decisões relevantes.
Regra de produto: IA poderá auxiliar na análise e recomendar desenvolvimento, mas não poderá decidir automaticamente contratação, demissão, promoção, remuneração ou sanção disciplinar.
16.3 Segurança dos agentes
Cada ferramenta disponível para IA terá:
- Permissão explícita.
- Escopo por organização.
- Limite de dados consultáveis.
- Limite de execução.
- Validação de argumentos.
- Registro da ação.
- Aprovação quando necessária.
Documentos, e-mails, transcrições e conteúdos importados serão tratados como dados não confiáveis. Um texto dentro de um documento não poderá modificar as instruções ou permissões de um agente.
17. Modelo comercial SaaS + Hype Operations
O produto terá duas modalidades de utilização.
17.1 Hype Operations
Ambiente interno da Hype, com:
- Administração da própria operação.
- Gestão de clientes de consultoria.
- Acompanhamento de projetos.
- Uso dos módulos de Revenue Operations.
- Acompanhamento dos resultados de clientes autorizados.
- Ambiente de testes e demonstração.
17.2 Hype Revenue OS SaaS
Empresas poderão contratar a plataforma independentemente da consultoria.

O modelo de monetização poderá combinar:
- Assinatura por organização.
- Faixas de usuários.
- Módulos contratados.
- Limites de armazenamento.
- Créditos de IA.
- Consumo de integrações.
- Serviços de implantação.
Estrutura comercial proposta
Plano	Público	Posicionamento
Essential	Pequenas equipes	CRM, metas e tarefas
Growth	Empresas em expansão	EOS, scorecards e performance
Scale	Operações estruturadas	Agentes, automações e gestão avançada
Enterprise	Organizações complexas	Governança, SSO, integrações e personalização
Os nomes são propostas, não planos ou preços aprovados.

A arquitetura deverá implementar recursos por feature flags e entitlement por assinatura, evitando criar uma versão diferente do código para cada plano.
18. Roadmap de implementação
O projeto é grande. Minha recomendação é um desenvolvimento progressivo, com entregas funcionais e validação real.

As durações abaixo são estimativas de planejamento para uma equipe pequena, não prazos garantidos. Dependem do nível de desenvolvimento, integrações, equipe e qualidade esperada.
Roadmap Hype Revenue OS
1. Etapa 0 — Discovery e arquitetura
   Fundação
   Estimativa: 2–3 semanas
   - PRD e regras de negócio.
   - Arquitetura.
   - Design System.
   - Modelo relacional.
   - Modelo de permissões.
   - Prototipação.
   - Estratégia de segurança.
2. Etapa 1 — Fundação SaaS
   
   Estimativa: 3–5 semanas
   - Site público.
   - Autenticação.
   - Multi-tenancy.
   - Organizações.
   - Usuários.
   - RBAC.
   - RLS.
   - Administração.
3. Etapa 2 — CRM Core
   
   Estimativa: 4–6 semanas
   - Contatos.
   - Empresas.
   - Negócios.
   - Pipelines.
   - Atividades.
   - Tarefas.
   - Dashboard comercial.
4. Etapa 3 — EOS & Execution
   
   Estimativa: 4–6 semanas
   - Vision.
   - People e Accountability.
   - Scorecards.
   - Issues.
   - Process.
   - Rocks.
   - Reuniões.
5. Etapa 4 — Performance & Portfolio
   
   Estimativa: 4–6 semanas
   - Metas individuais.
   - SDR, BDR e closer.
   - Competências.
   - Avaliações.
   - PDI.
   - Coaching.
   - Health Score.
   - Retenção e expansão.
6. Etapa 5 — Automation & AI
   
   Estimativa: 4–8 semanas
   - Workflow engine.
   - Smart Tasks.
   - Agentes.
   - Orquestrador.
   - Aprovações.
   - Monitoramento.
7. Etapa 6 — Enablement & Integrations
   
   Estimativa: 3–6 semanas
   - Playbooks.
   - Trilhas.
   - Certificações.
   - HubSpot.
   - WhatsApp.
   - E-mail.
   - Calendário.
8. Etapa 7 — Comercialização SaaS
   
   Estimativa: 3–5 semanas
   - Planos.
   - Assinaturas.
   - Cobrança.
   - Limites.
   - Onboarding.
   - Suporte.
   - Monitoramento e escala.

Algumas etapas poderão ser desenvolvidas em paralelo, mas a segurança multiempresa e a estrutura de dados devem estar consolidadas antes de abrir o produto para clientes externos.
19. Especificação técnica inicial — SQL
Para transformar a arquitetura em desenvolvimento, precisamos começar pelas entidades fundamentais.

Abaixo está uma referência inicial de migration PostgreSQL. Não é ainda o banco inteiro: é a fundação multiempresa sobre a qual os demais domínios serão construídos.

create extension if not exists pgcrypto;

create table public.organizations (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    slug text not null unique,
    status text not null default 'active',
    timezone text not null default 'America/Sao_Paulo',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint organizations_status_check
    check (status in ('active', 'suspended', 'archived'))
);

create table public.profiles (
    id uuid primary key references auth.users(id),
    full_name text not null,
    email text not null,
    avatar_url text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table public.organization_members (
    organization_id uuid not null
        references public.organizations(id),
    user_id uuid not null
        references public.profiles(id),
    status text not null default 'active',
    joined_at timestamptz default now(),

    primary key (organization_id, user_id),

    constraint member_status_check
    check (status in ('invited', 'active', 'suspended'))
);

create table public.contacts (
    id uuid primary key default gen_random_uuid(),
    organization_id uuid not null
        references public.organizations(id),
    owner_id uuid references public.profiles(id),
    full_name text not null,
    email text,
    phone text,
    source text,
    lifecycle_stage text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    unique (organization_id, id)
);

create index contacts_org_created_idx
on public.contacts (organization_id, created_at desc);

create index contacts_org_email_idx
on public.contacts (organization_id, email);

alter table public.contacts enable row level security;

-- Exemplo conceitual de autorização.
-- A função de membership deve ser criada
-- com segurança, search_path fixado e testes.

create policy "contacts_select_member"
on public.contacts
for select
to authenticated
using (
    private.is_org_member(organization_id)
);

create policy "contacts_insert_member"
on public.contacts
for insert
to authenticated
with check (
    private.is_org_member(organization_id)
);



Esse exemplo deverá ser complementado por políticas separadas de atualização e exclusão, validação de propriedade, permissões por função e testes de isolamento.

Não basta ativar RLS: é preciso verificar grants, policies e cenários negativos. A própria documentação do Supabase recomenda testes específicos de leitura, criação, atualização e exclusão. 
Supabase Docs+1

20. Critérios de aceite do produto
Antes de considerar o Hype Revenue OS pronto para comercialização, precisaremos validar os seguintes resultados.
Área	Critério de aceite
SaaS	Múltiplas organizações isoladas
Autenticação	Login, convite, recuperação e MFA
CRM	Ciclo completo de gestão comercial
EOS	Seis componentes integrados
Rocks	Acompanhamento com responsáveis e critérios
Scorecards	Indicadores com histórico e metas
Reuniões	Pauta, decisões e compromissos
Performance	Avaliações e PDIs rastreáveis
Carteiras	Health Score explicável
Automações	Execuções idempotentes e auditáveis
IA	Agentes com escopo e permissões
Integrações	Sincronização e tratamento de erros
LGPD	Controles de privacidade e retenção
SaaS	Planos, limites e gestão de assinaturas
20.1 Testes obrigatórios
- Testes unitários das regras de negócio.
- Testes de integração.
- Testes de autorização.
- Testes RLS entre organizações.
- Testes de importação e exportação.
- Testes de automações duplicadas.
- Testes de recuperação de falhas.
- Testes de carga.
- Testes de segurança.
- Testes de qualidade dos agentes.
- Testes de acessibilidade.
- Testes ponta a ponta.
20.2 Indicadores de qualidade técnica
Sugiro estabelecer como metas de engenharia:
- 100% das tabelas operacionais expostas protegidas por RLS.
- 100% das ações críticas auditáveis.
- Zero acesso cruzado entre organizações nos testes de segurança.
- 100% das automações críticas com idempotência.
- 100% das ações sensíveis de IA com política de autorização.
- Cobertura de testes definida por módulo, com prioridade para regras financeiras, permissões e integridade de dados.
21. Métricas para avaliar o sucesso do próprio Hype Revenue OS
Além de desenvolver o produto, precisamos medir se ele realmente entrega valor.
Métricas de negócio
- Organizações ativas.
- Usuários ativos.
- Retenção de organizações.
- Receita recorrente mensal (MRR).
- Receita recorrente anual (ARR).
- Churn.
- Expansão de receita.
- Custo de aquisição.
- Custo operacional por organização.
Métricas de produto
- Adoção dos módulos.
- Usuários ativos semanais.
- Taxa de conclusão de onboarding.
- Rocks acompanhados.
- Scorecards atualizados.
- Automações executadas.
- Taxa de sucesso de automações.
- Uso dos agentes.
- Taxa de aprovação das recomendações de IA.
Métricas de impacto nos clientes
- Melhoria de conversão comercial.
- Redução de tarefas vencidas.
- Melhoria de previsibilidade.
- Evolução de competências.
- Redução de contas em risco.
- Melhoria da execução de metas.
- Redução de tempo operacional.
Essas métricas deverão ser analisadas por segmento, porte e maturidade. Não podemos atribuir automaticamente qualquer melhoria de receita ao software sem evidências de causalidade.
22. Documentação que deverá acompanhar o desenvolvimento
O projeto não deve depender apenas de prompts enviados ao Claude Code ou de conhecimento informal de quem desenvolve.

Sugiro manter esta documentação no repositório:
docs/
│
├── 01-product/
│   ├── PRD.md
│   ├── product-vision.md
│   ├── personas.md
│   └── roadmap.md
│
├── 02-business-rules/
│   ├── crm-rules.md
│   ├── eos-rules.md
│   ├── performance-rules.md
│   ├── portfolio-rules.md
│   └── automation-rules.md
│
├── 03-architecture/
│   ├── system-architecture.md
│   ├── database-model.md
│   ├── tenancy.md
│   ├── permissions.md
│   └── integrations.md
│
├── 04-ai/
│   ├── agent-registry.md
│   ├── agent-permissions.md
│   ├── agent-evaluations.md
│   └── orchestration.md
│
├── 05-security/
│   ├── security-policy.md
│   ├── lgpd.md
│   ├── data-retention.md
│   └── incident-response.md
│
└── 06-development/
    ├── setup.md
    ├── conventions.md
    ├── testing.md
    └── deployment.md


Cada módulo deverá possuir também suas próprias histórias de usuário, critérios de aceite e decisões arquiteturais (ADRs).
23. Decisões ainda pendentes antes da implementação
A visão do produto está definida. Entretanto, algumas decisões operacionais e técnicas precisam ser tomadas durante o Discovery.
Decisão	Minha recomendação
Nome comercial	Hype Revenue OS
Domínio	app.hypeconsultorias.com.br
Arquitetura	Monólito modular
Banco	PostgreSQL
Backend inicial	Supabase
Frontend	Next.js
Multi-tenancy	Banco compartilhado + RLS
Login	E-mail/senha + MFA
IA	Agentes especializados
Orquestração	Motor assíncrono evolutivo
Interface	Desktop-first responsiva
Idioma	Português inicialmente
Integrações	API-first
Mobile nativo	Fora do primeiro MVP
Três decisões merecem atenção especial:

1. EOS: o produto será compatível com os seis componentes, mas a reprodução de ferramentas e conteúdos oficiais deverá passar por análise de propriedade intelectual e eventual licenciamento.

2. IA: será necessário escolher os provedores de modelos, política de dados, custos e limites de execução. Não recomendo dependência de um único fornecedor.

3. Performance humana: as avaliações devem ser transparentes, contextualizadas e auditáveis. A plataforma deve apoiar o desenvolvimento, não transformar indicadores isolados em decisões automáticas sobre pessoas.
24. Minha recomendação de execução
Eu organizaria o desenvolvimento em três grandes entregas de produto.
Primeiro marco
Hype Foundation
Site + SaaS + CRM + estrutura organizacional

A base para que a Hype e seus primeiros clientes utilizem o sistema.

Segundo marco
Hype Execution
EOS + Rocks + Scorecards + Performance + Portfolio

A camada que diferencia o produto de um CRM convencional.

Terceiro marco
Hype Intelligence
Agentes + automações + integrações + inteligência operacional

A camada de automação e otimização contínua da operação.


25. Próxima etapa: preparar o projeto para desenvolvimento real
Minha recomendação é utilizar o VS Code + Claude Code, GitHub e Supabase, mantendo o código e a infraestrutura sob controle da Hype.

Mas não começaria gerando todas as telas com IA.

A sequência correta seria:
1. Criar o repositório.
2. Configurar o ambiente.
3. Implementar autenticação.
4. Implementar multi-tenancy.
5. Criar o banco e suas migrations.
6. Implementar permissões e testes.
7. Construir o Design System.
8. Desenvolver os primeiros módulos.
9. Validar com a operação real da Hype.
10. Preparar o primeiro cliente piloto.
O primeiro marco de desenvolvimento deve ser o Hype Foundation, com a arquitetura já preparada para todos os domínios definidos neste PRD.

Assim, não precisaremos reconstruir o produto quando chegarmos ao EOS, aos agentes ou à gestão de performance.
Referências técnicas e metodológicas
- EOS Worldwide — visão geral do EOS
- EOS Worldwide — glossário oficial
- Next.js — documentação oficial
- Supabase — integração com Next.js
- Supabase — Row Level Security
- Temporal — Durable Execution
- ANPD — direitos dos titulares
Conclusão: o Hype Revenue OS passa a ter uma visão de produto definida: um sistema que une gestão empresarial, execução estratégica, CRM, desenvolvimento humano, inteligência de carteiras e agentes de IA.

Seu diferencial não será armazenar mais informações comerciais. Será conectar estratégia, pessoas, dados e execução em um único ambiente operacional.

A partir deste PRD, a próxima entrega técnica adequada é a estrutura inicial do repositório, o modelo ERD completo e o pacote de migrations SQL, começando pela fundação multiempresa e segurança.
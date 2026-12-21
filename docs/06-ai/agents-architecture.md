# 7. Análise da arquitetura de agentes de IA

> Status: Recomendação; nenhum agente no MVP · Fonte: https://claude.ai/artifact/8H7yNyiEsxFe2uQXRuMWLb

Os princípios do PRD são bons e raros em documentos desse tipo: nada de chatbot com acesso irrestrito, aprovação humana, conteúdo importado tratado como não confiável e proibição de decisões automáticas sobre pessoas. O que falta é transformar princípios em contrato técnico. E o catálogo de 10 agentes é grande demais para começar: a maior parte do valor descrito nos casos de uso vem de regras determinísticas, não de modelos de linguagem.

### 7.1 Princípio central: regras detectam, IA explica

**\[Recomendação\]** O caso 3 (Rock em risco: sem atualização, prazo próximo, dependências abertas) é uma regra SQL, não um agente. O mesmo vale para boa parte dos casos 2 e 4. Detectar com regras é barato, auditável e não alucina. O modelo entra para explicar o desvio, cruzar contexto e redigir a recomendação, sempre citando os registros que usou. Isso também atende à regra “a IA não poderá inventar motivos” da §5.2.

### 7.2 Agente é configuração, não código

**\[Recomendação\]** Um único runtime de agentes. Cada agente é um registro versionado com instruções, lista de ferramentas permitidas, escopo, nível máximo de autonomia, modelo e orçamento. Os 10 agentes do catálogo viram configurações sobre o mesmo motor, lançadas aos poucos. Isso reduz o custo de criar o 11º agente para quase zero.

### 7.3 Ferramentas são os mesmos serviços da interface

- **\[Recomendação\]** Toda ferramenta de agente é um comando ou consulta de domínio já existente, com esquema Zod de entrada e saída, checagem de permissão e auditoria. O agente nunca escreve SQL livre e nunca acessa tabelas diretamente.
- **\[Recomendação\]** Cada ferramenta tem uma classe de risco, que limita o nível de autonomia:

| Classe | Exemplos | Autonomia máxima |
| --- | --- | --- |
| Leitura | Consultar pipeline, ler Rocks | Nível 3 (autônomo) |
| Escrita interna reversível | Criar tarefa, sugerir Issue, rascunho | Nível 3, dentro de limites por execução |
| Notificação interna | Avisar responsável no app | Nível 3, com limite de frequência |
| Escrita interna sensível | Alterar meta, responsável, Health Score manual | Nível 2 (aprovação) |
| Comunicação externa | E-mail ou WhatsApp para cliente final | Nível 2, sempre |
| Dados de pessoas | Avaliação, PDI, carreira | Nível 1 ou 2; decisão final sempre humana |

### 7.4 Identidade de execução (C-11)

- **\[Recomendação\]** Execução iniciada por usuário: o agente opera com a interseção entre as permissões do usuário e as ferramentas do agente. Nunca mais do que o usuário poderia fazer.
- **\[Recomendação\]** Execução iniciada por evento ou agenda: o agente opera com uma identidade de serviço da organização, com escopo configurado por um admin e registrado. As propostas geradas vão para um responsável humano, que aprova com as próprias permissões. Nenhuma execução usa a chave que ignora RLS para ler dados de negócio.
- **\[Recomendação\]** Agentes não chamam outros agentes diretamente (caso 1 da §10.5). O orquestrador encadeia, com profundidade máxima (ex.: 2) e sem ampliar permissões.

### 7.5 Propostas de ação como entidade única

**\[Recomendação\]** Criar `action_proposals`, compartilhada por agentes e automações: ação, carga útil exata, diferença em relação ao estado atual, quem propôs, quem pode aprovar, validade, resultado. Na execução, as permissões e o estado do registro são verificados de novo, porque podem ter mudado desde a proposta. Substitui `agent_approvals` e a aprovação implícita do motor de automações.

### 7.6 Lacunas específicas de IA

| Tema | O que falta | Posição |
| --- | --- | --- |
| Dados enviados ao provedor | Minimização, retenção no provedor, uso para treino | **\[Recomendação\]** Contrato com retenção mínima e sem uso para treino; mascarar dados pessoais quando a tarefa não precisa deles |
| Transferência internacional | Base legal (L-19) | **\[Pendente\]** Parecer jurídico. A ANPD regulamentou transferência internacional em 2024; confirmar as cláusulas exigidas |
| Custo | Orçamento por organização e por execução | **\[Recomendação\]** Medir tokens por execução, limite rígido por organização ligado aos créditos do plano, alerta em 80% |
| Avaliação | Como medir qualidade e evitar regressão | **\[Recomendação\]** Conjunto de casos de referência por agente; toda nova versão roda contra ele antes de publicar; nota humana nas recomendações |
| Conhecimento (RAG) | Modelo de documentos e permissões de busca | **\[Recomendação\]** pgvector com `organization_id` e visibilidade em cada trecho; a busca filtra por permissão antes da similaridade |
| Gravações e transcrições | Consentimento e transparência | **\[Pendente\]** Política de gravação e aviso aos participantes; depende da origem das ligações (L-13) |
| Injeção de instruções | Já citada na §16.3 | **\[Recomendação\]** Conteúdo vindo de documento, e-mail ou transcrição nunca pode, sozinho, desencadear ação externa; exige aprovação |

### 7.7 Sequência recomendada

1. MVP: nenhum agente autônomo. Alertas por regra e, no máximo, um resumo assistido (ex.: preparação da reunião semanal) em nível 1.
2. Primeira entrega de IA: runtime, ferramentas, propostas e 2 a 3 agentes (Execução/EOS, Gestão comercial, Carteira).
3. Demais agentes como configurações, conforme uso e qualidade medidos.

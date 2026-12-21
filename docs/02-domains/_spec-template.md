### 8.3 Formato fixo de especificação por módulo

Cada `spec.md` só é considerado pronto para o Claude Code quando tiver todas as seções abaixo preenchidas:

1. Problema, usuários e resultado esperado.
2. Escopo e fora de escopo.
3. Entidades com referência ao dicionário de dados.
4. Regras de negócio numeradas.
5. Máquinas de estado.
6. Linhas da matriz de permissões afetadas.
7. Eventos emitidos e consumidos, e impacto em outros módulos.
8. Telas e estados (vazio, carregando, erro, sem permissão).
9. Histórias com critérios de aceite Dado/Quando/Então, incluindo cenários negativos de permissão.
10. Casos de teste obrigatórios (unitário, RLS, ponta a ponta).
11. Riscos e pontos pendentes.

Exemplo de critério no nível esperado: “Dado um gestor da equipe A, quando ele tenta abrir um negócio da equipe B pela URL, então recebe 404 (não 403, para não revelar existência) e a tentativa é registrada na auditoria.”

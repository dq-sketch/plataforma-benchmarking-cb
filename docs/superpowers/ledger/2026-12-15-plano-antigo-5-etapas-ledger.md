# SDD ledger — plan: /home/user/plataforma-benchmarking-cb/docs/superpowers/plans/2026-12-15-ferramenta-benchmarking.md

Spec: docs/superpowers/specs/2026-12-15-ferramenta-benchmarking-design.md (reachable, read). Branch: claude/ferramenta-benchmarking (not main; clone dedicated to this plan, so no extra worktree).
Models: all implementers and reviewers = sonnet (controller's own tier; a costlier model only on user request).

## Pre-flight table
| Pair / task | Produces vs consumes | Finding |
|---|---|---|
| T1 / T3 | T1 declares npm script `conferir-dados`; T3 creates the script | ok (T1 never runs it) |
| T2 -> T3 | tipos (Estatistica, ValorEstado, BaseReferencia, Grupo) | consistent |
| T3 -> T5, T6 | estatisticaDaAmostra(base,grupo,id), mediasEstaduais, mediaGeralEstados | consistent |
| T4 -> T7 | validarEntrada(texto, ind, null) used to count valid entries | consistent (est null = never warns) |
| T5 -> T10, T12 | Comparacao, Julgamento, compararComAmostra | consistent |
| T6 -> T13 | montarBarras, indicadoresComDadoEstadual, BarraEstado | consistent |
| T7 -> T9..T13 | EstadoFormulario, Acao, reduzir, indicadoresPreenchidos, contagem | consistent |
| T8 / T9 (App.tsx) | T8 adds Etapas(etapaMaxima); T9 computes etapaMaxima | consistent (plan edited to say so) |
| T9 / T13 | T9 uses temporary EmConstrucao; T13 removes it | GAP: T9 Files list lacks the EmConstrucao file |
| T10 -> T12 | Selo, NotaDepreciacao, formatarNumero reused | consistent |
| T11 / skill | plan mandates stop for client validation; skill says never pause | see Ruling 2 |
| T1..T14 self-consistency | each task's tests vs its code/files | ok; T8 `--cor-*` vars inside Tailwind @theme are plain CSS vars (use var()), fine |
| rubric conflicts | plan-mandated defects (assertion-free tests, verbatim duplication) | none found |

## Rulings
Ruling 1: T9 also creates `src/components/EmConstrucao.tsx` (temporary placeholder for steps 4-5) — plan names the component but omits it from Files — T13 deletes it; costs nothing if wrong.
Ruling 2: Execution stops at Task 11 (private preview) and waits for the client — the user was told "mostro o primeiro resultado visível (a prévia) antes de seguir", so the stop is the user's own instruction and overrides the skill's no-pause rule; the preview itself is private to the user's account — if wrong, the client just waits less.
Ruling 3: All subagents use model sonnet — the Agent tool allows costlier models only on user request — if wrong, reviews are slightly less deep; compensated by the plan's tests and the final review.

## Task log
Ruling 4: renamed plan headings "### Tarefa N:" to "### Task N:" (the execution scripts only find headings with the English word) — text unchanged — if wrong, only the headings differ.
Task 1: complete (commits b0ae43b..dbca4ce, review clean)
  Deferred minors (to fold into Task 14 verification): verificar-dist.mjs hardening — (a) allowlist uses substring, anchor on parsed URL host; (b) strip only the leading `/*! ... */` banner instead of all CSS comments; (c) case-insensitive URL regex + protocol-relative `//host` in CSS/JS; (d) no automated test for the verifier; (e) tsconfig `types: vitest/globals` without `globals: true` (harmless; remove or enable).
Task 2: minor (deferred): `ajuda` of peso_entrada/peso_saida/gmd/rc use conventional definitions not in the report (implementer's own wording)
Task 2: minor (deferred): `diaria` ajuda says "Custo total"; prefer "Diária declarada pela propriedade, em reais por animal por dia."
Task 2: minor (deferred): tests/indicadores.test.ts does not assert nome/unidade for indicators other than gmc (table-driven [id,nome,unidade] would pin the brief)
Task 2: complete (commits dbca4ce..6cb1d12, 1 fix round, 3 minors deferred)
Task 2: fix round 1/5 (1 addressed, 0 open — ca.ajuda criterion removed; commits 7475776..6cb1d12)
Task 3: complete (commits 6cb1d12..ed6e836, review clean; independent parser compared 980 cells, 0 mismatches)
Task 3: minor (deferred): mutation tests cover Tab 20 numbers only, not 18/19/21/29 (probe showed detected) — one parametrised test over tabelaDoIndicador routing would pin it
Task 3: minor (deferred): Geral×amostra test uses an `as keyof` cast and partly repeats the check inside conferirDados
Task 4: complete (commits ed6e836..f37a48a, review clean)
Task 4: minor (deferred -> carry into Task 9 dispatch): single separator is decimal, so "1.250" is read as 1,25; UI should echo the parsed value back ("Entendi: 1,25") or rely on the range warning
Task 4: minor (deferred): unit regex lacks `@`/`US$` (message quality only); lerNumero('-0') returns -0 (validarEntrada blocks it); test title uses %d for decimals
Task 5: complete (commits f37a48a..f3433e1, review clean; 0 Critical/Important)
  Deferred minors T5: EPSILON absoluto 1e-6 (valor com >=7 decimais perto da fronteira pode errar; considerar limitar casas no parser/UI); foraDoIntervalo também preenchido em sem_referencia (T10–13 devem usar/ignorar de propósito); teste "não lê a nota" quase vazio; teste "25%" só varre strings emitidas.
Task 6: complete (commits f3433e1..8e26739, review clean; 0 Critical/Important)
  Deferred minors T6: sort em place depende de mediasEstaduais devolver array novo (usar cópia ou teste de não-mutação); dois sorts consecutivos poderiam ser um comparador; título de teste "usa o nome do estado" mas rotulo = sigla (UI de T13 mapeia sigla→nome via UFS); destacada compara sigla case-sensitive (T7 deve fornecer sigla maiúscula; 'OUTRO' sentinela); empate produtor×estado por ===.
Task 7: complete (commits 8e26739..1daf015, review clean; 0 Critical/Important)
  Deferred minors T7: teste de ida e volta só em etapa 3 (faltam etapas 1,2,4,5 e UF 'OUTRO'); sem teste para chaves de protótipo (__proto__/constructor) nem valores.machos array/custos null; texto só com espaços fica como chave (documentar); uf de tipo errado ou depreciacao inválida zera tudo (all-or-nothing) enquanto uf string desconhecida vira null; ESTADO_INICIAL exportado mutável (congelar); UI só deve oferecer UFS e 'OUTRO'.
Task 8: fix round 1/5 (2 addressed, 0 open — anel de foco para áreas claras (.area-clara + --cor-foco-claro); capturas.mjs encerramento seguro; commits 141a1bc..063dc26)
Task 8: complete (commits 1daf015..063dc26, review clean after 1 fix round)
  UI rule for T9–T13: toda área clara (creme/gráfico) dentro de `.area-clara`; nunca dark-on-dark aninhado dentro dela sem anel próprio.
  Deferred minors T8: Ctrl-C/playwright via NODE_PATH global; Etapas largura em 320px com rótulo longo (não verificado); etapa>etapaMaxima = atual e disabled (T9 deve impedir); tema.test só .tsx (ampliar a .ts quando houver helpers de gráfico); pares de contraste fixos (adicionar novos pares quando surgirem); hover de etapa habilitada quase invisível; logos baixa resolução (201x54, 121x45); .area-clara teste sem assert de color; SIGTERM com chromium aberto não verificado.
Task 9: fix round 1/5 (3 addressed, 0 open — salto de layout ao digitar (espaço reservado), unidade nowrap, foco após apagar; commits eb2109b..4a062c3)
Task 9: complete (commits 063dc26..4a062c3, review clean after 1 fix round)
  Ruling T9: "Use o mesmo critério que você usa na gestão da operação" (GMC/EB ajuda) mantido: instrução ao usuário, não afirmação sobre o relatório. EB "Menor é melhor" tem respaldo na fonte (linhas 25, 244, 248, 278).
  Deferred minors T9: espaço reservado 72px/campo ≥640px (pode ser sm:min-h-18 lg:min-h-12 se re-sondado); teste da área reservada só checa classes; aba escolhida (Machos/Fêmeas) é estado local e reseta ao voltar da etapa 1; EB 'nota' (não analisar isoladamente) não aparece no Campo; Campo usa Intl inline para eco — T10 deve refatorar para src/lib/formato.ts.
Task 10: fix round 1/5 (5 addressed; aviso forte fora da faixa, article, resumo com "Dos N indicadores comparados", formatarEco rename, dica "1.250"; commits ebbfbea..1b677f9)
Task 10: fix round 2/5 (3 addressed; sem salto de layout (reserva sm:min-h-22), regex [1-9]\d{0,2}\.\d{3}, selo "Confira o valor"; commits 1b677f9..881d6fc)
Task 10: complete (commits 4a062c3..881d6fc, review clean after 2 fix rounds)
  Deferred minors T10: comentário em Campo.tsx sobre reserva desatualizado; em 320px a dica mais longa quebra em 2 linhas (360+ ok); selo "Confira o valor" + 1ª frase do aviso repetem texto (leitor de tela); faixa diz "(machos, fêmeas e custos)" mesmo com 1 categoria; passo 3 não mostra os números de referência (passo 4 mostra); espaço branco nos cartões em 1280.
Task 11: verificação completa ok (396 testes, typecheck, conferir-dados 0 divergências, build, verificar-dist) em HEAD 881d6fc; prévia privada publicada como artefato (slug de8cae38-19db-415d-bcbf-ab1e384f38d6, versão 1797382567-4fc5, leitura: owner); conferida no visualizador (monta sem erros).
PARADA (Ruling 2): aguardando validação do cliente. NÃO iniciar a Task 12 antes da resposta. Ajustes pedidos entram como correções nas tasks 8–10.
Task 11 → resposta do cliente (2026-12-16): PIVÔ DE PRODUTO — página única rolando, fêmeas logo abaixo dos machos, botões de temas no cabeçalho + seleção de estados com destaque, sem mensagem "Confira o valor/erro de digitação" (mostrar mín/máx e deixar o produtor ver), cartões creme mantidos. Registrado em docs/superpowers/specs/2026-12-16-revisao-1-pagina-unica.md. Tasks 12–14 ORIGINAIS SUSPENSAS; novo plano só após o cliente decidir os pontos pendentes (percentis estimados, % vs média, temas da v1, estado do produtor vs seleção).

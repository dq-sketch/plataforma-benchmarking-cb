# Ledger durável — primeira prévia navegável (cinco temas expansíveis), 2026-12-21

Cópia durável do ledger de trabalho (`.superpowers/sdd/2026-12-21-primeira-previa-temas/progress.md`, ignorado pelo git), copiada
sem alterações de conteúdo; a seção final "Tarefa 7" foi acrescentada ao fechar a etapa. Plano:
`docs/superpowers/plans/2026-12-21-primeira-previa-temas.md`. Branch: `claude/hopeful-ride-egvgq1`. Sem push, PR ou merge.

## Resumo de commits (BASE c2d4f5c, fim da rodada B3/B5/B6)

| Tarefa | Commits |
|---|---|
| Plano | `a8a3dc8`, `c924511` (plano ajustado após a varredura prévia) |
| 1 — dados da amostra e dos cartões de destaque | `88d8563` |
| 2 — cinco temas e mapa de capítulos (`src/lib/temas.ts`) | `54b3e55` |
| 3 — Recolhivel, temas expansíveis, barra por tema, links diretos | `6be0515`, `98077c7`, `85edeef` (correção: teste "valor fora da amostra") |
| 4 — cartões de destaque | `ee0bf25` |
| 5 — "Comece por você" discreto e opcional | `3b195bc`, `33c9ca0` (correção: borda do sinal em área clara) |
| 6 — busca interna | `92ef327`, `2e43a88`, `bb6afa0`, `d67aade` (correção: idades da Tabela 18; começo de palavra) |
| 7 — verificação, capturas e documentação | `cd871c9` (rolagem horizontal a 200%), `20efde0` (script de capturas); documentação no(s) commit(s) seguinte(s) |

## Rulings do plano (R1–R5, decisões do cliente de 2026-12-21 aplicadas)
- **R1.** Mapeamento dos 11 capítulos nos 5 temas (primeira versão, ajustável pelo cliente na prévia): Perfil e operação (manejo); Desempenho e custos (indices, iep, custos); Reposição, venda e proteção de preços (reposicao, venda); Nutrição, sanidade e infraestrutura (nutricao, sanidade, infra); Gestão, pessoas e perspectivas (gestao, pessoas).
- **R2.** Cartão de tema fechado mostra título, descrição, número de figuras e nomes dos capítulos. Sem "números-chave" por tema nesta etapa.
- **R3.** Seis cartões de destaque, **provisórios**: amostra (160 propriedades, 17 estados), GMD, eficiência biológica e rendimento de carcaça dos machos (Tabela 20), custo por @ e diária (Tabela 29); todos de fontes conferidas. GMD vem da Tabela 20 (1,6), não da Figura 58 (1,59).
- **R4.** Estado de abertura dos temas só na memória da página; padrão: todos fechados, exceto se o endereço apontar para um alvo.
- **R5.** Barra fixa: 5 botões de tema + busca + botão de estados/"Meus dados"; capítulos como atalhos dentro do tema aberto.

## Ledger de trabalho (cópia fiel de progress.md)

## Pre-flight (tabela)
| Par/Tarefa | Produz × consome | Achado |
|---|---|---|
| T1 | `DESTAQUES`, `AMOSTRA_2026` → T4 | texto do plano diz que a Tabela 1 vem de rel.txt (scratchpad, fora do repo): passar caminho no dispatch |
| T2→T3 | `TEMAS`, `temaDoAlvo` | ok |
| T2→T6 | `temaDoAlvo('fig-…')` | ids `fig-<cap>-<n>` nascem em T3; T2 só os reconhece por prefixo: ok |
| T3 (assinatura BarraTopo inclui `aoBuscar`) × T6 (cria Busca) | prop sem uso em T3 | Ruling 1 |
| T3, T5, T6 | todos tocam App.tsx / BarraTopo.tsx | sequenciais, sem paralelo; ok |
| T3 | muda níveis de título (h3→h4, h4→h5) | tests existentes de nível podem quebrar: previsto no Step 6 |
| T5 | extrai `Recolhivel` "só se dois usos" | T3 cria disclosure em Tema; T5 é o 2º uso → Ruling 2 |
| T4 | tarefa isolada em ComeceVoce? não | ok |
| T7 | capturas.mjs depende de seletores antigos | previsto |
Auto-consistência por tarefa: T1–T7 coerentes (testes × código × arquivos).

Ruling 1: `aoBuscar` NÃO entra em T3; T6 acrescenta a prop e o botão "Buscar" — evita prop morta — custo se errado: T6 mexe de novo na assinatura.
Ruling 2: T3 cria `src/components/Recolhivel.tsx` (botão-disclosure genérico) já usado por `Tema`; T5 o reutiliza — um só padrão, sem duplicar — custo se errado: pequeno refator.
Ruling 3: capítulos de tema aberto usam `h3`; figuras `h4`; réguas `h5` (como no plano).
Ruling 4: cartões de destaque provisórios (R3 do plano); cliente ajusta na prévia.

Task 1: complete (commits c924511..88d8563, review clean)
  minor (deferred): teste não compara linha a linha amostra.ts × docs/fonte/amostra-tabela-1.md; cabeçalho "copiado sem alterações" deveria dizer "espaços de alinhamento colapsados"; legenda da diária sem "por dia".
Task 2: implementer DONE (54b3e55), em revisão. Checklist de UI: /tmp/claude-0/s/537953592707/scratchpad/checklist-ui/checklist.md
Task 2: complete (commits 88d8563..54b3e55, review clean)
  minor (deferred): temas.ts:29 tipo redundante; entradas de TEMAS não congeladas; falta teste negativo 'fig-iep-01'.
Task 3: BASE=54b3e55; dispatching implementer (sonnet).
Task 3: implementer DONE_WITH_CONCERNS (6be0515, 98077c7); em revisão.
Ruling 5: id do tema 5 vira 'gestao-pessoas' (colisão com id do capítulo 'gestao') — aceito; custo se errado: nenhum (testes de colisão).
Ruling 6: subtítulos internos h4→h5 aceitos (hierarquia correta).
Ruling 7: capturas.mjs quebrada é esperada; Tarefa 7 a conserta.
Task 3: review: 1 Important (teste app-pagina "valor fora da amostra" ficou em página fechada). Fix round 1/5 dispatched (resumed implementer).
  minor (deferred): sem teste para fim do polling rAF quando alvo não existe / cancelar ao desmontar; scrollIntoView dispara 1x (conferir nas capturas #fig-custos-2 a 360 px); `aoAlternar` cria função nova a cada render (cosmético); estado local das figuras (Águas/Seca, botões de indicador) se perde ao fechar o tema — dizer ao cliente na prévia; README/GUIA-TI/CONTEXT ainda descrevem 11 capítulos sempre visíveis (Tarefa 7).
Task 3: fix round 1/5 (1 addressed, 0 open — teste "valor fora da amostra" aberto; commits 98077c7..85edeef)
Task 3: complete (commits 54b3e55..85edeef, review clean)
Task 4: BASE=85edeef; dispatching implementer.
Task 4: implementer DONE (ee0bf25); em revisão.
Task 4: complete (commits 85edeef..ee0bf25, review clean)
  minor (deferred): título do teste GMD "unidade vem da base" promete mais do que afirma; considerar role="list" no ul dos cartões (Safari/VoiceOver); capturas.mjs (Tarefa 7).
Task 5: BASE=ee0bf25; dispatching implementer.
Task 5: implementer DONE (3b195bc); em revisão. Decisão do implementador: botão da barra só rola ao painel (estados já visíveis); quem só escolheu estados não vê 'Limpar meus dados' sem abrir o recolhível.
Task 5: review: 1 Important (CSS do sinal +/- em área clara sem efeito: camada utilities vence components). Fix round 1/5 dispatched.
  minor (deferred): quem só escolheu estados não alcança "Limpar meus dados" com o recolhível fechado (perguntar ao cliente na prévia).
Task 5: fix round 1/5 (1 addressed, 0 open — borda do sinal; commits 3b195bc..33c9ca0)
Task 5: complete (commits ee0bf25..33c9ca0, review clean)
  minor (deferred): JSDoc órfão em tests/comece-voce.test.tsx:21; sem teste que fixe a classe da borda do sinal.
Task 6: BASE=33c9ca0; dispatching implementer.
Task 6: implementer DONE_WITH_CONCERNS (92ef327, 2e43a88, bb6afa0); em revisão. Concerns: barra a 360 px apertada (Buscar + Meus dados); indexação de folhas string traz tokens internos; capturas.mjs ainda falha em cena posterior (Tarefa 7).
Task 6: review: 1 Important (busca indexa "Idade de entrada/saída" da Tabela 18, removida da UI). Fix round 1/5 dispatched (BASE do fix = bb6afa0).
  minor (deferred): barra a 360 px apertada com "Buscar" (opção: lupa só com ícone; decisão de produto na prévia); índice inclui tokens curtos internos (eb, all, 3.4em, siglas) — filtro futuro; aria-describedby do campo inclui o id da região viva (leitura dupla); entidade HTML viraria espaço (nenhuma hoje); capturas.mjs (Tarefa 7); âncoras calculadas em dois lugares (busca.ts e Capitulo.tsx), guardadas por teste.
Task 6: fix round 1/5 (1 addressed, 0 open — busca não indexa idades da T18, lista única CHAVES_TABELA_18; commits bb6afa0..d67aade)
Task 6: Ruling: casamento de termos passou de substring para começo de palavra (feito no fix) — evita "idade" casar "sanidade/mortalidade" e esconder o achado correto; custo se errado: quem digita meio de palavra não acha (aceito); revisor aprovou.
Task 6: complete (commits 33c9ca0..d67aade, review clean)
  minor (deferred): decimais "1,6"/"55,8" viram 2 termos (mais permissivo, nunca esconde); busca.ts importa constante de components/figuras/indices.tsx (lib→components, já ocorre com registro).

## Tarefa 7 (verificação completa, capturas e documentação)
Task 7: BASE=d67aade; implementador (sonnet) — passos 1–4.
Task 7: `scripts/capturas.mjs` consertado (20efde0): "Abrir todos" antes das cenas por capítulo; barra conferida contra os 5 links de tema (nada de links de capítulo); cenas novas `inicio-fechado` e `inicio-fechado-preenchido` (360/768/1280; conferem que a página nasce com os 5 temas fechados e sem nenhuma figura desenhada), `busca` (digita "sanidade", exige resultados, escolhe a primeira figura e confere que só o tema dela abriu e que a barra não a cobre) e `topo` (tudo aberto, sem dados); `preenchido` vai para o tema "Perfil e operação"; `barra-temas` usa os 4 últimos temas; `CAPTURAS_PASTA` troca a pasta de saída. Mantidas: rolagem horizontal, alvos ≥ 44 px, fonte 150% e 200%, tabela por estado, espaço por animal (Águas/Seca).
Task 7: ACHADO REAL (app) pelo script: rolagem horizontal a 360 px com a letra em 200% (scrollWidth 375 > 360). Duas causas: (a) botão "Buscar" (Tarefa 6) + botão de estados passavam da largura da barra; (b) o selo "Desfavorável"/"Intermediário" (`Selo.tsx`) passava do cartão, que ficou 34 px mais estreito dentro do tema (Tarefa 3). Correção pequena, só classes já usadas (cd871c9): `@max-estreito:px-2 @max-estreito:text-sm` no "Buscar"; `max-w-full wrap-anywhere` no selo.
Task 7 / Ruling 8: corrigir o app em commit separado (cd871c9) em vez de só relatar — era a classe de defeito que o script existe para barrar e a correção são classes existentes; custo se errado: reverter um commit de 2 arquivos.
  minor (deferred): a 360 px com a letra em 200% a lista de temas da barra fica com ~0 px de largura (Buscar + "N estados" ocupam a barra); não há rolagem horizontal nem alvo pequeno, mas os chips de tema não são alcançáveis pela barra nessa combinação (a página continua navegável por rolagem e pela busca). Opções para o cliente decidir: "Buscar" só com ícone de lupa, ou barra em duas linhas com letra grande. Já anotado na Tarefa 6 (barra apertada).
  minor (deferred): o selo quebra a palavra ao meio ("Desfavorá-vel") só nessa combinação extrema (360 px, 200%).
  Descoberta de contagem: com os temas fechados a página pede 7 arquivos (3 fontes); ao abrir os temas, a 4ª fonte (Barlow 500) completa os 8.

## Rulings e minors adiados da etapa (lista para o cliente)
Rulings do controlador: 1 (`aoBuscar` entra só na T6), 2 (`Recolhivel` já na T3), 3 (níveis de título h3/h4/h5), 4 (cartões provisórios), 5 (id do tema 5 = `gestao-pessoas`), 6 (h4→h5 aceitos), 7 (capturas quebrada esperada até a T7), 8 (correção do app em commit separado, T7), 9 (Figura 124 permanece), 10 (CLAUDE.md não alterado); Ruling da T6 (casamento por começo de palavra).
Minors adiados: ver as linhas "minor (deferred)" acima, por tarefa (T1–T7).

## Revisão final do ramo e onda de correções (BASE 11e17f4)
Revisão final (c2d4f5c..11e17f4): 0 Critical, 5 Important (Figura 124 no registro; barra a 360 px/200%; legenda "custo total por @"; CONTEXT com instruções erradas; CLAUDE.md desatualizado).
Ruling 9 (controlador): Figura 124 (itens do score de infraestrutura) permanece: é figura pré-existente do HTML do cliente que mostra adoção de itens, não calcula pontuação; removê-la é decisão do cliente, que será perguntada na prévia. Custo se errado: o cliente vê uma figura com a palavra "score" na prévia.
Ruling 10 (controlador): CLAUDE.md não foi alterado nesta etapa (descreve 11 botões/11 capítulos, 43 arquivos de teste, branch antiga); atualizar só com o aval do cliente.
Fix wave (BASE=11e17f4): (A) barra no celular: `curto` em TemaInfo, chips com título curto e aria-label com o nome completo (`nomeDoTema`: título completo quando começa pelo curto, senão "curto: título"), em `@max-estreito` a lista some e entra o link "Temas" (`#temas`, linha "Abrir todos/Fechar todos" com `alvo-ancora`); botões da barra compactos (`@max-estreito:min-w-0 px-1 text-xs`) e margem da barra `px-2 sm:px-4` para caber a 360 px em 150% e 200%; capturas.mjs confere chip inteiro OU link "Temas" visível, controles dentro da barra e que o link leva à linha sem ficar atrás dela. (B) legendas dos cartões: "custo por arroba produzida (nutricional + operacional)" (relatório 3.6, nota da Tabela 24) e "diária média por cabeça por dia". (C) documentação: CONTEXT §2/§6.3/estados, GUIA-TI e README.
  minor (deferred): a 320 px com letra em 200% ainda há ~5 px de rolagem horizontal causada pela barra (três botões não cabem em 288 px); no celular a barra tem margem de 8 px, enquanto o conteúdo tem 16 px.

# CONTEXT — estado exato do desenvolvimento (atualizado em 2026-12-21, após a primeira prévia navegável com cinco temas expansíveis)

> Escrito para quem continuar o projeto em outra conta/sessão. Leia junto com `CLAUDE.md` (regras de trabalho) e `docs/superpowers/ledger/` (histórico completo de decisões, achados e relatórios).

## 1. O que é
Ferramenta **estática e independente** (React + TypeScript + Vite + Tailwind v4, sem servidor) para o site confinabrasil.com: o pecuarista digita os próprios indicadores (machos, fêmeas, custos, operação) e vê, numa **página única que rola**, onde está em relação à amostra do **Benchmarking Confina Brasil 2026** e aos estados (11 capítulos, 64 figuras). Desde a "primeira prévia navegável" (§4A) os capítulos ficam em **cinco temas expansíveis** (todos fechados ao abrir), os dados do produtor são **opcionais e discretos** e há **busca interna** e **cartões de destaque** na página inicial. Dados só no navegador (`sessionStorage`, chave `confina-benchmarking-2026-pagina`). Sem ligação com a plataforma interna "Scot Expedições / confina-brasil" (Vercel+Supabase): nada de código, dados, chaves ou credenciais em comum.

## 2. Onde está o código
- Repositório local: `/home/user/plataforma-benchmarking-cb` (remoto `dq-sketch/plataforma-benchmarking-cb`). Branch de trabalho atual: **`claude/hopeful-ride-egvgq1`** (a `claude/ferramenta-benchmarking` ficou intacta, no estado anterior à primeira prévia; ver §4A). Sem push, PR ou merge desta etapa.
- **Atenção (estado real do git):** o trabalho está na branch **`claude/hopeful-ride-egvgq1`** (HEAD atual; ver `git log`). A `claude/ferramenta-benchmarking` está **intacta** em `db0e01b` (local e remota). Já foi feito push de `claude/hopeful-ride-egvgq1` até `c2d4f5c` (fim da rodada B3/B5/B6); **todos os commits posteriores (a etapa 4A inteira e a onda de correções da revisão final) existem só localmente, sem push**. Se a sessão/container for perdido, esses commits se perdem. **Push só com autorização explícita do cliente** (sem abrir PR sem pedido): o próximo passo de segurança é pedir essa autorização para `git push origin claude/hopeful-ride-egvgq1`.
- Não confundir com `/home/user/confina-brasil` (diretório de trabalho principal da sessão): é a **outra plataforma, interna**. Não tocar nele, nem no CLAUDE.md dele.

## 3. Estado da verificação (fim da primeira prévia navegável, branch `claude/hopeful-ride-egvgq1`)
Rodada completa em 2026-12-21 no código final desta etapa (commits `cd871c9` e `20efde0` + documentação):
- `npm test`: **49 arquivos, 3002 testes passando**. `npm run typecheck`: limpo.
- `npm run conferir-dados`: `dados conferidos: 0 divergências`. `npm run extrair-html -- --conferir`: `extração conferida: 64 figuras em 11 capítulos, 44 cenários de texto, 0 diferenças`.
- `npm run build && npm run verificar-dist`: `dist ok`. `dist/`: 13 arquivos, 598.470 bytes (cerca de 584 KB; JS 385 KB, 118 KB com gzip).
- `node scripts/capturas.mjs`: exit 0 (sem rolagem horizontal, alvos ≥ 44 px, fontes 150% e 200%, página inicial fechada, busca).
- O estado anterior (HEAD `bdf23c2`, 43 arquivos / 2.897 testes) está descrito nas seções 5 e 6 antigas, hoje superadas.

## 4. O que foi CONCLUÍDO
Método: *subagent-driven development* (um implementador novo + um revisor independente por tarefa, ciclo de correção para achados Critical/Important). Modelo dos subagentes: `sonnet` (decisão do cliente/controlador: modelos mais caros só se o cliente pedir).

Plano atual `docs/superpowers/plans/2026-12-16-pagina-unica.md`: **Tasks 1–13 concluídas e revisadas** (+ "Task R2", revisão do cliente após a prévia 2):
1. Estado da página e 29 campos do produtor (`src/data/campos.ts`, `src/state/pagina.ts`).
2. Extração do HTML do cliente → `src/data/relatorio/figuras.json` + gabarito `tests/fixtures/html-textos.json` (script `scripts/extrair-html.mts`, `npm run extrair-html [-- --conferir]`).
3–4. Motor de gráficos (Barras, Grupos, Empilhado, Linha, Rosca, Legenda) em `src/components/graficos/`.
5. Réguas (mín, mediana, média, "Você"), `FraseVoce`, `diferencaPercentual`.
6. Cartão de figura, textos dinâmicos por estado, renderizador/mapeador genérico (`src/components/figuras/`).
7. Casca da página: cabeçalho, barra fixa de 11 temas, "Comece por você", chips de estados, "Limpar meus dados" (2 etapas).
8. Capítulos Índices técnicos (machos/fêmeas separados) e Custos, com números **só de `base2026`** (conferidos contra o relatório).
R2. Revisão 2 do cliente: **sem idades**, **casas decimais como no relatório** (1 casa indicadores, 2 casas custos), **lista única de correções de português** (`src/data/relatorio/correcoes-texto.ts`), botão "N estados".
9. Prévia privada (parada para o cliente) — feita duas vezes.
10. Capítulos Reposição e Venda. 11. Gestão e Nutrição. 12. Sanidade, Infraestrutura, Pessoas, IEP (IEP **sem** enquadramento do produtor) + teste global dos 64 figuras + guarda "toda figura com `meKeys` tem `graficoProprio`".
13. `GUIA-TI.md`, `README.md`, rodapé com aviso de integridade dos dados, `verificar-dist` endurecido.
- **Revisão final de duas lentes** (A: números/metodologia; B: código/robustez/entrega): 0 achados Críticos; veredito "Pronto com correções". Detalhes e achados no ledger.

## 4A. Primeira prévia navegável com cinco temas — CONCLUÍDA (2026-12-21)
Decisões do cliente (2026-12-21, vinculantes): plataforma única e integrada; resultados do levantamento são a base e os dados próprios são **opcionais e discretos**; **linha A** (creme + verde-petróleo, nenhum token de cor novo); **sem Score de Infraestrutura** nem pontuação composta (Figuras 124–126 não entram); **n não é exibido** nos gráficos; **cinco temas expansíveis** com indicadores gerais na página inicial; **busca interna** que abre o tema; mapas caso a caso; tópico 2 (conjuntura de mercado) fora; dado que não pode ser recuperado com segurança não é estimado nem completado.
Plano: `docs/superpowers/plans/2026-12-21-primeira-previa-temas.md`. Ledger durável (commits, Rulings R1–R5 e 1–8, minors adiados): `docs/superpowers/ledger/2026-12-21-primeira-previa-temas-ledger.md`.
O que existe agora (`src/App.tsx`): cabeçalho; barra fixa com os 5 temas (chips de título curto, cada um abre o tema; em largura estreita, como no celular com letra grande, a lista de chips some e entra um só link "Temas" que leva à linha "Abrir todos/Fechar todos", `#temas`), "Buscar" e o botão "Meus dados"/"N estados"; título e cartões de destaque (6, provisórios: 160 propriedades em 17 estados, GMD, eficiência biológica e rendimento de carcaça dos machos, custo por @ e diária, só de fontes conferidas — `src/data/destaques.ts`, `src/data/amostra.ts`); busca interna (`src/lib/busca.ts`, `src/components/Busca.tsx`; casa começo de palavra, não indexa as idades da Tabela 18); painel "Comece por você" (`#comece`): **"1. Estados" sempre visível** (botões dos estados) e, abaixo, o recolhível **"Quero comparar com o meu confinamento (opcional)"**, que guarda só os campos numéricos e a pergunta da depreciação (machos → fêmeas → custos → operação); "Abrir todos/Fechar todos"; os 5 temas (`src/lib/temas.ts`, `Tema.tsx`, `Recolhivel.tsx`): Perfil e operação; Desempenho e custos; Reposição, venda e proteção de preços; Nutrição, sanidade e infraestrutura; Gestão, pessoas e perspectivas. Só o tema aberto desenha as figuras (o estado local das figuras, como Águas/Seca, se perde ao fechar o tema). Links `#tema`, `#capitulo` e `#fig-<capitulo>-<n>` abrem o tema e rolam (`useAbrirPeloEndereco`). Rodapé, `GUIA-TI.md` e `README.md` mantêm o mesmo aviso de integridade (só o tópico 3.6 conferido linha a linha).
Commits da etapa (BASE `c2d4f5c`): `a8a3dc8`, `c924511` (plano); T1 `88d8563`; T2 `54b3e55`; T3 `6be0515`, `98077c7`, `85edeef`; T4 `ee0bf25`; T5 `3b195bc`, `33c9ca0`; T6 `92ef327`, `2e43a88`, `bb6afa0`, `d67aade`; T7 `cd871c9` (correção de rolagem horizontal a 200%), `20efde0` (script de capturas) e o commit de documentação (guia, README, CONTEXT, ledger).
Achados desta etapa, só como **apontamentos de diagnóstico, sem solução** (não estimar nem completar): (1) em F106 as linhas não somam 100%; (2) a divergência do número "3,8 milhões" registrada no diagnóstico. Nada foi alterado nos dados por causa deles.
Onda de correções da revisão final do ramo (depois de `11e17f4`): barra no celular com chips de título curto e link "Temas" em barra estreita (a 360 px, letra em 100%/150%/200%, há sempre um chip inteiro ou o link "Temas"; a 320 px com letra em 200% ainda sobram ~5 px de rolagem horizontal da barra); legendas dos cartões de custo conforme o relatório; documentação. Itens adiados (detalhe no ledger da etapa): quem só escolheu estados não alcança "Limpar meus dados" com o recolhível fechado; índice da busca tem tokens curtos internos (eb, all, siglas); cartões de destaque provisórios (cliente ajusta na prévia).

## 5. Rodada de correções finais (B3/B5/B6) — CONCLUÍDA (2026-12-21), anterior à etapa 4A
Todos os itens A1–A6 e B1–B6 foram feitos e revisados. Os itens B3, B5 e B6(a–h) foram executados nesta sessão, na branch `claude/hopeful-ride-egvgq1` (idêntica a `claude/ferramenta-benchmarking` antes da rodada; esta última não foi alterada), pelo plano `docs/superpowers/plans/2026-12-21-rodada-correcoes-finais.md`:
| Item | Commit |
|---|---|
| B3 licenças OFL das fontes (`public/LICENCAS-FONTES.txt`) + exceção estreita no `verificar-dist` | `495fac6` |
| B5 `verificar-dist` rejeita ws/wss/ftp e só aceita 4 caminhos do w3.org; sem polyfill de modulepreload | `f8c32db` |
| B6a Esc cancela "Limpar meus dados" | `b7d4685` |
| B6b `<noscript>`, `skipIf` no teste do dist, `engines` | `38704ba`, `45c6742` |
| B6c código morto removido | `b3fdfe0` |
| B6d helper único da folga do eixo (`maximoDoEixo`, `comFolgaDoEixo`) | `6caa010` |
| B6e banners "SUBSTITUÍDO" e `font-semibold` → `font-bold` | `b506bb7`, `f982ae5` |
| Onda única da revisão final (só documentação) | `3e7788f` |
Verificação no código (antes da onda de documentação): `npm test` 43 arquivos / 2908 testes; typecheck limpo; `conferir-dados` 0 divergências; `extrair-html --conferir` 0 diferenças; build + `verificar-dist` ok; `capturas.mjs` exit 0. Revisão do ramo `628ca90..f982ae5`: 0 Critical/Important, "Pronto com correções"; correções aplicadas e re-revisadas. Rulings e minors adiados: `docs/superpowers/ledger/2026-12-21-rodada-b3-b5-b6-ledger.md`.

## 6. PRÓXIMO PASSO (ordem)
1. Ler `CLAUDE.md`, este arquivo e os ledgers. `git status`, `npm ci`, `npm test`, `npm run typecheck`.
2. (feito) Etapa 4A: cinco temas, busca, cartões de destaque, "Quero comparar com o meu confinamento" opcional; documentação e capturas atualizadas.
3. **Enviar a prévia ao cliente** publicando-a como **artefato NOVO e privado** (o artefato antigo, slug `de8cae38-…`, **não é acessível por esta conta**: não tentar republicar nele). Como publicar: `npm run build`; copiar `dist/` para uma pasta temporária; inserir `<meta name="claude:search" content="…">` logo após `<title>` do `index.html`; `publish_files` **sem `slug`** (cria o artefato, privado), com `index.html` e cada arquivo de `assets/`. **Sem publicação definitiva e sem push.**
4. **Coletar o retorno do cliente** sobre a estrutura (agrupamento dos 11 capítulos nos 5 temas, cartões de destaque, busca, barra no celular, itens adiados acima).
5. Depois do retorno: **integrar o conteúdo restante do relatório, capítulo a capítulo**, cada um conferido contra o relatório oficial; mapas das Figuras 44, 46 e 53 **caso a caso**; **tópico 2 (conjuntura) fora**; Figuras 124–126 e qualquer pontuação composta **fora**.
6. Perguntas abertas do §7 seguem valendo. Pedir ao cliente autorização para `git push` da branch (só com autorização; PR só se pedirem).
7. Depois da validação: `superpowers:finishing-a-development-branch`. Ao encerrar, o resumo final deve listar "Rulings I made" e "Deferred minors" (estão nos ledgers).
8. Entrega à TI do cliente: apenas o conteúdo de `dist/` + `GUIA-TI.md` (não entregar a pasta `.git`: o `origin` aponta para conta pessoal do cliente).

## 7. Decisões e perguntas ABERTAS com o cliente
- **Textos de conclusão com casas do relatório?** Hoje arredondam inteiro em prosa ("108 dias", "380 kg", "R$ 155 a R$ 286") ao lado de réguas com 107,9 / 379,9 etc. Recomendação: usar as casas do relatório (o cliente pediu "tudo como no relatório"). Não alterado (Ruling 13).
- Manter ou tirar **"Idade ou dentição"** (manejo, Figura 27) — dado de mercado, não o indicador do produtor.
- Manter o **aviso de integridade no rodapé** (diz que só o tópico 3.6 foi conferido; mortalidade citada como exceção) — pode ser removido a pedido.
- Duas correções de redação além da lista do cliente: "No GO" → "Em GO" (regra geral) e a nota "(–)" da Tabela por estado reescrita.
- **Conteúdo do HTML do cliente que parece inconsistente** (mantido como está; perguntar): Figura 36 (frase regional contradiz os dados: RJ 100% bezerro, TO 68,9% boi magro); Figura 41 (rótulos "Britânica/Continental cruzamento"); notas de asterisco "quatro" (Fig 39) × "cinco" (Fig 47); "cab." só na primeira faixa de porte; Figura 51 ("93,8% usam software", conflito com o artigo público anterior; "pastagem" × "bovinos a pasto"; "13.500 cabeças" sem dado); Figura 52 ("nicho" para 29%); Figura 54 (proporção dita como ranking); rótulos "Nenhum aditivo" × "Não usa nenhum"; nota "fazendas" × "confinamentos" (Figs 73–75); Figura 107 ("Menos de 1 metro 8,1%"); Tabelas 26/27 (custo por @ com 1 casa nas barras × texto do relatório com 2 casas: 192,52 / 222,28 / 231,96 / 184,95); Figura 89 ("Você faz 4." com 3,5 tratos digitados); Fig 59 (55,7 × 55,8).
- **Dados restantes**: o cliente vai trazer o resto dos dados para conferência contra o relatório oficial. Hoje **só o tópico 3.6** (réguas e tabelas por estado de indicadores técnicos e custos) é conferido linha a linha (`npm run conferir-dados`); os demais capítulos reproduzem o HTML do cliente (`npm run extrair-html -- --conferir`).
- Comprimento da página: resolvido com os cinco temas expansíveis (fechada: ~3 mil px a 1280 e ~4,8 mil px a 360; tudo aberto: ~44 mil e ~68 mil px). O cliente avalia a estrutura na prévia (§6).

## 8. Regras do cliente (resumo; o detalhe está no spec "Revisão 1/2")
Prioridades: 1) precisão dos cálculos, 2) confiabilidade das comparações, 3) consistência metodológica, 4) facilidade, 5) qualidade visual. Machos e fêmeas nunca misturados; campo vazio ≠ zero; produtor digita tudo (única conta feita: diferença % contra a média); sem percentil estimado, sem "25% melhores/piores", sem "Confira o valor"; valor fora de [mín, máx] só estica a régua; IEP sem enquadramento do produtor; idade removida; casas como no relatório; erros de português corrigidos pela lista única; só o tópico 3.6 conferido contra o relatório.

## 9. Mapa rápido do repositório
`src/data/` (base oficial `benchmarking-2026.json`, `base.ts`, `indicadores.ts`, `campos.ts`, `relatorio/` = dados do HTML + correções) · `src/lib/` (comparação, régua, formatação, validação, estados) · `src/state/pagina.ts` · `src/components/` (casca, campos, `graficos/`, `figuras/` por capítulo) · `scripts/` (`conferir-dados.ts`, `extrair-html.mts`, `verificar-dist.mjs`, `capturas.mjs`) · `tests/` (inclui `fixtures/html-textos.json`) · `docs/fonte/` (relatório 3.6 oficial + HTML do cliente) · `docs/superpowers/{specs,plans,ledger}/` · `GUIA-TI.md`, `README.md`.
`.superpowers/` (ledgers/relatórios de trabalho dos subagentes) é **ignorado pelo git**; o essencial foi copiado para `docs/superpowers/ledger/`.

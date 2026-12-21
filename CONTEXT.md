# CONTEXT — estado exato do desenvolvimento (atualizado em 2026-12-21, após a rodada final B3/B5/B6)

> Escrito para quem continuar o projeto em outra conta/sessão. Leia junto com `CLAUDE.md` (regras de trabalho) e `docs/superpowers/ledger/` (histórico completo de decisões, achados e relatórios).

## 1. O que é
Ferramenta **estática e independente** (React + TypeScript + Vite + Tailwind v4, sem servidor) para o site confinabrasil.com: o pecuarista digita os próprios indicadores (machos, fêmeas, custos, operação) e vê, numa **página única que rola**, onde está em relação à amostra do **Benchmarking Confina Brasil 2026** e aos estados (11 capítulos, 64 figuras). Dados só no navegador (`sessionStorage`, chave `confina-benchmarking-2026-pagina`). Sem ligação com a plataforma interna "Scot Expedições / confina-brasil" (Vercel+Supabase): nada de código, dados, chaves ou credenciais em comum.

## 2. Onde está o código
- Repositório local: `/home/user/plataforma-benchmarking-cb` (remoto `dq-sketch/plataforma-benchmarking-cb`). Branch: **`claude/ferramenta-benchmarking`**.
- **Atenção:** o remoto já tem as branches `claude/ferramenta-benchmarking` e `claude/hopeful-ride-egvgq1` no commit `db0e01b`; a rodada B3/B5/B6 existe só localmente (sem push). Último commit antes da rodada: `bdf23c2` ("wip: capturas verificam que o tema atual da barra fica à vista…"). Árvore de trabalho limpa na pausa. Se a sessão/container for perdido, o código se perde: **o próximo passo de segurança é pedir autorização ao cliente para `git push -u origin claude/ferramenta-benchmarking`** (sem abrir PR sem pedido).
- Não confundir com `/home/user/confina-brasil` (diretório de trabalho principal da sessão): é a **outra plataforma, interna**. Não tocar nele, nem no CLAUDE.md dele.

## 3. Estado da verificação na pausa (HEAD bdf23c2)
- `npm test`: 43 arquivos, **2897 testes passando**. `npm run typecheck`: limpo.
- `conferir-dados`, `extrair-html -- --conferir`, `build`, `verificar-dist` e `capturas.mjs` passavam no commit `628ca90` (antes da rodada final) e a rodada final rodou `capturas.mjs` com sucesso em `bdf23c2`; **a verificação completa final ainda não foi refeita depois da rodada de correções** (ver §6).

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

## 5. Rodada de correções finais — CONCLUÍDA (2026-12-21)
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
2. (feito) Rodada de correções B3/B5/B6 e re-revisão: ver §5.
3. (feito) Revisão do ramo inteiro.
4. **Publicar a prévia final privada** (artefato do cliente, só dele): slug `de8cae38-19db-415d-bcbf-ab1e384f38d6` (URL `https://claude.ai/artifact/UUvK7uyqULrztk78g9AQt5`). A versão publicada hoje é `1797452522-ce2e` (estado de `c707610`: **desatualizada** — capítulos Sanidade/Infra/Pessoas/IEP e todas as correções recentes ainda não aparecem). Como publicar: `npm run build`; copiar `dist/` para uma pasta temporária; inserir `<meta name="claude:search" content="…">` logo após `<title>` do `index.html`; `publish_files` com `mode: replace` listando `index.html` e cada arquivo de `assets/` (`base_version` = versão vigente, de `get_artifact`).
5. **Perguntar ao cliente** (não bloqueia o código, bloqueia a publicação oficial): as decisões abertas do §7 e a autorização para `git push` da branch.
6. Depois da validação: `superpowers:finishing-a-development-branch` (push só com autorização; PR só se pedirem). Ao encerrar, o resumo final deve listar "Rulings I made" e "Deferred minors" (estão no ledger).
7. Entrega à TI do cliente: apenas o conteúdo de `dist/` + `GUIA-TI.md` (não entregar a pasta `.git`: o `origin` aponta para conta pessoal do cliente).

## 7. Decisões e perguntas ABERTAS com o cliente
- **Textos de conclusão com casas do relatório?** Hoje arredondam inteiro em prosa ("108 dias", "380 kg", "R$ 155 a R$ 286") ao lado de réguas com 107,9 / 379,9 etc. Recomendação: usar as casas do relatório (o cliente pediu "tudo como no relatório"). Não alterado (Ruling 13).
- Manter ou tirar **"Idade ou dentição"** (manejo, Figura 27) — dado de mercado, não o indicador do produtor.
- Manter o **aviso de integridade no rodapé** (diz que só o tópico 3.6 foi conferido; mortalidade citada como exceção) — pode ser removido a pedido.
- Duas correções de redação além da lista do cliente: "No GO" → "Em GO" (regra geral) e a nota "(–)" da Tabela por estado reescrita.
- **Conteúdo do HTML do cliente que parece inconsistente** (mantido como está; perguntar): Figura 36 (frase regional contradiz os dados: RJ 100% bezerro, TO 68,9% boi magro); Figura 41 (rótulos "Britânica/Continental cruzamento"); notas de asterisco "quatro" (Fig 39) × "cinco" (Fig 47); "cab." só na primeira faixa de porte; Figura 51 ("93,8% usam software", conflito com o artigo público anterior; "pastagem" × "bovinos a pasto"; "13.500 cabeças" sem dado); Figura 52 ("nicho" para 29%); Figura 54 (proporção dita como ranking); rótulos "Nenhum aditivo" × "Não usa nenhum"; nota "fazendas" × "confinamentos" (Figs 73–75); Figura 107 ("Menos de 1 metro 8,1%"); Tabelas 26/27 (custo por @ com 1 casa nas barras × texto do relatório com 2 casas: 192,52 / 222,28 / 231,96 / 184,95); Figura 89 ("Você faz 4." com 3,5 tratos digitados); Fig 59 (55,7 × 55,8).
- **Dados restantes**: o cliente vai trazer o resto dos dados para conferência contra o relatório oficial. Hoje **só o tópico 3.6** (réguas e tabelas por estado de indicadores técnicos e custos) é conferido linha a linha (`npm run conferir-dados`); os demais capítulos reproduzem o HTML do cliente (`npm run extrair-html -- --conferir`).
- Comprimento da página (~47 mil px a 1280; ~65 mil px a 360): decisão de produto (recolher/abas) adiada; o cliente decidiu manter a estrutura por enquanto.

## 8. Regras do cliente (resumo; o detalhe está no spec "Revisão 1/2")
Prioridades: 1) precisão dos cálculos, 2) confiabilidade das comparações, 3) consistência metodológica, 4) facilidade, 5) qualidade visual. Machos e fêmeas nunca misturados; campo vazio ≠ zero; produtor digita tudo (única conta feita: diferença % contra a média); sem percentil estimado, sem "25% melhores/piores", sem "Confira o valor"; valor fora de [mín, máx] só estica a régua; IEP sem enquadramento do produtor; idade removida; casas como no relatório; erros de português corrigidos pela lista única; só o tópico 3.6 conferido contra o relatório.

## 9. Mapa rápido do repositório
`src/data/` (base oficial `benchmarking-2026.json`, `base.ts`, `indicadores.ts`, `campos.ts`, `relatorio/` = dados do HTML + correções) · `src/lib/` (comparação, régua, formatação, validação, estados) · `src/state/pagina.ts` · `src/components/` (casca, campos, `graficos/`, `figuras/` por capítulo) · `scripts/` (`conferir-dados.ts`, `extrair-html.mts`, `verificar-dist.mjs`, `capturas.mjs`) · `tests/` (inclui `fixtures/html-textos.json`) · `docs/fonte/` (relatório 3.6 oficial + HTML do cliente) · `docs/superpowers/{specs,plans,ledger}/` · `GUIA-TI.md`, `README.md`.
`.superpowers/` (ledgers/relatórios de trabalho dos subagentes) é **ignorado pelo git**; o essencial foi copiado para `docs/superpowers/ledger/`.

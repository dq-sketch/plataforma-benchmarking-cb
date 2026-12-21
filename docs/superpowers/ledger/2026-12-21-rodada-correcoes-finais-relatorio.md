
# Estado na interrupção (fix wave final, pausa pedida pelo controlador)

Último commit: bdf23c2. `npm run typecheck` e `npm test` passam (43 arquivos, 2897 testes) no momento da pausa.

## Itens CONCLUÍDOS (commit)
- A1 (28,1% "a mais" + correção nomeada) e A2 (Tabela 24 com 2 casas; dieta 12,81/12,61 nas Tabelas 26/27; faixa "12,30 a 12,81"; testes de casas contra o relatório): **2d87245**
- A3 (aviso da mortalidade dentro do cartão; rodapé, README e GUIA-TI §9 com a exceção): **6f1ffd0**
- A4 (Tabela 20: "O macho médio…", "por dia") e A6 (Figura 59: "seis edições praticamente paradas, entre 55,0% e 55,7%" — mín/máx das 6 edições anteriores; relatório diz 55,0%–55,8% nas sete): **38ff815**
- A5 (nota do indicador sob a régua: dias de cocho, eficiência biológica, diária; o dado NÃO tem nota para "custo nutricional" — não inventei): **05ec9ed**
- B1 (Capitulo em memo + cache de Intl.NumberFormat). Medição Playwright, build, 4x CPU, 10 teclas, tudo preenchido: ANTES mediana 275 ms (máx 356); DEPOIS mediana 37 ms (máx 49): **0c749b9**
- B2 (cabeçalho com wrap; gráficos Barras/Grupos/Empilhado/Faixas/Rosca empilham rótulo e barra com container query `@max-estreito` = 17rem; Selo/Regua/botão de estados da barra; títulos com break-words; grade do IEP auto-fit; rótulos da régua crescem com a letra do aparelho; cenas fonte-150 e fonte-200 em capturas.mjs; scrollWidth == 360 em 360px a 150% e 200%, também 320px) e B4 (centralização do tema atual com getBoundingClientRect, com teste): **e69bbc8**
- B4 captura (cena `barra-temas` em capturas.mjs) : **bdf23c2** (wip; capturas passou com exit 0 e sem ERRO)
- Capturas vistas: fonte-150 (IEP, reposição), fonte-200 (topo, índices), final-iep-360 (3 colunas), indices-1280.

## Em andamento
Nenhum item parcialmente feito. Pendente apenas a verificação final geral (não executada nesta rodada): `npm run conferir-dados`, `npm run extrair-html -- --conferir`, `npm run verificar-dist`, atualizar README/GUIA-TI com os comandos/contagens se mudarem, e olhar de novo capturas 360/1280.

## NÃO INICIADOS
- B3 (public/LICENCAS-FONTES.txt com licenças OFL da Anton e Barlow; README/GUIA-TI §2 e §6: contagem de arquivos e tamanhos; verificar-dist)
- B5 (verificar-dist: `(?:https?|wss?|ftp)://`, www.w3.org restrito aos 4 caminhos, testes novos; `build.modulePreload.polyfill = false` em vite.config.ts)
- B6 a–h: (a) Esc cancela "Limpar meus dados"; (b) `<noscript>` no index.html; (c) `it.skipIf(!existsSync(dist))` em tests/verificar-dist.test.ts; (d) `engines` no package.json + GUIA-TI; (e) remover código morto (tipo Categoria, desenharChamada, conclusaoPorEstado, *Props não usados, numeroPreenchidos / indicadoresComDadoEstadual se só de testes, eslint-disable em scripts/jsdom.d.ts); (f) helper único da regra de eixo com FOLGA_EIXO; (g) banners "SUBSTITUÍDO" nos docs de 2015-12-15 (plano e spec); (h) font-semibold x font-bold.
- Relatório final completo (por item) ainda não escrito além desta seção.

## Observações para quem continuar
- Tabelas 26/27: as barras de custo por @ continuam com 1 casa (192,5…) porque o relatório imprime 1 casa na tabela; o texto do relatório dá 192,52/222,28/231,96/184,95 — decisão pendente do cliente.
- Em 150%/200% o cartão "Você:" e o Selo quebram em várias linhas (sem estouro); aceitável.

## git status --short (após o commit wip)
(limpo)

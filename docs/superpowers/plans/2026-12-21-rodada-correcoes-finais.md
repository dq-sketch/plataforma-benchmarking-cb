# Rodada final de correções (B3, B5, B6) — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** terminar os itens B3, B5 e B6(a–h) da revisão final do projeto, em commits pequenos, sem mudar regras de produto.

**Origem dos itens:** `CONTEXT.md` §5 ("Itens da rodada NÃO INICIADOS") e `docs/superpowers/ledger/2026-12-21-rodada-correcoes-finais-relatorio.md`. Os itens A1–A6 e B1, B2, B4 já estão feitos (commits `2d87245`…`bdf23c2`).

**Spec / autoridade:** `CLAUDE.md` (regras vinculantes), `docs/superpowers/specs/2026-12-16-revisao-1-pagina-unica.md` (inclui "Revisão 2").

## Global Constraints
- Trabalhar **só** na branch `claude/hopeful-ride-egvgq1`. Não tocar na branch `claude/ferramenta-benchmarking`. **Nenhum `git push`.** Nenhum PR.
- Commits pequenos (um por tarefa, ou um por sub-item se ficar grande), mensagens em português, terminando — depois de linha em branco — com exatamente estas linhas:
  `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` e `Claude-Session: https://claude.ai/code/session_01HFDiKzn5Lxo8hpdK1T6mai`.
- Responder e escrever textos da interface em português do Brasil. Usar GMC (nunca "GCM").
- Valores visuais só em `src/index.css` (nenhum hex, px arbitrário ou nome de fonte em `.tsx`; `tests/tema.test.ts` obriga). Alvos de toque ≥ 44 px. Sem `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `fetch`/XHR/WebSocket em `src`. Acesso a `sessionStorage` sempre em `try/catch`.
- **Sem chamadas externas**: nada de Google Fonts, CDN ou rastreadores; `npm run verificar-dist` deve continuar passando.
- Não mudar números, textos de conclusão, dados (`src/data/benchmarking-2026.json`, `figuras.json`) nem regras de produto. Se um item exigir isso, parar e reportar.
- Cada tarefa termina com: `npm test`, `npm run typecheck` verdes (mostrar a saída real); `npm run conferir-dados` e `npm run extrair-html -- --conferir` se tocar dados/textos; `npm run build && npm run verificar-dist` se tocar build/dist/index.html/vite.config/scripts de verificação.
- Não criar nem editar arquivos fora do escopo da tarefa. Não instalar dependências novas.

## Review Focus
1. Nenhuma regressão de regra do CLAUDE.md (textos, tokens visuais, ausência de chamadas externas).
2. Cada item do brief cumprido por inteiro e testado (teste novo que falha sem a mudança, quando aplicável).
3. README, `GUIA-TI.md` e rodapé continuam coerentes entre si (contagens de arquivos e tamanhos corretas, medidas de verdade após `npm run build`).

---

### Task B3: Licenças das fontes empacotadas

**Arquivos:** criar `public/LICENCAS-FONTES.txt`; ajustar `README.md` e `GUIA-TI.md` (§2 estrutura/contagem/tamanhos e §6 conforme houver menção); `scripts/verificar-dist.mjs` só se precisar.

- [ ] Criar `public/LICENCAS-FONTES.txt` com, em ordem: um cabeçalho curto em português ("Licenças das fontes incluídas nesta ferramenta: Anton e Barlow, ambas sob a SIL Open Font License 1.1, empacotadas via @fontsource"), depois o texto **integral e sem alterações** de `node_modules/@fontsource/anton/LICENSE` e depois o de `node_modules/@fontsource/barlow/LICENSE`, cada um sob um título com o nome da fonte.
- [ ] Confirmar que o Vite copia `public/` para `dist/` (`npm run build`; `dist/LICENCAS-FONTES.txt` existe) e que `npm run verificar-dist` continua passando (se o verificador reclamar do arquivo novo, ajustá-lo da forma mais restrita possível e testar).
- [ ] Atualizar `GUIA-TI.md` §2 (árvore do `dist/`, "11 arquivos" → contagem real após o build, "Tamanho total … KB" e a lista dos arquivos baixados na primeira visita: a licença **não** é baixada pelo navegador, então a lista de 8 arquivos continua; dizer isso) e `README.md` se citar contagens ou fontes. Medir os números reais depois do build (`ls`, `du`); não estimar.
- [ ] Acrescentar em `GUIA-TI.md` (seção que fala de fontes/privacidade, ex. linha "Sem chamadas externas") uma frase dizendo que as licenças das fontes estão em `LICENCAS-FONTES.txt` na raiz do `dist/` e que o arquivo deve ser publicado junto.
- [ ] Rodar `npm test`, `npm run typecheck`, `npm run build && npm run verificar-dist`. Commit: `docs: licenças OFL das fontes Anton e Barlow dentro do dist e no guia da TI`.

### Task B5: Verificador do dist mais rígido e sem polyfill de preload

**Arquivos:** `scripts/verificar-dist.mjs`, `tests/verificar-dist.test.ts` (ou o teste existente do verificador), `vite.config.ts`, `GUIA-TI.md`/`README.md` se citarem o verificador.

- [ ] Em `scripts/verificar-dist.mjs`, a detecção de URL externa passa a usar o padrão de protocolo `(?:https?|wss?|ftp)://` (hoje só http/https).
- [ ] `www.w3.org` só é aceito nos quatro caminhos de espaço de nomes XML: `/2000/svg`, `/1999/xlink`, `/1998/Math/MathML`, `/XML/1998/namespace`. Qualquer outro caminho em `www.w3.org` (ou outro host) reprova.
- [ ] Testes novos (vitest) que provam: `wss://x`, `ftp://x` e `http://www.w3.org/qualquer/outra/coisa` reprovam; os quatro caminhos permitidos passam; URLs externas comuns continuam reprovando. Seguir o estilo dos testes já existentes do verificador (ler `tests/verificar-dist.test.ts` primeiro).
- [ ] `vite.config.ts`: `build.modulePreload = { polyfill: false }`. Conferir com `npm run build` que o `dist/` não contém o polyfill e que `verificar-dist` passa. Se o `index.html` gerado mudar de forma relevante, relatar.
- [ ] `npm test`, `npm run typecheck`, `npm run build && npm run verificar-dist`. Commit: `fix: verificar-dist reprova ws/ftp e só aceita os 4 espaços de nomes XML do w3.org; sem polyfill de modulepreload`.

### Task B6a: Esc cancela "Limpar meus dados"

**Arquivos:** o componente do botão "Limpar meus dados" (localizar por `grep -rn "Limpar meus dados" src`) e seu teste.

- [ ] Quando a confirmação em duas etapas está aberta, a tecla **Esc** a cancela e volta ao estado inicial do botão, **sem apagar nenhum dado** do produtor e devolvendo o foco ao botão inicial. Não muda mais nada no comportamento atual (clicar em "Cancelar" continua igual; Esc com a confirmação fechada não faz nada).
- [ ] Testes novos (Testing Library + user-event): Esc na etapa 2 cancela e os dados permanecem; Esc na etapa 1 não faz nada; o foco volta ao botão inicial.
- [ ] `npm test`, `npm run typecheck`. Commit: `feat: Esc cancela a confirmação de "Limpar meus dados"`.

### Task B6b: noscript, teste do dist condicional e `engines`

**Arquivos:** `index.html`, `tests/verificar-dist.test.ts`, `package.json`, `GUIA-TI.md`.

- [ ] (b) `index.html`: dentro de `<body>`, antes do `<div id="root">`, um `<noscript>` com o texto exato: `Esta ferramenta precisa do JavaScript ativado no navegador.` Estilo só com classes/tokens já existentes ou sem estilo (nada de hex nem estilo inline com valores visuais). Conferir que `verificar-dist` continua passando.
- [ ] (c) `tests/verificar-dist.test.ts`: os testes que dependem de `dist/` existir usam `it.skipIf(!existsSync(dist))` (ou equivalente) para não falharem num clone sem build. Os testes que não dependem do `dist/` continuam rodando sempre.
- [ ] (d) `package.json`: campo `engines` coerente com o que Vite e jsdom exigem (ler `engines` de `node_modules/vite/package.json` e `node_modules/jsdom/package.json` e usar o intervalo que satisfaz **ambos**). Ajustar o texto do `GUIA-TI.md` que cita a versão do Node para ficar igual ao `engines`.
- [ ] `npm ci --dry-run` não pode falhar por causa do `engines`. `npm test`, `npm run typecheck`, `npm run build && npm run verificar-dist`. Commit: `chore: noscript, testes do dist só quando há dist e engines do Node no package.json`.

### Task B6c: Remover código morto

**Arquivos:** conforme o achado (não criar arquivos novos).

- [ ] Para cada item abaixo, confirmar por `grep -rn` em `src`, `tests` e `scripts` que **não é usado em código de produção**; se for usado, não remover e anotar no relatório:
  - o tipo `Categoria`;
  - a função `desenharChamada` (singular; **não** confundir com `desenharChamadas`, que é o mapeador usado);
  - `conclusaoPorEstado`;
  - tipos `*Props` exportados e nunca importados;
  - `numeroPreenchidos` e `indicadoresComDadoEstadual`: se só testes os usam, remover a função **e** ajustar/remover os testes que existiam só por causa dela (sem enfraquecer cobertura de comportamento real);
  - o `eslint-disable` em `scripts/jsdom.d.ts` (não há ESLint no projeto).
- [ ] Não remover nada além do listado. Não mudar comportamento.
- [ ] `npm test`, `npm run typecheck`, `npm run build`. Commit: `refactor: remove código morto apontado na revisão final`.

### Task B6d: Helper único da folga do eixo

**Arquivos:** `src/lib/graficos.ts`, `src/components/graficos/barras-proprias.tsx` (ou o arquivo equivalente que contém a regra), `src/components/figuras/desenhar.tsx`, `src/components/figuras/por-estado.tsx`, e os testes que repetem a regra.

- [ ] Hoje a regra "o eixo cresce até o valor do produtor": `Math.max(o.max, v * 1.04)` aparece em mais de um arquivo, e `FOLGA_EIXO` existe em `src/lib/graficos.ts`. Criar (em `src/lib/graficos.ts`) **um** helper exportado e nomeado, p.ex. `maximoDoEixo(maximo: number, valorDoProdutor?: number): number`, que usa `FOLGA_EIXO` (confirmar que `FOLGA_EIXO` vale 1,04 ou o fator equivalente que o código atual aplica; **o resultado numérico não pode mudar** para nenhuma entrada), e usá-lo em todos os pontos onde a regra aparece (`grep -rn "Math.max(.*1.04\|FOLGA_EIXO" src tests`).
- [ ] Teste unitário do helper (valor ausente, abaixo, igual, acima do máximo) e os testes existentes continuam passando sem alteração de números esperados.
- [ ] `npm test`, `npm run typecheck`. Commit: `refactor: uma só função para a folga do eixo quando o valor do produtor passa do máximo`.

### Task B6e: Banners "SUBSTITUÍDO" e `font-semibold`

**Arquivos:** `docs/superpowers/plans/2026-12-15-ferramenta-benchmarking.md`, `docs/superpowers/specs/2026-12-15-ferramenta-benchmarking-design.md`, os `.tsx` que usam `font-semibold` (8 usos), `src/index.css` se necessário.

- [ ] (g) No topo de cada um dos dois documentos, acrescentar um aviso em citação: `> **SUBSTITUÍDO:** …` dizendo que o plano de 5 etapas de 2026-12-15 foi substituído pelo plano `docs/superpowers/plans/2026-12-16-pagina-unica.md` (e, no spec, que vale o `2026-12-16-revisao-1-pagina-unica.md` com a "Revisão 2", mantendo as seções 3, 5 e 8 do desenho conforme o plano vigente diz). Não alterar o resto desses documentos.
- [ ] (h) As fontes empacotadas têm pesos 400/500/700. `grep -rn "font-semibold" src` (8 usos): trocar por `font-bold` (700) ou `font-medium` (500), escolhendo, em cada uso, o que mantém a hierarquia visual atual mais próxima (semibold = 600 hoje cai em 700 no navegador, então `font-bold` é o padrão). Conferir que `tests/tema.test.ts` e `tests/contraste.test.ts` seguem passando. Não mudar mais nada.
- [ ] `npm test`, `npm run typecheck`, `npm run build`. Commits separados: `docs: banners de SUBSTITUÍDO no plano e no desenho de 2026-12-15` e `fix: font-semibold vira font-bold porque só há pesos 400, 500 e 700 empacotados`.

# Página única de benchmarking — plano de implementação (revisão 1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** transformar a ferramenta de 5 etapas numa página única que rola: o pecuarista digita seus números (machos, fêmeas, custos, operação), escolhe estados para destacar e vê, capítulo a capítulo (botões no topo), os resultados do Confina Brasil 2026 com a posição dele em réguas e gráficos.

**Architecture:** mesma pilha estática (React + TS + Vite + Tailwind v4, sem servidor). Os dados dos capítulos viram JSON gerado por script a partir do HTML do cliente (`docs/fonte/confina-brasil-2026-em-graficos.html`) e conferido contra ele; os indicadores técnicos e custos (tópico 3.6) continuam vindo do JSON oficial já conferido contra o relatório. Um motor de gráficos próprio (SVG/CSS) desenha cada figura a partir de dados + seleção de estados + números do produtor; os textos de conclusão são funções tipadas, testadas por paridade contra o texto que o HTML do cliente gera.

**Tech Stack:** Vite, React, TypeScript (strict), Tailwind v4, Vitest + Testing Library + jsdom, `tsx`, `@fontsource/anton` e `@fontsource/barlow` (já no projeto). Sem biblioteca de gráficos.

**Spec:** `docs/superpowers/specs/2026-12-16-revisao-1-pagina-unica.md` (decisões do cliente), mais o desenho `docs/superpowers/specs/2026-12-15-ferramenta-benchmarking-design.md` (seções 3, 5 e 8 ainda valem). Fontes: `docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md` (oficial) e `docs/fonte/confina-brasil-2026-em-graficos.html` (HTML do cliente, **sem conferência contra o relatório**). Trabalhar na branch `claude/ferramenta-benchmarking`.

## Global Constraints
- Aplicativo estático: `dist/` com `index.html`, `base: './'`, **sem chamadas externas** (fontes empacotadas; nada de Google Fonts) e sem rastreadores; `npm run verificar-dist` passa.
- Interface em português do Brasil; usar **GMC** (nunca "GCM"). Números com vírgula decimal.
- O produtor digita tudo; **nenhum cálculo automático dos indicadores dele**, exceto a **diferença percentual contra a média** `(valor − média) / média × 100`, exibida com 0 casas, sempre com sinal (`+6%`, `−7%`). Campo vazio = ausente, **nunca zero**. Bloqueia só: não numérico, ≤ 0, rendimento de carcaça > 100%. **Valor fora de [mínimo, máximo] não gera aviso nem bloqueio**: a régua mostra a posição (eixo esticado até o valor).
- **Nunca** mensagem tipo "Confira o valor"/"erro de digitação"; **nunca** percentual estimado ("melhor que ~58%"); **nunca** "25% melhores/piores". Frase de apoio: "Melhor/Pior que pelo menos metade das propriedades da amostra" (apoio sempre pela mediana). Tolerância: meia unidade da última casa decimal da referência, `[ref − 0,5u, ref + 0,5u)` (já em `compararComAmostra`).
- Machos e fêmeas **nunca misturados**; custos usam referência única. Indicadores neutros não recebem julgamento de bom/ruim.
- Dica de digitação mantida: `1.250` (ponto + exatamente 3 dígitos, primeiro dígito ≠ 0) mostra "Entendi: 1,25. Para 1.250, digite 1250."
- Dados só no navegador: memória + `sessionStorage` (chave nova `confina-benchmarking-2026-pagina`); nada enviado a servidor; sem login.
- **Integridade**: 3.6 oficial = idêntico ao relatório (script `conferir-dados`, já existente). Demais capítulos = idênticos ao HTML do cliente (script de extração + teste); o site e o guia da TI dizem que **só o tópico 3.6 foi conferido contra o relatório**. Não reproduzir do HTML: percentis estimados, "regra de bolso" (regressão do raio por porte) e o enquadramento do produtor nos grupos do IEP.
- Cores/fontes do site e `src/index.css` como único lugar de valores visuais (nenhum hex/px arbitrário/nome de fonte em `.tsx`); texto ≥ 4,5:1, elementos gráficos ≥ 3:1; áreas claras dentro de `.area-clara`; sentido nunca só por cor.
- Estados em destaque com a cor `--cor-destaque-estado` (coral/vermelho do HTML, ≥ 3:1 sobre o fundo claro, ≥ 4,5:1 se for texto); "Você" em `--cor-voce` (preto-tinta) com losango; média = círculo; mediana = traço.
- Telas (tarefas 6–12) seguem o fluxo `ui-consistency` (checklist em `.superpowers/sdd/2026-12-15-ferramenta-benchmarking/ui-checklist.md`, acrescida pela Task 5); `verifying` ao fim de cada uma.
- Commits na branch, mensagens em português, com as linhas de atribuição exigidas pela sessão. Não criar PR sem pedido do cliente.

## Review Focus
1. Média = mediana (GMD 1,6/1,6) e média < mediana (EB fêmeas 173,8/174,0): rótulos da régua não se sobrepõem; "entre a mediana e a média" nos dois sentidos (Task 5).
2. Valor do produtor fora de [mín, máx] (acima do máximo, abaixo do mínimo): eixo esticado, rótulos legíveis, nenhuma mensagem de erro, frase de comparação normal (Task 5 e 8).
3. Nenhum estado selecionado; estado selecionado sem dado numa figura ("não aparece neste recorte"); todos os 17 selecionados; produtor sem nenhum número digitado: nada quebra e não aparece "Você" (Tasks 3, 6 e 7).
4. Digitação: vazio ≠ zero, `0`, negativo, `1.250`, `1,6`, `1e3`, `R$ 14,44`; fêmeas preenchidas só com fêmeas (sem machos) e vice-versa (Tasks 1 e 5).
5. `sessionStorage` indisponível/corrompido/de versão antiga: abre vazio, sem erro (Task 1).
6. Paridade com o HTML do cliente: cada texto de conclusão e cada valor desenhado igual ao que o HTML mostra para as mesmas seleções (Tasks 6, 8, 10–12).

---

### Task 1: Estado da página e definição dos campos do produtor

**Files:**
- Create: `src/data/campos.ts`, `src/state/pagina.ts`, `tests/campos.test.ts`, `tests/pagina.test.ts`
- (as peças antigas — `src/state/formulario.ts` e as telas por etapas — só saem na Task 7)

**Interfaces:**
- Consumes: `validarEntrada`, `lerNumero`, `INDICADORES`, `INDICADORES_ZOOTECNICOS`, `INDICADORES_CUSTOS`, `UFS`, `estatisticaDaAmostra`.
- Produces:
  - `type GrupoCampo = 'machos'|'femeas'|'custos'|'extras'`; `interface CampoDef { chave: string /* "grupo.id" */; grupo: GrupoCampo; id: string; nome: string; unidade: string; casas: number; ajuda?: string; placeholder?: string }`; `CAMPOS: CampoDef[]` na ordem: 9 zootécnicos de machos, 9 de fêmeas (mesma ordem de `INDICADORES_ZOOTECNICOS`), 4 custos (`custo_nutricional`, `custo_operacional`, `diaria`, `custo_arroba`), 9 extras (`capacidade` cab. 0 casas; `giros` giros/ano 1; `raio` km 0; `colaboradores` pessoas 0; `tratos` por dia 0; `idade_entrada` meses 1; `idade_saida` meses 1; `volumoso` % 1; `mortalidade` % 2). Nomes/unidades dos zootécnicos e custos vêm de `indicadores.ts`; os dos extras são dados desta tarefa (os do rótulo do HTML do cliente, linhas 252–255 de `docs/fonte/confina-brasil-2026-em-graficos.html`). `campoPorChave(chave: string): CampoDef | undefined`.
  - `interface EstadoPagina { ufs: string[]; depreciacao: 'sim'|'nao'|'nao_sei'|null; valores: Record<string, string> }`; `ESTADO_INICIAL`; `type Acao = {tipo:'alternarUf'; uf:string} | {tipo:'definirValor'; chave:string; texto:string} | {tipo:'definirDepreciacao'; valor:'sim'|'nao'|'nao_sei'|null} | {tipo:'limpar'}`; `reduzir(e, a)`; `valorNumerico(e: EstadoPagina, chave: string): number | null` (só `estado: 'ok'` de `validarEntrada`; rc > 100 e ≤ 0 → null); `numeroPreenchidos(e): number`; `CHAVE_ARMAZENAMENTO = 'confina-benchmarking-2026-pagina'`; `carregarEstado(storage: Pick<Storage,'getItem'>): EstadoPagina`; `salvarEstado(storage: Pick<Storage,'setItem'>, e): void`.

Regras: `alternarUf` só aceita siglas de `UFS` (ignora o resto), mantém ordem de `UFS` e não duplica; `definirValor` com chave desconhecida é ignorado, texto vazio remove a chave, o texto digitado é guardado como veio; `limpar` volta ao inicial sem compartilhar referências; `carregarEstado` nunca lança (storage que lança, `null`, JSON inválido, formato inesperado, estado do formato antigo → `ESTADO_INICIAL`); descarta chaves/ufs desconhecidas e valores que não sejam texto; `salvarEstado` engole erro de `setItem`. Mesmo cuidado do antigo `formulario.ts` (chaves de protótipo inofensivas).

- [ ] **Step 1: Escrever `tests/campos.test.ts`**: 31 campos; chaves únicas; ordem dos 9+9+4+9; `campoPorChave('femeas.gmd')` com nome e unidade de `indicadorPorId('gmd')`; zootécnicos de machos e fêmeas têm exatamente as mesmas `casas` do indicador; `mortalidade` 2 casas.
- [ ] **Step 2: Escrever `tests/pagina.test.ts`**: alternar `GO` e `TO` → `['GO','TO']`; alternar `GO` de novo remove; `alternarUf('XX')` ignorado; `definirValor('machos.gmd','1,8')` + `valorNumerico` = 1.8; `'abc'`, `''`, `'0'`, `'-1'` → null; `femeas.rc = '101'` → null e `machos.rc='55,8'` → 55.8; `'1.250'` em `custos.custo_arroba` → 1.25; valores de fêmeas nunca aparecem em chave de machos; `limpar` → `ESTADO_INICIAL` sem aliasing (mutar o resultado não altera `ESTADO_INICIAL`); reducer não muta a entrada (congelar profundamente); ida e volta `salvarEstado/carregarEstado`; `carregarEstado` com `getItem` que lança, `'{'`, `'null'`, `'[]'`, `'42'`, `{"ufs":["XX","GO"],"valores":{"__proto__":"1","machos.gmd":7,"machos.eb":"140"}}` → só `GO` e `machos.eb`; `salvarEstado` com `setItem` que lança não lança.
- [ ] **Step 3: Rodar** e ver falhar.
- [ ] **Step 4: Implementar** `campos.ts` e `pagina.ts` conforme as interfaces.
- [ ] **Step 5: Rodar** `npm test` e `npm run typecheck`; passam.
- [ ] **Step 6: Commit** `feat: estado da página única e definição dos campos`.

---

### Task 2: Cópia do HTML do cliente, extração dos dados e conferência

**Files:**
- Create: `scripts/extrair-html.mts`, `src/data/relatorio/figuras.json` (gerado), `tests/fixtures/html-textos.json` (gerado), `tests/extracao.test.ts`, `src/data/relatorio/tipos.ts`
- Existing: `docs/fonte/confina-brasil-2026-em-graficos.html` (somente leitura; commitado junto com este plano)

**Interfaces:**
- Consumes: `jsdom` (já dependência de teste), `base2026`.
- Produces (`src/data/relatorio/tipos.ts`): `type Motor = 'bars'|'groups'|'stack'|'line'|'donut'|'ranges'|'spans'|'custom'`; `interface ChamadaMotor { motor: Motor; args: unknown[] }`; `interface FiguraBruta { capitulo: string /* id do capítulo no HTML: indices, iep, custos, manejo, reposicao, venda, gestao, nutricao, sanidade, infra, pessoas */; fig: string /* "Figura 34" */; titulo: string; nota: string | null; chamadas: ChamadaMotor[] }`; `interface CapituloBruto { id: string; titulo: string; abertura: string }`; `interface DadosBrutos { capitulos: CapituloBruto[]; figuras: FiguraBruta[]; D: Record<string, unknown> /* as tabelas D.* do HTML: giros, raio, vias, frig, ..., st, geral, lot */ }`. `figuras.json` tem o formato `DadosBrutos`.
- O script roda o `<script>` do HTML dentro do jsdom (sem rede; `localStorage` simulado), com um patch textual que (a) registra a chamada (nome do motor + argumentos) na entrada de cada motor (`bars`, `groups`, `stack`, `line`, `donut`, `ranges`, `spans`) e (b) expõe `K`, `CH` e `D` num objeto `window.__API` no fim do bloco. Para cada `K[i]` chama `chart()` com estados `[]` e `me = {}` e grava as chamadas; cartões cujo gráfico monta HTML à mão (sem motor: "Para entender", matriz do IEP, cartões `grp3`, botões águas/seca) ficam com `motor: 'custom'` e `args` = o HTML do gráfico em texto (a ser portado à mão nas tasks 10–12).
- Textos de conclusão: o script também grava `tests/fixtures/html-textos.json`: para as seleções `[]`, `['GO']`, `['GO','TO','MT']`, `['AC','RJ']` e com `me` vazio **e** com todos os campos preenchidos com os placeholders do HTML (linhas 252–255), o texto simples (sem tags) de `tk()` de cada cartão, mais o texto simples do gráfico renderizado. Esses arquivos servem de gabarito de paridade nas tasks 6 e 8–12.

- [ ] **Step 1: Escrever `tests/extracao.test.ts`**: (a) `figuras.json` contém os 11 capítulos na ordem do HTML e 64 figuras (contagem por capítulo: indices 8, iep 4, custos 3, manejo 4, reposicao 7, venda 4, gestao 4, nutricao 12, sanidade 6, infra 8, pessoas 4); (b) toda figura tem `fig`, `titulo` e ao menos uma chamada; (c) **reexecutar a extração em memória produz exatamente `figuras.json` e `html-textos.json` versionados** (os arquivos nunca ficam desatualizados em relação ao HTML); (d) **o quadro por estado `D.st` (machos) tem as mesmas 136 células de `base2026`** (`estados.machos`, `valor` e `amostraReduzida` ← asterisco) e `D.geral` bate com `mediaGeralEstados.machos`; (e) as faixas do capítulo `indices` (mín/mediana/média/máx de peso de entrada, saída, dias, CMS, GMD, GMC, CA, EB, RC) e as de custos (`nutricional`, `operacional`, `diária` com média 14,44 etc.) são iguais às de `estatisticaDaAmostra(base2026, 'machos'|'custos', id)`.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** `scripts/extrair-html.mts` (`npm run extrair-html`, com opção `--conferir` que só compara e falha se houver diferença) e gerar os dois JSON; `tipos.ts` com as interfaces.
- [ ] **Step 4: Rodar** `npm test`, `npm run typecheck`, `npm run extrair-html -- --conferir`; passam.
- [ ] **Step 5: Commit** `feat: extração dos dados do HTML do cliente com conferência`.

---

### Task 3: Motor de gráficos I — barras e barras agrupadas

**Files:**
- Create: `src/components/graficos/Barras.tsx`, `src/components/graficos/Grupos.tsx`, `src/components/graficos/Legenda.tsx`, `src/lib/graficos.ts`, `tests/barras.test.tsx`, `tests/grupos.test.tsx`
- Modify: `src/index.css` (tokens `--cor-destaque-estado`, `--cor-voce`, séries `--cor-serie-0..4`, trilha), `tests/contraste.test.ts`

**Interfaces:**
- Produces: `interface ItemBarra { rotulo: string; valor: number; uf?: string; serie?: number; voce?: boolean; destaque?: boolean }`; `Barras({ itens, ufsDestaque, unidade, casas, prefixo?, media?: { valor: number; rotulo: string }, larguraRotulo?: string, max?: number, ordenar?: 1 | -1, valorProdutor?: number | null, rotuloProdutor?: string }`; `interface ItemGrupo { rotulo: string; uf?: string; valores: (number | null)[]; destaque?: boolean }`; `Grupos({ itens, series: string[], classes?: number[], ufsDestaque, unidade, casas, max?, larguraRotulo? })`; `Legenda({ series: string[]; classes?: number[] })`; `ufDoRotulo(r: string): string` (remove `*`); `ehDestaque(uf: string|undefined, ufs: string[])`; `larguraBarra(v: number, max: number): number` (fração 0–1 limitada).
- Regras (iguais ao HTML, linhas 261–280 do arquivo do cliente): barra do estado selecionado e rótulo em `--cor-destaque-estado`; barra "Você" em `--cor-voce` inserida na ordem quando `valorProdutor != null` (depois dos iguais); linha tracejada vertical da média; asterisco do rótulo (`RO*`) preservado e legenda "* Estados com amostra reduzida: leia como indicativo."; valor impresso com `formatarNumero(valor, casas)` + unidade; cada barra é `role="img"` com `aria-label` "Rótulo: valor unidade" (e "selecionado" quando em destaque); animação só com `prefers-reduced-motion` respeitado (sem animação por padrão nesta task).

- [ ] **Step 1: Escrever os testes**: `Barras` com `D.giros` real do HTML (`figuras.json`, figura 34): `RO*` primeira, valor "2,6"; com `ufsDestaque=['GO']` só a barra GO tem a marca de destaque (atributo `data-destaque`); `valorProdutor=2.0` insere "Sua propriedade"/`rotuloProdutor` entre 2,1 e 1,9 e depois dos iguais; `null` não insere; média desenha a linha na posição `larguraBarra(2.1, max)`; `larguraBarra(5, 4)=1`, `larguraBarra(-1,4)=0`, `larguraBarra(NaN,4)=0`; `Grupos` com 2 séries e valor `null` não desenha barra; `ufDoRotulo('RO*')==='RO'`; contraste: `--cor-destaque-estado` ≥ 3 sobre `--cor-grafico` e ≥ 4,5 como texto; `--cor-voce` ≥ 3.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** os componentes e tokens (barras em CSS/flex dentro de `.area-clara`; sem SVG obrigatório).
- [ ] **Step 4: Rodar** `npm test`; passam. Capturas locais com `scripts/capturas.mjs` (cena nova `graficos`) em 360/768/1280 sem rolagem horizontal.
- [ ] **Step 5: Commit** `feat: motor de gráficos de barras e barras agrupadas`.

---

### Task 4: Motor de gráficos II — empilhado, linha e rosca

**Files:**
- Create: `src/components/graficos/Empilhado.tsx`, `src/components/graficos/Linha.tsx`, `src/components/graficos/Rosca.tsx`, `tests/empilhado.test.tsx`, `tests/linha.test.tsx`, `tests/rosca.test.tsx`

**Interfaces:**
- Consumes: `Legenda`, `ehDestaque`, `formatarNumero`, tokens da Task 3.
- Produces: `interface LinhaEmpilhada { rotulo: string; uf?: string; valores: number[]; destaque?: boolean; voce?: boolean }`; `Empilhado({ linhas, series, classes?, ufsDestaque, minimoRotulo?: number, casas?: number, prefixo?: string, absoluto?: number, detalhe?: 'todos'|'destaque'|'nenhum', larguraRotulo? })`; `Linha({ eixoX: string[], series: { nome: string; classe: number; valores: number[]; abaixo?: boolean }[], min: number, max: number, casas: number, unidade?: string, descricao: string })` (SVG com `role="img"` e `aria-label`=`descricao`, grade de 5 linhas, pontos rotulados); `Rosca({ partes: { rotulo: string; valor: number; classe: number }[] })` (SVG; lista ao lado com `%`).
- Regras: segmentos proporcionais ao valor (`flex: valor`), rótulo dentro do segmento só se ≥ `minimoRotulo` (padrão 13%); detalhe textual dos segmentos para a linha em destaque (e "Você"); rosca soma 100% da lista mesmo se os valores não somam (usa o total); sem distinção só por cor: cada fatia tem o rótulo e o percentual na lista; `Linha` com um ponto não divide por zero.

- [ ] **Step 1: Escrever os testes** com dados reais de `figuras.json` (figura 36 vias de reposição empilhada: `RJ*` 0/100/0; figura 58 GMD por edição; figura 48 rosca 82,5/17,5): destaque só no estado selecionado; segmento de 0 não aparece; rótulo curto some abaixo do mínimo mas o `aria-label` mantém; `Linha` com 1 ponto não lança; rosca com valores `[82.5, 17.5]` mostra "82,5%" e "17,5%"; `aria-label` da linha contém a descrição.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** os três componentes.
- [ ] **Step 4: Rodar** `npm test`; passam; capturas da cena `graficos` em 360/768/1280.
- [ ] **Step 5: Commit** `feat: gráficos empilhado, de linha e rosca`.

---

### Task 5: Réguas (mínimo, mediana, média, você) e frase de comparação

**Files:**
- Create: `src/components/graficos/Regua.tsx`, `src/components/graficos/Faixas.tsx`, `src/components/FraseVoce.tsx`, `src/lib/regua.ts`, `tests/regua.test.ts`, `tests/regua.test.tsx`, `tests/frase-voce.test.tsx`
- Modify: `src/lib/comparacao.ts` (acrescentar `diferencaPercentual`), `tests/comparacao.test.ts`, `.superpowers/sdd/2026-12-15-ferramenta-benchmarking/ui-checklist.md` (itens da régua e do destaque de estado)

**Interfaces:**
- Consumes: `Estatistica`, `compararComAmostra`, `relacionar`, `Selo`, `formatarNumero`.
- Produces: `diferencaPercentual(valor: number, media: number): number` (`(valor−media)/media×100`, arredondado a inteiro **na exibição**, media 0 → `NaN` tratado como ausente); `formatarDiferenca(valor, media): string | null` (`"+6%"`, `"−7%"` com U+2212, `null` quando a relação com a média é "na média" pela tolerância ou a média é nula/0); `interface GeometriaRegua { eixoMin: number; eixoMax: number; pos: (x: number) => number /* 0–100 */; rotulos: { chave: 'min'|'mediana'|'max'|'media'|'voce'; texto: string; pos: number; linha: 1|2 }[] }`; `montarRegua(est: Estatistica, casas: number, voce: number | null): GeometriaRegua`; `Regua({ nome, unidade, casas, estatistica, voce, destaqueFora? })`; `Faixas({ linhas: {rotulo: string; min: number; media: number; max: number}[]; unidade, casas, voce?: number|null })` (faixa mín–máx por linha com ponto da média e traço do "você"); `FraseVoce({ indicador, valor, estatistica })` → "Você: **1,70 kg/cab./dia** · acima da média (+6%) · [Selo] · **Melhor que a mediana e a média** — Melhor que pelo menos metade das propriedades da amostra".
- Regras da régua: o eixo é `[mín, máx]` da amostra com 4% de folga e **se estica** para incluir `voce` (acima do máximo ou abaixo do mínimo) — sem mensagem de erro; o rótulo de mín/máx no lado em que o produtor saiu recebe contorno (como `.flag` do HTML) e o texto vira "máx. 455,2" normal; rótulos `mín.`/`mediana`/`máx.` na linha 1, e quando a posição de `média` e `mediana` ficam a menos de 14% de largura uma da outra (inclui média = mediana e média < mediana) o rótulo de `média` vai para a linha 2 e o de `você` para a linha 2 se colidir com qualquer outro; nenhum rótulo passa das bordas (`pos` limitado a 6–94 com `text-align` adequado). `média` nula → sem círculo. `FraseVoce` não aparece sem valor; "acima/abaixo da média" usa `relacionar(valor, média, casas)` (na tolerância → "na média" sem percentual); indicadores neutros: sem selo e sem "favorável".

- [ ] **Step 1: Escrever os testes**: `diferencaPercentual(1.7, 1.6)` ≈ 6,25 → `formatarDiferenca` `"+6%"`; `formatarDiferenca(100,107.9)` `"−7%"`; GMD `1.6` vs média `1.6` → `null`; `montarRegua` com GMD machos (mín 1,3; mediana 1,6; média 1,6; máx 2,2): média e mediana na mesma posição → `média` na linha 2; EB fêmeas (média 173,8 < mediana 174,0): rótulos sem sobreposição; `voce = 3.0` (> máx 2,2): `eixoMax ≥ 3.0`, rótulo `voce` presente e `pos ≤ 94`; `voce = 1.0` (< mín): `eixoMin ≤ 1.0`; `voce = null` sem rótulo; testes de componente: sem `role="alert"`/`"status"` com valor fora da amostra e **nenhum texto contendo "Confira" ou "digitação"**; `FraseVoce` para GMD machos `1,7`: contém "acima da média (+6%)", "Favorável", "Melhor que a mediana e a média" e "Melhor que pelo menos metade das propriedades da amostra"; para peso de entrada `400`: "Sem julgamento", sem "favorável"; `Faixas` desenha o traço de "você" na posição esperada.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** `regua.ts` (geometria pura), `Regua`, `Faixas`, `FraseVoce`, `diferencaPercentual`/`formatarDiferenca`.
- [ ] **Step 4: Rodar** `npm test`; passam; capturas da cena `graficos` (réguas de machos e fêmeas, produtor dentro, acima e abaixo da amostra) em 360/768/1280; olhar as imagens.
- [ ] **Step 5: Commit** `feat: réguas de comparação e frase de posição do produtor`.

---

### Task 6: Conclusões em texto, cartão de figura e renderizador de figuras

**Files:**
- Create: `src/components/CartaoFigura.tsx`, `src/lib/textos.ts`, `src/components/figuras/Renderizador.tsx`, `src/lib/selecao.ts`, `tests/textos.test.ts`, `tests/renderizador.test.tsx`, `tests/paridade-base.test.ts`

**Interfaces:**
- Consumes: `FiguraBruta`, `DadosBrutos`, os gráficos das Tasks 3–5, `EstadoPagina`, `valorNumerico`, `formatarNumero`, `tests/fixtures/html-textos.json`.
- Produces: `interface ContextoFigura { ufs: string[]; valor: (chave: string) => number | null; D: DadosBrutos['D'] }`; `interface FiguraDef { capitulo: string; fig: string; titulo: string; nota?: string; conclusao: (c: ContextoFigura) => ReactNode; grafico: (c: ContextoFigura) => ReactNode }`; `listaPt(a: string[]): string` ("A, B e C"); `Destaque({children})` (span em `--cor-destaque-estado`, negrito); `porEstado(arr: readonly (readonly [string, ...unknown[]])[], ufs: string[], f: (uf: string, linha) => ReactNode, nenhum?: ReactNode): ReactNode` (reproduz `perUF` do HTML: sem seleção → `nenhum ?? ''`; seleção sem nenhuma linha → " **GO e TO** não aparecem neste recorte."; senão as frases separadas por espaço); `CartaoFigura({ fig, titulo, conclusao, children, nota })` (`<article>` com `aria-labelledby`, h3 e fonte "Fonte: Confina Brasil / elaborado por Scot Consultoria.", mais a nota); `Renderizador({ figura: FiguraDef, ctx })`; `figurasDoCapitulo(id: string): FiguraDef[]`(registro preenchido pelas Tasks 8–12; começa vazio).
- Nesta task: porta o padrão de texto dinâmico e prova a paridade com **um capítulo de amostra** (`manejo`, figuras 27, 28, 32, 34 do HTML) escrevendo as 4 `FiguraDef` correspondentes (dados vindos de `figuras.json`, sem digitar números à mão).

- [ ] **Step 1: Escrever os testes**: `listaPt(['GO'])`="GO", `listaPt(['GO','TO'])`="GO e TO", três → "GO, TO e MT"; `porEstado` nos três casos de seleção; **paridade**: para cada seleção do gabarito (`[]`, `['GO']`, `['GO','TO','MT']`, `['AC','RJ']`), o texto simples de `conclusao()` das 4 figuras de `manejo` é idêntico ao `tk` do gabarito, e o texto do gráfico (rótulos e valores) idêntico ao do gabarito para o gráfico correspondente (comparação após normalizar espaços); `CartaoFigura` renderiza `article` com h3 e a fonte; figura que lança erro mostra "Não foi possível desenhar este gráfico." sem derrubar a página (como o HTML).
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** `textos.ts`, `CartaoFigura`, `Renderizador` (error boundary por figura) e as 4 figuras de amostra.
- [ ] **Step 4: Rodar** `npm test`; passam.
- [ ] **Step 5: Commit** `feat: cartão de figura, textos dinâmicos por estado e primeiro capítulo de paridade`.

---

### Task 7: Casca da página — cabeçalho, barra fixa, “Comece por você” e rolagem por capítulos

**Files:**
- Create: `src/components/BarraTopo.tsx`, `src/components/ComeceVoce.tsx`, `src/components/BotoesEstados.tsx`, `src/components/CampoNumero.tsx`, `src/components/Capitulo.tsx`, `src/lib/capitulos.ts`, `tests/barra-topo.test.tsx`, `tests/comece-voce.test.tsx`, `tests/app-pagina.test.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`, `src/index.css`, `scripts/capturas.mjs`, `.superpowers/sdd/2026-12-15-ferramenta-benchmarking/ui-checklist.md`
- Delete: `src/state/formulario.ts`, `src/components/{Etapas,Passo1Categorias,Passo2Indicadores,Passo3Resumo,EmConstrucao,OpcaoRadio,Campo}.tsx`, `src/lib/etapaMaxima.ts` e os testes correspondentes (`etapas`, `passo1`, `passo2`, `passo3`, `formulario`, `etapa-maxima`, `campo`, `app` antigos). Aproveitar de `Campo.tsx` apenas a lógica de eco/dica (vira `CampoNumero`) e de `ComecarDeNovo.tsx` o fluxo de duas etapas.

**Interfaces:**
- Consumes: `EstadoPagina`, `reduzir`, `carregarEstado`, `salvarEstado`, `CAMPOS`, `UFS`, `Cabecalho`, `Selo`, `figurasDoCapitulo`.
- Produces: `CAPITULOS: { id: string; titulo: string; abertura: string }[]` (os 11, na ordem do HTML; títulos e aberturas copiados de `figuras.json`); `BarraTopo({ capitulos, ativo, ufs, aoIrParaMeusDados })` (`<nav aria-label="Temas">` fixa no topo com botões-âncora, o capítulo atual marcado com `aria-current="true"`, e o botão "Meus dados" / "Estados: GO, TO" no fim); `BotoesEstados({ ufs, aoAlternar })` (17 botões `aria-pressed`, nome completo em `title` e `aria-label`); `CampoNumero({ campo: CampoDef, valor: string, aoMudar })` (rótulo, unidade, ajuda, `inputMode="decimal"`, eco "Entendi: …" e a dica do `1.250`, **sem aviso de faixa**; altura reservada para a mensagem para não saltar); `ComeceVoce({ estado, despachar })` (seções "1. Estados", "2. Seus índices": subgrupos **Machos**, **Fêmeas** (logo abaixo, mesma tela), **Custos da operação** (+ pergunta de depreciação Sim/Não/Não sei), **Operação e outros**; botões "Ver meus índices técnicos" (rola até o primeiro capítulo) e "Limpar meus dados" com confirmação em duas etapas); `Capitulo({ id })` (`<section id>` com `h2`, abertura e as figuras de `figurasDoCapitulo(id)`; capítulo sem figuras registradas mostra "Em preparação" **apenas durante o desenvolvimento** — o teste da Task 12 garante que nenhum capítulo fique assim).
- `App`: `useReducer` + persistência segura (acesso a `sessionStorage` dentro de try/catch); h1 único; capítulo ativo por `IntersectionObserver` (margem `-45% 0 -50% 0`) com fallback quando indisponível; âncoras `#indices`, `#custos`…; foco e rolagem suave respeitando `prefers-reduced-motion`.

- [ ] **Step 1: Escrever os testes**: `BotoesEstados` — 17 botões, clicar alterna e o botão da barra passa a "Estados: GO, TO"; `ComeceVoce` — **ordem no DOM**: Machos antes de Fêmeas antes de Custos antes de Operação; fêmeas visíveis sem clicar em nada; digitar em `femeas.gmd` não altera `machos.gmd`; "Limpar meus dados" só apaga após confirmar (e Cancelar mantém); digitar `1.250` em `custos.custo_arroba` mostra a dica exata; digitar `99999` ou `0,01` em GMD **não mostra nenhum alerta/status de faixa**; `BarraTopo` — 11 botões na ordem do HTML, `aria-current` no ativo; `App` — um `h1`, sessionStorage que lança não quebra, estado salvo é restaurado, digitar grava, nenhum texto "Etapa"/"Continuar" restante, nenhum `Passo`.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** os componentes e remover os arquivos listados; atualizar `tema.test.ts`/`contraste.test.ts` se algum token mudar; ampliar `scripts/capturas.mjs` com as cenas `topo` (vazio), `preenchido` (todos os campos) em 360/768/1280, falhando se houver rolagem horizontal ou alvo de toque < 44 px.
- [ ] **Step 4: Rodar** `npm test`, `npm run typecheck`, `npm run build && npm run verificar-dist && node scripts/capturas.mjs`; olhar as capturas.
- [ ] **Step 5: Commit** `feat: página única com barra de temas, estados e campos do produtor`.

---

### Task 8: Capítulos “Índices técnicos” e “Custos” (dados oficiais do 3.6, machos e fêmeas)

**Files:**
- Create: `src/data/relatorio/figuras-indices.tsx`, `src/data/relatorio/figuras-custos.tsx`, `tests/capitulo-indices.test.tsx`, `tests/capitulo-custos.test.tsx`
- Modify: `src/data/relatorio/registro.ts` (registrar os capítulos), `scripts/conferir-dados.ts` (nada a mudar se os dados já vêm de `base2026`)

**Interfaces:**
- Consumes: Tasks 3–7; `estatisticaDaAmostra`, `mediasEstaduais`, `mediaGeralEstados`, `montarBarras`, `compararComAmostra`, `Regua`, `FraseVoce`, `NotaDepreciacao`, `base2026.depreciacao`.
- Produces: figuras registradas em `figurasDoCapitulo('indices')` e `('custos')` na ordem do HTML (`ORD` do HTML: Tabela 18, Tabela 20, Para entender, Tabela por estado, Tabela 38, Figura 58, Figura 59, Figura 56) e as 3 figuras de custos, na ordem em que o HTML as declara.
- **Fontes dos números**: réguas e médias por estado **vêm de `base2026`** (conferido contra o relatório), nunca do HTML; os pontos históricos (Figs 58–59) e as demais figuras do capítulo vêm de `figuras.json`. As réguas de **machos e fêmeas** aparecem em blocos separados ("Machos" e "Fêmeas"), cada um com seus 9 indicadores; custos num bloco único. Cada indicador com valor digitado mostra `FraseVoce` sob a régua. O quadro por estado ("Tabela por estado"/Figuras de médias por estado) usa `montarBarras` com a barra "Você" e os estados selecionados em destaque, com seletor de indicador (botões) e grupo (machos/fêmeas). A nota de depreciação (2,35 × 1,82) aparece no card de custo operacional com a resposta do produtor em negrito.

- [ ] **Step 1: Escrever os testes** (paridade e fatos): para as seleções do gabarito e para `me` vazio, o texto de conclusão e os valores das figuras de `indices` e `custos` iguais ao gabarito do HTML nos pontos em que o HTML traz machos; régua do GMD machos com valor 1,7 → frase com "+6%"; régua de EB fêmeas com 180 → "Desfavorável" e rótulos sem sobreposição; régua com valor fora da amostra sem nenhum alerta; barras por estado de machos EB: três primeiras PA, RO, MT e `PR` em "não aparece neste recorte" quando selecionado; fêmeas `rc`: `ES*` com asterisco; custos `diaria`: média geral 14,67 rotulada "Média geral desta tabela", e régua da diária usa 14,44 (as duas médias declaradas, como no desenho aprovado); fêmeas e machos nunca aparecem no mesmo gráfico; capítulo sem valores do produtor não mostra "Você".
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** as figuras dos dois capítulos e registrá-las.
- [ ] **Step 4: Rodar** `npm test`, `npm run conferir-dados`, `npm run typecheck`, build + `verificar-dist` + capturas (cena `indices` com machos e fêmeas preenchidos, seleção GO e TO); olhar 360/768/1280.
- [ ] **Step 5: Commit** `feat: capítulos de índices técnicos e custos com machos e fêmeas`.

---

### Task 9: Ponto de parada — prévia privada 2 para o cliente

**Files:**
- Nenhum arquivo de código novo.

- [ ] **Step 1: Verificar tudo**: `npm test && npm run typecheck && npm run conferir-dados && npm run extrair-html -- --conferir && npm run build && npm run verificar-dist` sem erros.
- [ ] **Step 2: Publicar a prévia privada** (guia `pages` do servidor de artefatos, publicar de arquivos; copiar `dist/` para a pasta temporária e acrescentar `<meta name="claude:search">`), conferir no visualizador e nas capturas; capítulos ainda não portados mostram "Em preparação".
- [ ] **Step 3: Parar e pedir a validação do cliente** (link + o que olhar: barra de temas, estados em destaque, fêmeas abaixo dos machos, régua, frase "acima da média (+6%)", valor fora da amostra). **Não iniciar a Task 10 antes da resposta.** Registrar ajustes como correções nas Tasks 3–8.

---

### Task 10: Capítulos “Manejo do lote”, “Reposição” e “Venda e mercado”

**Files:**
- Create: `src/data/relatorio/figuras-manejo.tsx`, `figuras-reposicao.tsx`, `figuras-venda.tsx`, `tests/capitulos-manejo-venda.test.tsx`
- Modify: `src/data/relatorio/registro.ts`

**Interfaces:**
- Consumes: Tasks 3–6; campos `extras.giros`, `extras.raio`, `extras.capacidade` (barras "Você" nas figuras 34, 39 e 40 com `valorProdutor`; destaque da faixa de porte da Figura 40 pela capacidade).
- Produces: as 4 + 7 + 4 figuras desses capítulos (as 4 de `manejo` já existem da Task 6 — completar o capítulo) com **dados lidos de `figuras.json`** (nada digitado à mão) e conclusões portadas como funções com `porEstado`. Os cartões sem motor (`custom`) do HTML (botões, matrizes etc.) são recriados à mão como componentes.
- **Não portar** o cálculo "esperado para a sua capacidade" (regressão) da Figura 40: a figura mostra as barras por porte e destaca a faixa da capacidade informada, sem estimativa.

- [ ] **Step 1: Escrever os testes**: para cada figura, paridade com o gabarito (texto de conclusão e valores do gráfico) nas 4 seleções; figura 34 com `giros=2,0` insere a barra "Você" entre 2,1 e 1,9; `raio` idem na Figura 39; Figura 40 destaca "2 a 5 mil" quando `capacidade=3000` e **não contém** a palavra "esperado"; nenhum cartão exibe erro; Fig. 36 (vias) e 47 (frigoríficos) com `*` e legenda de amostra reduzida.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** e registrar as figuras.
- [ ] **Step 4: Rodar** `npm test`, `npm run typecheck`, `npm run extrair-html -- --conferir`; capturas dos três capítulos em 360/768/1280.
- [ ] **Step 5: Commit** `feat: capítulos de manejo, reposição e venda`.

---

### Task 11: Capítulos “Gestão e tecnologia” e “Nutrição”

**Files:**
- Create: `src/data/relatorio/figuras-gestao.tsx`, `figuras-nutricao.tsx`, `tests/capitulos-gestao-nutricao.test.tsx`
- Modify: `src/data/relatorio/registro.ts`

**Interfaces:**
- Consumes: Tasks 3–6; campo `extras.volumoso` (barra "Você" na figura por estado do volumoso, se o HTML a usar — seguir as chamadas de `figuras.json` com `meKey`).
- Produces: 4 + 12 figuras, mesmas regras da Task 10 (dados de `figuras.json`, conclusões portadas com paridade, cartões `custom` recriados).

- [ ] **Step 1: Escrever os testes**: paridade (4 seleções); figura 54 (automação do trato por estado) com seleção `['PR']`; figuras de ingredientes/aditivos com estados selecionados em destaque; `volumoso=17,2` coloca "Você" na posição certa quando a figura usa; nenhum cartão com erro.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** e registrar.
- [ ] **Step 4: Rodar** `npm test`, `npm run typecheck`, `npm run extrair-html -- --conferir`; capturas em 360/768/1280.
- [ ] **Step 5: Commit** `feat: capítulos de gestão e nutrição`.

---

### Task 12: Capítulos “Sanidade”, “Infraestrutura”, “Pessoas” e “IEP”

**Files:**
- Create: `src/data/relatorio/figuras-sanidade.tsx`, `figuras-infra.tsx`, `figuras-pessoas.tsx`, `figuras-iep.tsx`, `tests/capitulos-final.test.tsx`
- Modify: `src/data/relatorio/registro.ts`

**Interfaces:**
- Consumes: Tasks 3–6; campos `extras.mortalidade` (régua por estado/tipo na figura de mortalidade), `extras.colaboradores`, `extras.capacidade`, `extras.tratos` (destaque de faixa e "Você" nas figuras do HTML que usam esses campos (conferir `meKey` em `figuras.json`)).
- Produces: 6 + 8 + 4 + 4 figuras. **IEP**: entram as Tabelas 24–28 como publicadas (grupos de eficiência, custo por grupo, matriz) **sem** o enquadramento "você está no grupo X" (que dependia de percentual estimado) e sem cálculo de IEP do produtor; o capítulo mostra uma nota "A posição do seu confinamento nos grupos do IEP não é calculada aqui." A Figura de espaço por animal (águas/seca) mantém os botões Águas/Seca (`aria-pressed`).
- Ao fim, **nenhum capítulo fica "Em preparação"**.

- [ ] **Step 1: Escrever os testes**: paridade (4 seleções) das figuras desses capítulos; IEP sem a palavra "você" nos cartões e com a nota acima; botões Águas/Seca alternam o gráfico; mortalidade com `0,43` posiciona "Você"; capítulo `pessoas`: faixa de porte destacada por `capacidade`, "Você tem N cabeças por colaborador" só com os dois campos; **teste global**: os 11 capítulos têm todas as 64 figuras registradas e nenhum mostra "Em preparação" nem "Não foi possível desenhar" em nenhuma das 4 seleções com e sem números do produtor.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** e registrar.
- [ ] **Step 4: Rodar** `npm test`, `npm run typecheck`, `npm run extrair-html -- --conferir`; capturas em 360/768/1280.
- [ ] **Step 5: Commit** `feat: capítulos de sanidade, infraestrutura, pessoas e IEP`.

---

### Task 13: Entrega para a TI e verificação final

**Files:**
- Create: `GUIA-TI.md`, `README.md` (se ainda não existir; senão modificar)
- Modify: `scripts/verificar-dist.mjs` (endurecimentos pendentes da Task 1 do plano anterior: host da lista de permissões por URL analisada, só o banner `/*! */` inicial, regex de URL sem diferenciar maiúsculas e `//host`, teste automático do verificador), `tsconfig.json`/`vitest.config.ts` conforme o ledger

**Interfaces:**
- Produz: `GUIA-TI.md` em português simples: como gerar (`npm ci && npm run build`), o que publicar (pasta `dist/`), como incorporar no WordPress/Hostinger (subpasta + `iframe` ou link), o que verificar (`npm run verificar-dist`), como atualizar os dados (`extrair-html`, `conferir-dados`), **aviso de integridade dos dados** (só o tópico 3.6 foi conferido contra o relatório oficial; os demais capítulos reproduzem o HTML do cliente) e política de privacidade (dados só no navegador, `sessionStorage`).

- [ ] **Step 1: Escrever/atualizar os testes** do `verificar-dist` (adulterar `dist` com URL externa → falha; `//cdn.exemplo.com/x.js` → falha; banner do Tailwind → passa).
- [ ] **Step 2: Implementar** os endurecimentos e os documentos.
- [ ] **Step 3: Verificação final**: `npm test && npm run typecheck && npm run conferir-dados && npm run extrair-html -- --conferir && npm run build && npm run verificar-dist && node scripts/capturas.mjs`; abrir as capturas; testar o `dist/` servido de uma subpasta (`vite preview --base ./` ou servidor estático) e em modo `file://` quando possível.
- [ ] **Step 4: Prévia final privada** (como na Task 9) e pedir a validação final do cliente.
- [ ] **Step 5: Commit** `docs: guia para a TI, endurecimento do verificador e verificação final`.

Depois: `superpowers:finishing-a-development-branch` (o `push` da branch só com a autorização do cliente; sem PR sem pedido).

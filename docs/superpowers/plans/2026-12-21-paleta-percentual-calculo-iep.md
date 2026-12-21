# Paleta nova, comparação percentual, cálculo opcional e posição no IEP — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplicar a paleta verde/dourado com o "Você" em destaque dourado; trocar o selo Favorável/Desfavorável pela diferença percentual explícita contra a média; oferecer, de forma opcional, o cálculo automático dos indicadores zootécnicos que têm fórmula segura; e mostrar a posição do produtor no IEP (custo por @, eficiência biológica e GMC) sem inventar cortes.

**Architecture:** Tudo continua numa página única. A paleta muda só em `src/index.css` (tokens). A comparação percentual substitui o selo dentro de `FraseVoce` (funil único das réguas e da Tabela 18). O cálculo automático é uma biblioteca pura (`src/lib/derivados.ts`) ligada ao funil único `ctx.valor` em `src/lib/selecao.ts`, com um campo novo no estado (`calcularAuto`, opcional, só no navegador). A posição no IEP é um componente novo (`PosicaoIEP`) dentro do capítulo do IEP que lê as estatísticas já conferidas (`base2026`) e as médias dos três grupos da Tabela 24.

**Tech Stack:** React + TypeScript (strict) + Vite + Tailwind v4 + Vitest (jsdom). Sem dependências novas.

**Spec:** decisões do cliente de 2026-12-21 (mensagem "Gostei da direção da prévia…"), registradas na seção "Decisões do cliente" abaixo; base: `docs/superpowers/plans/2026-12-21-primeira-previa-temas.md`.

## Decisões do cliente (2026-12-21, vinculantes; substituem regras anteriores do CLAUDE.md onde indicado)

1. **Paleta** de referência: verde `#284e3c`, verde `#1f4836`, dourado `#d39136`, dourado `#c1802a`, branco `#ffffff`, preto livre; outras tonalidades em harmonia. Aparência profissional, limpa, organizada. **Substitui a "Linha A" (creme + verde-petróleo).** O "Você" tem destaque forte, em dourado, diferente da média e das referências.
2. **Comparação percentual**: `variação = (valor / média − 1) × 100`. Mostrar "N% acima da média", "N% abaixo da média" ou "Igual à média", ao lado do valor do produtor. O cliente **autoriza explicitamente** que a plataforma faça essa conta (isto confirma e amplia a exceção que o CLAUDE.md já tinha). **Substitui** Favorável / Intermediário / Desfavorável / Sem julgamento. Acima ou abaixo da média **não** vira classificação de desempenho.
3. **Cálculo automático opcional** dos indicadores zootécnicos: caixa de seleção facultativa. Só calcula com fórmula tecnicamente válida e compatível com o Confina Brasil e com **todos** os dados necessários preenchidos; sem dados, deixa vazio, sem insistir. Valor informado e valor calculado devem ser distinguíveis. **Substitui** a regra "nenhum cálculo automático dos indicadores dele" (somente para o que este plano permite).
4. **Posição no IEP**, indicador por indicador (custo por @ produzida, eficiência biológica, GMC): valor do produtor, média, diferença percentual e posição na distribuição **só quando os dados permitirem**; "Você" com o mesmo destaque. Não confundir média com posição. Não inventar percentis, posições ou faixas. **Substitui** a regra "Nunca enquadrar o produtor nos grupos do IEP" **apenas** nos limites do item "Posição no IEP — o que os dados permitem" abaixo.
5. Mantidos: plataforma única; resultados são a base; dados próprios opcionais; sem Score de Infraestrutura ou nota composta; sem n nos gráficos; 5 temas expansíveis; busca; sem push, PR, merge ou publicação definitiva (só prévia privada nova); branch `claude/hopeful-ride-egvgq1`; `claude/ferramenta-benchmarking` intacta.

## Mapa das fórmulas (levantamento)

Variáveis, por sexo (machos e fêmeas **nunca** misturados; cada sexo calcula só com os seus campos): PE peso de entrada (kg), PS peso de saída (kg), D dias de cocho, CMS consumo de MS (kg/cab./dia), GMD ganho médio diário (kg PV/cab./dia), GMC ganho de carcaça (kg carcaça/cab./dia), CA conversão alimentar (kg MS/kg PV), EB eficiência biológica (kg MS/@), RC rendimento de carcaça (%). `ARROBA_KG = 15` (arroba de carcaça).

Definições do relatório que sustentam as fórmulas: GMD = "quilos de peso vivo ganhos por animal por dia"; CA = "quilos de matéria seca consumidos para cada quilo de peso vivo ganho"; EB = "quilos de matéria seca consumidos para produzir uma arroba de carcaça" (PDF, p. do Tópico 3.6; `docs/fonte/topico-3.6-…md`).

| Regra | Calcula | Fórmula | Exige (todos válidos, > 0) | Observação |
|---|---|---|---|---|
| R1 | GMD | (PS − PE) / D | PE, PS, D, com PS > PE | identidade do ganho de peso vivo |
| R2 | Dias de cocho | (PS − PE) / GMD | PE, PS, GMD, com PS > PE | a mesma identidade, isolando D |
| R3 | Peso de saída | PE + GMD × D | PE, GMD, D | idem, isolando PS |
| R4 | Peso de entrada | PS − GMD × D | PS, GMD, D, com resultado > 0 | idem, isolando PE |
| R5 | CA | CMS / GMD | CMS, GMD | definição da CA |
| R6 | CMS | CA × GMD | CA, GMD | a mesma definição, isolando CMS |
| R7 | GMD | CMS / CA | CMS, CA | só se R1 não pôde calcular |
| R8 | EB | CMS × 15 / GMC | CMS, GMC | arroba = 15 kg de carcaça; confere com a Tabela 24 (CMS = EB × GMC / 15 dá 10,4, 10,5 e 10,9 kg MS/dia nos três grupos; a média de CMS dos machos é 10,4) |
| R9 | GMC | CMS × 15 / EB | CMS, EB | a mesma fórmula, isolando GMC |
| R10 | CMS | EB × GMC / 15 | EB, GMC | só se R6 não pôde calcular |

Ordem de aplicação (determinística): R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, repetida até nada mudar (no máximo 3 passadas). **O valor digitado nunca é sobrescrito**; só campo vazio recebe valor calculado. Resultado ≤ 0, não finito ou RC fora de [0, 100] não é gravado. O valor calculado é exibido com as casas do indicador (1 casa nos técnicos); a conta interna usa o número sem arredondar.

**Não calculados (sem fórmula segura nos dados e definições do relatório):**
- **GMC a partir de pesos**: depende do critério de rendimento de carcaça na entrada, que o relatório deixa ao critério de cada gestão ("use o mesmo critério que você usa na gestão") e não publica.
- **Rendimento de carcaça**: não há campo de peso de carcaça.
- **Custo por @ produzida, diária, custo nutricional e operacional**: o relatório diz só que o custo por @ "considera os custos nutricional e operacional"; não publica a fórmula nem como a depreciação entra. Seria preciso confirmar com a Scot. **Pendência do cliente**; não entra nesta etapa.
- **Limitação de precisão**: R8–R10 usam o GMC digitado (1 casa no relatório); um GMC de "1,1" que na verdade é 1,06 muda a EB em cerca de 4%. A tela diz que o calculado é tão exato quanto os números digitados.
- As médias da amostra **não** obedecem exatamente às identidades (médias de razões ≠ razão de médias; Tabela 22 por estado: BA 541,4 − 358,6 sobre 109,2 dias dá 1,67, e o relatório traz 1,6), por isso os testes usam casos de um único lote, não médias da amostra.

## Posição no IEP — o que os dados permitem

Dados disponíveis e conferidos: mínimo, média, mediana e máximo de GMC e EB (machos) e custo por @ (única), em `base2026`; as **médias dos três grupos do IEP** (Tabela 24: GMC 1,0 / 1,1 / 1,2; EB 156,5 / 143,0 / 136,2; custo por @ 234,86 / 203,68 / 183,39, grupos baixa / média / alta). O IEP é calculado só com machos.

**Não publicados**: os valores de corte dos grupos do IEP (os terços do índice composto), os cortes dos terços de cada indicador (só as médias por terço, Tabelas 26 e 27), quartis (`q1`/`q3` são `null` na base) e número de propriedades por pergunta. Logo **não é possível dizer** "você está no grupo de eficiência alta", nem calcular percentil. O que é possível, e é factual:
- mostrar o "Você" numa régua de mínimo a máximo, com marcas da média, da mediana e das **médias dos três grupos**;
- escrever a ordem factual: "Entre a média do grupo de eficiência média (143,0) e a do grupo de eficiência alta (136,2)", "Abaixo de todas as médias de grupo", "Acima de todas as médias de grupo" ou "Igual à média do grupo …" (mesma tolerância de meia unidade da última casa);
- sempre com a nota: "O relatório não publica os valores de corte dos grupos do IEP; por isso não dizemos em qual grupo o seu confinamento está."
Fêmeas: sem IEP; o bloco usa só os campos de machos e custos, e diz isso.

## Global Constraints

(Do CLAUDE.md, valem para toda tarefa, exceto onde as Decisões do cliente acima substituem.)
- Português do Brasil em todo texto visível e nos commits. **GMC**, nunca "GCM".
- Valores visuais só em `src/index.css` (`@theme`, tokens `--cor-*` com apelidos `--color-*`). **Nenhum hex, px arbitrário ou nome de fonte em `.tsx`** (`tests/tema.test.ts`). Contraste: texto ≥ 4,5:1, elementos gráficos ≥ 3:1 (`tests/contraste.test.ts` lê o CSS real; **atualize a lista de pares junto com os tokens, sem enfraquecer**). Áreas claras em `.area-clara`. Alvos de toque ≥ 44 px (`min-h-12 min-w-12`). Só Anton 400 e Barlow 400/500/700 (`font-bold`, nunca `font-semibold`).
- Sem `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `fetch`/XHR/WebSocket em `src`. `sessionStorage` sempre em `try/catch`; carregar estado nunca lança. Nenhuma chamada externa (`npm run verificar-dist`).
- Campo vazio ≠ zero. Só bloqueia: não numérico, ≤ 0, rendimento de carcaça > 100%. **Valor fora de [mín, máx] não gera aviso.** "Você" só aparece com valor válido (> 0).
- **Nunca**: "Confira o valor"/"erro de digitação"; percentil estimado; "25% melhores/piores"; "regra de bolso"/regressão de raio por porte; dizer em qual grupo do IEP o produtor está; classificar o desempenho do produtor a partir da diferença percentual.
- Machos e fêmeas nunca misturados. Casas decimais como no relatório (1 técnicos, 2 custos); número digitado aparece como digitado; calculado aparece com as casas do indicador. Sinal de menos U+2212 nos percentuais negativos quando houver sinal.
- Nenhum dado existente é alterado: `benchmarking-2026.json`, `relatorio/figuras.json`, `correcoes-texto.ts`. Novos arquivos de dados só com os números da Tabela 24, conferidos por teste contra `docs/fonte/topico-3.6-…md`.
- Cor nunca sozinha: sentido e origem (digitado/calculado) também por texto e forma.
- Commits pequenos, em português, terminando (depois de linha em branco) com exatamente:
  `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` e `Claude-Session: https://claude.ai/code/session_01HFDiKzn5Lxo8hpdK1T6mai`.
- Cada tarefa termina com `npm test` e `npm run typecheck` verdes. Sem push, PR ou merge.

## Review Focus

1. **Percentual**: valores de borda (média zero/ausente, valor igual à média pela tolerância, diferença que arredonda a 0%, sinal U+2212, indicadores neutros e direcionais recebem a **mesma** frase, sem palavra "melhor/pior/favorável").
2. **Cálculo**: valor digitado nunca é sobrescrito; apagar um campo digitado que alimentava um calculado faz o calculado sumir; caixa desmarcada não calcula nada; resultado ≤ 0 ou não finito não aparece; machos e fêmeas não se misturam; o valor calculado nunca é gravado como se fosse digitado (não vai para `sessionStorage` como texto de campo) e fica identificado na tela.
3. **IEP**: nunca afirma grupo nem percentil; sem valor válido do produtor o bloco não mostra "Você"; fêmeas não entram; custo por @ usa a base única; texto de ordem coerente com os números publicados.
4. **Paleta**: contraste de todos os pares novos; "Você" em dourado distinguível da média, da mediana, dos estados em destaque e das séries, também em escala de cinza (forma + texto); foco visível em fundo verde e em fundo branco.
5. **Regressões**: testes que fixavam "Favorável/Desfavorável/Sem julgamento" ou cores antigas foram reescritos para o novo comportamento, não apagados ou afrouxados.

---

### Task 1: Paleta verde e dourado, com o "Você" em destaque

**Files:**
- Modify: `src/index.css` (tokens `--cor-*` e apelidos `--color-*`; regras que usam `--cor-voce` nas linhas ~173, 199, 273, 346)
- Modify: `tests/contraste.test.ts` (pares novos), `tests/tema.test.ts` só se um padrão proibido precisar de ajuste
- Modify: componentes gráficos só para o que a troca de cor exigir (`src/components/graficos/Barras.tsx`, `Marcador.tsx`, `Regua.tsx`, `Faixas.tsx`) **sem hex em `.tsx`**
- Test: `tests/contraste.test.ts`, `tests/barras.test.tsx`, `tests/regua.test.tsx`

**Interfaces:**
- Consumes: tokens atuais (`--cor-fundo`, `-fundo-2`, `-fundo-3`, `-grafico`, `-texto`, `-texto-escuro`, `-dourado`, `-cobre`, `-verde`, `-erro`, `-destaque-estado`, `-tinta`, `-voce`, `-serie-0..4`, `-trilha`, `-linha`, `-foco-claro`).
- Produces: os **mesmos nomes de token** (para não tocar nos `.tsx`), com valores novos, mais dois tokens novos: `--cor-ouro: #d39136` (o "Você": preenchimento) e `--cor-ouro-escuro: #c1802a` (contornos e apoio), com apelidos `--color-ouro`, `--color-ouro-escuro`; e `--cor-voce-fundo` (faixa suave dourada atrás do "Você").

- [ ] **Step 1: Escolher e fixar os valores (documente a escolha em comentário no CSS).** Sugestão de partida, a validar por `tests/contraste.test.ts`: `--cor-fundo: #1f4836`; `--cor-fundo-2: #284e3c`; `--cor-fundo-3`: um verde entre os dois ou um pouco mais escuro (por exemplo `#183a2b`); `--cor-grafico: #FFFFFF` (cartões e gráficos brancos); `--cor-texto: #FFFFFF`; `--cor-texto-escuro: #0A0F0C` (preto); `--cor-dourado` (linhas finas e anel de foco sobre fundo verde) passa a `#d39136`; `--cor-ouro: #d39136`; `--cor-ouro-escuro: #c1802a`; `--cor-voce: var(--cor-ouro)`; `--cor-voce-fundo`: tom bem claro do dourado (por exemplo `#FBF0DC`) com texto preto ≥ 4,5:1; `--cor-tinta` preto-tinta mantido para linhas de média e traços; `--cor-trilha` cinza-esverdeado claro (por exemplo `#E6ECE8`); `--cor-bege` e `--cor-cobre`: reajustar ou remover se ficarem sem uso (conferir por busca); `--cor-verde: #1f4836` (texto/ícone verde sobre branco). **Pares conhecidos**: `#d39136` sobre `#1f4836` = 3,86:1 (só gráfico e texto grande, nunca texto pequeno); `#d39136` sobre branco = 2,67:1 (**não vale como contorno ou barra sozinho em fundo branco**: o "Você" em área clara leva sempre contorno preto e losango); `#c1802a` sobre branco = 3,29:1; `#d39136` sobre preto = 7,87:1.
- [ ] **Step 2: Pares de contraste novos** em `tests/contraste.test.ts` (sem remover pares ainda válidos): texto branco e preto sobre cada fundo, dourado (gráfico ≥ 3:1) sobre os fundos verdes, anel de foco sobre verde e sobre branco, texto preto sobre `--cor-voce-fundo`, texto preto sobre `--cor-ouro`, `--cor-voce` com seu contorno preto sobre `--cor-grafico` (≥ 3:1 do contorno), séries 0–4 e `--cor-destaque-estado` sobre branco (≥ 3:1), rótulos sobre séries (≥ 4,5:1). Rode e ajuste os valores até tudo passar; **não afrouxe limites**.
- [ ] **Step 3: "Você" em destaque.** Em `Barras`, `Regua`, `Marcador`, `Faixas` e `.frase-voce`: preenchimento `--cor-voce` (dourado) **com contorno preto e losango**, rótulo "Você" em negrito, e a faixa `--cor-voce-fundo` atrás da linha do produtor onde houver linhas (barras por estado, tabelas); a média continua tracejada em `--cor-tinta`; o estado em destaque continua coral. A série dourada antiga (`--cor-serie-1`) **deve mudar** para um tom que não se confunda com o "Você" (por exemplo um azul-petróleo com ≥ 3:1 sobre branco); `--cor-serie-4`, `-2`, `-3` só mudam se algum par falhar. Mostre em captura (Playwright, escala 1) a página inicial, uma régua com "Você" e a barra por estado, e confira que o "Você" salta aos olhos e que a média, o estado em destaque e as séries são distintos.
- [ ] **Step 4: Testes**: `npm test` e `npm run typecheck` verdes; `tests/tema.test.ts` sem hex nos `.tsx`; atualizar (não apagar) testes que citavam classes ou cores antigas.
- [ ] **Step 5: Commit** `feat: paleta verde e dourado, com o "Você" em destaque dourado`.

---

### Task 2: Diferença percentual explícita no lugar do selo

**Files:**
- Modify: `src/lib/comparacao.ts`, `src/components/FraseVoce.tsx`, `src/components/figuras/reguas.tsx` e `indices.tsx` (somente chamadas), `src/components/figuras/por-estado.tsx` (se mostrar julgamento do produtor)
- Delete: `src/components/Selo.tsx`, `tests/selo.test.tsx`
- Test: `tests/comparacao.test.ts`, `tests/frase-voce.test.tsx`, `tests/regua.test.tsx`, `tests/capitulo-indices.test.tsx`, `tests/app-pagina.test.tsx`

**Interfaces:**
- Produces em `src/lib/comparacao.ts`:
  - `export function descreverDiferenca(valor: number, media: number | null, casas: number): { texto: string; relacao: 'acima' | 'abaixo' | 'igual' } | null` — `null` sem média válida (nula, 0 ou não finita). `relacao: 'igual'` quando `relacionar(valor, media, casas) === 'igual'` (texto **"Igual à média"**). Senão, `percentual = (valor / media − 1) × 100`; arredondamento a inteiro de meio para longe do zero (folga 1e-9); texto `"N% acima da média"` ou `"N% abaixo da média"`; se arredondar para 0, `"menos de 1% acima da média"` / `"menos de 1% abaixo da média"`. Sem sinal "+" ou "−" no texto (a palavra acima/abaixo dá o sentido); casas decimais do percentual: 0.
  - `compararComAmostra(valor, ind, est)` passa a devolver `{ relacaoMediana: Relacao | null; foraDoIntervalo; titulo: string; apoio: string | null }` com títulos **neutros** ("Acima da mediana", "Abaixo da mediana", "Na mediana", ou "Sem referência disponível") e `apoio` neutro ("Maior/Menor que o valor de pelo menos metade das propriedades da amostra"). **Somem** `Julgamento`, `veredito`, "Melhor/Pior que a mediana e a média" e "Entre a mediana e a média". `formatarDiferenca` e `diferencaPercentual` ficam só se algum outro código ainda os usa (busque; remova o que sobrar sem uso).
- Consumes: `relacionar`, `valorProdutorValido`, `formatarNumero`, `casasParaExibir`, `comUnidade`.

- [ ] **Step 1: Testes que falham** (`tests/comparacao.test.ts`, `tests/frase-voce.test.tsx`): 110 contra média 100 → "10% acima da média"; 90 contra 100 → "10% abaixo da média"; igual → "Igual à média"; 100,3 contra 100 (casas 1) → "menos de 1% acima da média"; média 0/null → `null` e a frase sem trecho de média; valor 1,7 e média 1,6 (casas 1) → "6% acima da média"; **mesma frase para indicador neutro, "maior" e "menor"**; a frase nunca contém "Favorável", "Desfavorável", "Intermediário", "Sem julgamento", "Melhor" ou "Pior"; "Você:" aparece com o valor e a unidade e, **logo depois**, o percentual (ao lado do valor).
- [ ] **Step 2: Implementar** `descreverDiferenca`, ajustar `compararComAmostra` e reescrever `FraseVoce` para: `Você: <valor com unidade> · <N% acima da média> · <Acima da mediana> — <apoio>`, com "Você" e o percentual com destaque (negrito, chip dourado do Task 1 via classes de token, nunca hex). Remover `Selo` e seu teste, e o import onde houver.
- [ ] **Step 3: Reescrever os testes** que fixavam selos/vereditos para o novo comportamento (sem apagar a cobertura de borda: fora do intervalo não gera aviso; valor vazio/zero não mostra nada).
- [ ] **Step 4: `npm test`, `npm run typecheck`, `npm run build && npm run verificar-dist` verdes.**
- [ ] **Step 5: Commit** `feat: comparação percentual com a média no lugar do selo de julgamento`.

---

### Task 3: Cálculo automático opcional dos indicadores zootécnicos

**Files:**
- Create: `src/lib/derivados.ts`, `tests/derivados.test.ts`
- Modify: `src/state/pagina.ts` (campo `calcularAuto`, ação), `src/lib/selecao.ts` (funil `ctx.valor`), `src/components/ComeceVoce.tsx`, `src/components/CampoNumero.tsx` (mostrar valor calculado e origem), `tests/pagina.test.ts`, `tests/comece-voce.test.tsx`, `tests/app-pagina.test.tsx`

**Interfaces:**
- Produces em `src/lib/derivados.ts`:
  - `export const ARROBA_KG = 15;`
  - `export type Calculado = { valor: number; regra: string; usou: string[] }` (`regra` = "R1".."R10"; `usou` = chaves dos campos de entrada).
  - `export function calcularDerivados(valores: Readonly<Record<string, number | null>>): Record<string, Calculado>` — recebe os números digitados válidos por chave `grupo.id` (`machos.gmd`, `femeas.eb`, …), aplica R1–R10 **por sexo**, na ordem do mapa de fórmulas, repetindo até estabilizar (máx. 3 passadas), nunca produz chave que já tenha valor digitado, descarta resultado ≤ 0 ou não finito, e `rc` nunca é calculado. Só chaves `machos.*` e `femeas.*` de indicadores zootécnicos; nenhuma de custos.
- Produces em `src/state/pagina.ts`: `EstadoPagina.calcularAuto: boolean` (padrão `false`), ação `{ tipo: 'definirCalculoAuto'; ligado: boolean }`; `carregarEstado` lê `calcularAuto` (só `true` literal vale); `limpar` zera para `false`; `sanear` aceita estado antigo sem o campo.
- Produces em `src/lib/selecao.ts`: `ctx.valor(chave)` devolve o digitado; se não houver e `calcularAuto` estiver ligado, devolve o calculado; e `ctx.origem(chave): 'digitado' | 'calculado' | null`.
- Consumes: `valorNumerico`, `CAMPOS`.

- [ ] **Step 1: Testes que falham** em `tests/derivados.test.ts` (casos de **um único lote**, números redondos): R1 `{PE 380, PS 551,2, D 107,9}` → GMD ≈ 1,5866; R2, R3, R4 isolando cada variável a partir dos outros três; R5 `CMS 10,4 / GMD 1,6 = 6,5`; R6, R7; R8 `CMS 10,4, GMC 1,06 → EB ≈ 147,17`; R9, R10; a evidência da Tabela 24 (`CMS 10,4; GMC 1,0 → EB 156,0`; `EB 156,5; GMC 1,0 → CMS ≈ 10,43`); **digitado nunca é sobrescrito** (GMD digitado 1,7 com PE/PS/D que dariam 1,6 → continua 1,7 e não há chave calculada para `gmd`); PS ≤ PE não calcula R1/R2; D, GMD ou CMS ausentes ou ≤ 0 → nada; machos e fêmeas isolados (CMS de machos não alimenta EB de fêmeas); RC e custos nunca aparecem no resultado; encadeamento (GMD calculado alimenta CA); estabilidade (segunda chamada com o resultado incluído não muda nada).
- [ ] **Step 2: Implementar `derivados.ts`** (função pura, sem DOM).
- [ ] **Step 3: Estado e funil.** Campo `calcularAuto` no reducer/carregar/salvar (continua em `try/catch`); ligar o funil em `selecao.ts` de modo que **todas** as figuras e réguas que leem `ctx.valor` recebam o calculado quando ligado. O texto do campo (`valores`) **nunca** recebe o calculado.
- [ ] **Step 4: Interface.** Em `ComeceVoce`, na seção de Machos e na de Fêmeas (ou uma só caixa acima dos dois grupos), uma caixa de seleção **desmarcada por padrão**, com rótulo: "Quero que a plataforma calcule automaticamente os indicadores que forem possíveis com os dados informados." e texto de ajuda: "Só calcula quando há dados suficientes e uma fórmula segura. O que você digitar nunca é trocado. O resultado é tão exato quanto os números digitados." Em `CampoNumero`, quando houver valor calculado para um campo vazio, mostrar abaixo do campo, em texto e com forma (não só cor): "Calculado pela plataforma: 1,6 kg/cab./dia (peso de saída − peso de entrada, dividido pelos dias de cocho)"; descrição por regra em português (uma tabela `DESCRICAO_REGRA` em `derivados.ts` ou em arquivo ao lado, com as 10 regras). Campo digitado mostra "Digitado por você" apenas para leitores de tela (sr-only) quando ligado. Sem insistência: campo sem dados suficientes fica como está, sem mensagem de falta. Nos gráficos, o rótulo "Você" ganha o sufixo "(calculado)" quando o valor veio de cálculo (texto, não só cor).
- [ ] **Step 5: Testes de UI**: caixa desmarcada = nenhum calculado aparece; marcar com PE, PS e D digitados mostra o GMD calculado e a frase de comparação usa esse valor; digitar o GMD depois faz o digitado prevalecer; apagar um PE some o calculado; recarregar a página (estado do `sessionStorage`) mantém a caixa e **não** guarda o calculado como texto de campo; "Limpar meus dados" desliga a caixa.
- [ ] **Step 6: `npm test`, `npm run typecheck` verdes.** **Step 7: Commit** `feat: cálculo automático opcional dos indicadores zootécnicos`.

---

### Task 4: Posição do produtor no IEP (custo por @, eficiência biológica e GMC)

**Files:**
- Create: `src/data/iep.ts` (médias dos 3 grupos da Tabela 24), `src/components/figuras/PosicaoIEP.tsx`, `src/lib/posicaoIep.ts`, `tests/posicao-iep.test.ts`, `tests/posicao-iep-ui.test.tsx`
- Modify: `src/components/figuras/iep.tsx` (usa `src/data/iep.ts`; troca `NOTA_IEP_DO_PRODUTOR`; insere o bloco na Tabela 24), `tests/capitulo-indices.test.tsx` ou o teste do capítulo IEP existente, `src/lib/busca.ts` só se o índice precisar do novo texto

**Interfaces:**
- Produces em `src/data/iep.ts`: `GRUPOS_IEP = [{ id: 'baixa'|'media'|'alta', nome: 'eficiência baixa'|'eficiência média'|'eficiência alta', gmc: 1.0|1.1|1.2, eb: 156.5|143.0|136.2, custo: 234.86|203.68|183.39 }]` (os mesmos números de `GRUPOS_DE_EFICIENCIA` em `iep.tsx`, que passa a importar daqui); `tests/…` confere linha a linha contra `docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md` (Tabela 24).
- Produces em `src/lib/posicaoIep.ts`: `export function posicionarNosGruposIep(valor: number, indicador: 'gmc' | 'eb' | 'custo_arroba'): { ordem: string; marcas: { rotulo: string; valor: number }[] }` onde `ordem` é a frase factual (ver "Posição no IEP — o que os dados permitem"): "Abaixo de todas as médias de grupo", "Acima de todas as médias de grupo", "Entre a média do grupo de <A> (x) e a do grupo de <B> (y)", "Igual à média do grupo de <A> (x)" (tolerância de meia unidade da última casa do indicador: 1 casa para GMC e EB, 2 para custo); a ordem dos grupos é a do indicador (para EB e custo, "baixa" tem o maior número; para GMC, o menor). Nunca devolve palavra de grupo do produtor ("você está no grupo…").
- Consumes: `base2026` (`amostra.machos.gmc`, `amostra.machos.eb`, `amostra.unica.custo_arroba`: mín, média, mediana, máx), `ctx.valor` (`machos.gmc`, `machos.eb`, `custos.custo_arroba`), `descreverDiferenca` (Task 2), `Regua` ou `Marcador` existentes.

- [ ] **Step 1: Testes que falham.** `posicionarNosGruposIep`: GMC 1,15 → "Entre a média do grupo de eficiência média (1,1) e a do grupo de eficiência alta (1,2)"; GMC 0,9 → "Abaixo de todas as médias de grupo"; GMC 1,3 → "Acima de todas as médias de grupo"; EB 143,0 → "Igual à média do grupo de eficiência média (143,0)"; EB 140 → "Entre a média do grupo de eficiência alta (136,2) e a do grupo de eficiência média (143,0)"; custo 190 → entre alta (183,39) e média (203,68); nenhum resultado contém "grupo de eficiência" com artigo "seu/sua" nem "percentil". UI: sem valor válido, o bloco mostra só médias e marcas (sem "Você"); com valor, cada um dos três indicadores mostra: valor do produtor (marcado "digitado" ou "calculado"), média, diferença percentual (`descreverDiferenca`), régua mín–máx com marcas "média", "mediana", "grupo baixa/média/alta" e o "Você" dourado, e a frase de ordem; a nota "O relatório não publica os valores de corte dos grupos do IEP; por isso não dizemos em qual grupo o seu confinamento está." sempre presente; fêmeas não aparecem; valor fora de [mín, máx] estica a régua sem aviso.
- [ ] **Step 2: Implementar `src/data/iep.ts`, `posicaoIep.ts` e `PosicaoIEP.tsx`** reaproveitando o motor de réguas (não criar gráfico novo do zero). Título do bloco: "Onde o seu valor fica em relação ao IEP"; subtítulo por indicador com nome e unidade. Marcas legíveis em celular (360 px) sem rolagem horizontal; alvos ≥ 44 px onde houver controle.
- [ ] **Step 3: Ligar na Tabela 24** (`iep.tsx`): o bloco aparece abaixo dos cartões dos grupos; troca `NOTA_IEP_DO_PRODUTOR` pelo texto novo da nota; ajustar o teste que fixava o texto antigo (sem enfraquecer: continua proibido o enquadramento).
- [ ] **Step 4: `npm test`, `npm run typecheck`, `npm run conferir-dados`, `npm run extrair-html -- --conferir` verdes.** **Step 5: Commit** `feat: posição do produtor em relação às médias dos grupos do IEP`.

---

### Task 5: Verificação completa, documentação e prévia

**Files:** Modify `scripts/capturas.mjs`, `GUIA-TI.md`, `README.md`, `CONTEXT.md`, `docs/superpowers/ledger/…` (cópia durável). `CLAUDE.md` **não** é alterado sem aval do cliente (pergunta na entrega).

- [ ] **Step 1:** `scripts/capturas.mjs`: acrescentar cenas com valores preenchidos e a caixa de cálculo marcada (360 e 1280), e a Tabela 24 com o bloco de posição; manter rolagem horizontal, alvos ≥ 44 px e fonte 150%/200%.
- [ ] **Step 2:** rodar e mostrar a saída real de: `npm run typecheck`, `npm test`, `npm run conferir-dados`, `npm run extrair-html -- --conferir`, `npm run build && npm run verificar-dist`, `node scripts/capturas.mjs`.
- [ ] **Step 3:** atualizar `GUIA-TI.md`, `README.md` (mesmo aviso de integridade no rodapé, no guia e no README; acrescentar: cálculo opcional e quais fórmulas, IEP sem corte de grupo, comparação percentual) e `CONTEXT.md` (estado, pendências: confirmar com a Scot a fórmula do custo por @ e a arroba de 15 kg, regra de arredondamento do percentual, `CLAUDE.md` desatualizado); copiar o ledger durável.
- [ ] **Step 4: Commit** `docs: guia, README e CONTEXT após paleta, percentual, cálculo e IEP`.
- [ ] **Step 5:** revisão independente do ramo desta etapa e uma onda única de correções (controlador).

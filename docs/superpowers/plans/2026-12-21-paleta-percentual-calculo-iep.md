# Paleta nova, comparação percentual, cálculo opcional e posição no IEP — Implementation Plan

> **Estado: tarefas 1–12 entregues (a 13, documentação e capturas, também); ver `docs/superpowers/ledger/2026-12-21-paleta-percentual-calculo-iep-ledger.md`.**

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


## Decisões do cliente — rodada 2 (2026-12-21, mensagem "Quero avançar com as funcionalidades…"; vinculantes)

A. **Paleta (revisão)**: nem todo fundo deve ser verde. Interface equilibrada: **áreas de fundo claro** e verdes na identidade, na navegação e nos destaques. Contraste e legibilidade não se sacrificam. "Você" continua dourado e consistente em gráficos, tabelas e comparações. (Ajusta o resultado da Tarefa 1, que deixou a página toda sobre verde.)
B. **Privacidade**: texto claro e confiável no "Comece por você", **só com o que a arquitetura sustenta**; verificar tecnicamente antes (sem envio, sem telemetria, sem identidade).
C. **Percentual**: como na Tarefa 2 (feita). Mediana continua como referência complementar.
D. **Cálculo**: como na Tarefa 3, mais: arroba de 15 kg **documentada na metodologia** (visível ao produtor e nos guias); resultado calculado a partir de números arredondados (GMC com 1 casa, etc.) **identificado como aproximado**; **não apresentar precisão maior que a dos dados de origem** (isto **revisa o Ruling 6**: casas+1 vira "precisão pela incerteza propagada", Tarefa 5).
E. **Inconsistências**: memória de cálculo permanente e acessível, **um único pop-up consolidado** com todas as divergências relevantes, decisões **individuais** por indicador (A revisar / B usar o calculado / C manter o informado) e três ações gerais (Revisar todos / Utilizar todos os calculados / Manter todos os informados); tolerâncias por indicador, justificadas e documentadas; linguagem sem acusar erro ("possível divergência", "os valores não fecham com o cálculo da plataforma", "confira as informações utilizadas"); nenhum valor original perdido; decisões registradas; sem repetir o aviso se nada mudou; recalcular e reverificar quando um dado da fórmula muda; sem ciclos; sem pop-ups em sequência; pop-up com rolagem própria e botões sempre acessíveis; se não houver divergência relevante, o pop-up não aparece.
F. **IEP**: como na Tarefa 4, com mediana, mínimo, máximo, médias dos três grupos, nota metodológica curta, "Você" dourado; só machos.
G. **Botão "Voltar para o topo"**: aparece só depois de rolar uma distância relevante; posição que não cubra conteúdo; rolagem suave (respeitando "reduzir movimento"); teclado e leitor de tela; computador e celular.
H. Mantidos: sem push, PR, merge ou publicação definitiva; prévia privada nova ao final; branch `claude/hopeful-ride-egvgq1`; `claude/ferramenta-benchmarking` intacta.

## Rulings do controlador para a rodada 2

- **Ruling 7**: a **conferência de consistência só roda com a caixa de cálculo automático ligada** (o cliente não pediu conferência para quem recusou cálculos); a ajuda da caixa diz "e conferimos se os números fecham entre si". Custo se errado: quem desligou a caixa não é avisado de divergências; trocar é uma condição.
- **Ruling 8**: a conferência verifica **três alvos fixos por sexo**, formando uma cadeia **sem ciclos**: GMD = (PS − PE)/D (entradas PE, PS, D), CA = CMS/GMD (entradas CMS, GMD) e EB = CMS × 15/GMC (entradas CMS, GMC). Só confere quando o alvo **e** todas as entradas estão preenchidos (digitados ou com cálculo já aceito pelo produtor); valores que a plataforma preencheu sozinha em campo vazio não entram como "entrada" de conferência. As demais regras (R2–R4, R6, R7, R9, R10) só preenchem campo vazio, nunca conferem. Custo se errado: duas relações redundantes (por exemplo dias e pesos) não geram aviso próprio.
- **Ruling 9 (tolerâncias)**: três faixas por alvo. (1) **Silêncio** se |informado − calculado| ≤ incerteza do cálculo + meia unidade da última casa digitada no alvo; a incerteza do cálculo é **propagada das casas digitadas nas entradas** (cada entrada com d casas vale ± 0,5 × 10^−d; soma e diferença somam erros absolutos; produto e quociente somam erros relativos; a arroba de 15 kg é exata). Isto torna a tolerância própria de cada indicador e de cada caso, em vez de um número único. (2) **Nota discreta** (sem pop-up) se passar da faixa (1) e a diferença relativa for ≤ **2%** do calculado. (3) **Pop-up consolidado** se passar da faixa (1) e a diferença relativa for > 2%. O 2% é um **parâmetro de produto** (constante única nomeada `LIMIAR_RELEVANCIA`), justificado como a ordem de grandeza da variação normal de pesagem, jejum, período de apuração e critérios de cada gestão; **precisa de confirmação do cliente**. Custo se errado: mais ou menos avisos; muda uma constante.
- **Ruling 10 (decisões)**: cada decisão guarda uma **assinatura** (os textos digitados das entradas e do alvo). Se qualquer um muda, a decisão deixa de valer e a conferência roda de novo. "Usar o calculado" **não apaga o texto digitado** (`valores[chave]` permanece); o valor efetivo passa a ser o calculado, com o original, a fórmula e a decisão guardados; o produtor pode voltar ao informado. A conferência roda ao tocar em **"Conferir meus números"** e ao tocar em **"Ver meus índices técnicos"**, nunca a cada tecla. Custo se errado: o gatilho muda de lugar.
- **Ruling 11 (privacidade)**: o texto só afirma o que a arquitetura sustenta: os números ficam no navegador do produtor, não são enviados à Scot nem a ninguém, a Scot não tem como consultá-los, a ferramenta não pede nome, e-mail nem login. A palavra "anônima" só entra se for verdadeira por construção (não há identificação nem envio). Ressalva escrita no GUIA-TI: o **site que hospeda** a página pode ter seus próprios registros de acesso e rastreadores, fora da ferramenta; a ferramenta não os controla. Custo se errado: texto mais cauteloso do que o cliente queria.

## Linha do tempo das tarefas (rodada 2)
Tarefa 4 (IEP, em andamento) → 5 (incerteza e "aproximado") → 6 (biblioteca de consistência) → 7 (estado das decisões) → 8 (memória de cálculo e metodologia na tela) → 9 (pop-up consolidado) → 10 (privacidade) → 11 (voltar ao topo) → 12 (paleta equilibrada) → 13 (verificação, documentos e prévia).

---

### Task 5: Precisão pela incerteza propagada e resultados "aproximados"

**Files:** Modify `src/lib/derivados.ts`, `src/state/pagina.ts` (`derivadosDoEstado`), `src/lib/selecao.ts`, `src/components/CampoNumero.tsx`, `src/components/FraseVoce.tsx`, `src/components/graficos/Regua.tsx`/`Faixas.tsx`/`Barras.tsx` (rótulos), `tests/derivados.test.ts`, `tests/pagina.test.ts`, `tests/frase-voce.test.tsx`, `tests/comece-voce.test.tsx`.

**Interfaces:**
- Produces em `derivados.ts`: `Calculado` ganha `incerteza: number` (meia-largura absoluta) e `aproximado: boolean`; `casasDigitadas(texto: string): number` (nº de casas decimais do texto digitado; aceita vírgula ou ponto; "380" = 0); `casasDeExibicao(valor: number, incerteza: number, casasIndicador: number): number` = `min(casasIndicador + 1, max(0, ceil(−log10(2 × incerteza))))`; `aproximado` = `incerteza > 0,5 × 10^−casasIndicador` (a incerteza já é maior que meia unidade da casa que o relatório usa para esse indicador). Entradas passam a vir com seu texto (para ler as casas); a conta usa números sem arredondar e propaga incerteza (soma/diferença: soma de incertezas absolutas; produto/quociente: soma de incertezas relativas; constante 15 exata).
- O valor guardado/mostrado/comparado de um calculado é arredondado a `casasDeExibicao` (mesma função em todo lugar, meio para longe do zero com folga 1e-9; zero ou não finito = descartado). **Substitui o "casas+1" do Ruling 6.** Quando `aproximado`, a tela mostra "≈" antes do número e a palavra "aproximado" em texto ("Calculado pela plataforma (aproximado): ≈ 147"), e a frase de comparação mostra "≈" antes do percentual e "Você (calculado, aproximado)".
- Consumes: `calcularDerivados`, `arredondarCalculado` (substituída).

- [ ] **Step 1: Testes que falham**: casos de um lote com incerteza conhecida. GMD de PE 380, PS 551,2, D 108 (inteiros e uma casa): incerteza ≈ 0,0079 → 2 casas, não aproximado, valor 1,59. EB de CMS 10,4 e GMC 1,1: incerteza relativa 0,48% + 4,5% ≈ 5% → ≈ ±7,4; mostra "≈ 147" (0 casas), `aproximado` true. EB de CMS 10,43 e GMC 1,06 (duas casas): incerteza menor, mostra 1 casa. CA de CMS 10,4 e GMD 1,6 → 6,5 aproximado. `casasDigitadas("1,16")=2`, `("380")=0`, `("1.250")` tratado como o resto do projeto trata (ver `validacao.ts`). A tela: o exemplo GMC 1,16 contra média 1,1 continua mostrando "5% acima da média" (valor guardado sem perder a precisão que os dados permitem; ≈ quando aproximado).
- [ ] **Step 2: Implementar** a propagação e a regra de exibição; ligar `aproximado`/`incerteza` até `ctx.origem`/`ctx.valor` (um objeto `ctx.detalhe(chave)` com `{ origem, aproximado, incerteza, casasExibicao }` é suficiente).
- [ ] **Step 3: UI**: "≈", "aproximado" em texto (nunca só em cor), em campo, frase, régua, faixas e barras.
- [ ] **Step 4: `npm test`, `npm run typecheck` verdes. Step 5: Commit** `feat: calculados com precisão pela incerteza propagada e marcados como aproximados`.

---

### Task 6: Biblioteca de conferência de consistência (sem tela)

**Files:** Create `src/lib/consistencia.ts`, `tests/consistencia.test.ts`.

**Interfaces:**
- `export const LIMIAR_RELEVANCIA = 0.02;` (Ruling 9, com comentário de justificativa).
- `export type Gravidade = 'silencio' | 'discreta' | 'relevante';`
- `export interface Divergencia { chave: string /* alvo, ex.: "machos.gmd" */; regra: 'R1' | 'R5' | 'R8'; sexo: 'machos' | 'femeas'; nome: string; unidade: string; informado: number; calculado: number; calculadoExibicao: number; casasExibicao: number; diferenca: number /* relativa, (informado/calculado − 1) */; incerteza: number; aproximado: boolean; gravidade: Gravidade; formula: string /* texto em português */; entradas: { chave: string; nome: string; valor: number; unidade: string }[]; assinatura: string; }`
- `export function conferirConsistencia(valores: Readonly<Record<string, string>>, efetivos: Readonly<Record<string, number | null>>): Divergencia[]` — três alvos fixos por sexo (Ruling 8), na ordem GMD, CA, EB; só gera quando alvo e entradas estão presentes e válidos; calcula `diferenca`, `incerteza` (propagada das casas digitadas, como na Tarefa 5) e a gravidade pelas três faixas do Ruling 9; devolve também as de gravidade `silencio`/`discreta` (a tela filtra), na ordem machos antes de fêmeas.
- `export function assinaturaDe(valores: Readonly<Record<string, string>>, chaves: string[]): string`.
- Texto das fórmulas em português (uma tabela `FORMULAS`): GMD "(peso de saída − peso de entrada) ÷ dias de cocho"; CA "consumo de matéria seca ÷ ganho médio diário"; EB "consumo de matéria seca × 15 ÷ ganho de carcaça (arroba = 15 kg de carcaça)".

- [ ] **Step 1: Testes que falham**: o exemplo do cliente (GMD informado 1,60 contra PE 380, PS 540, D 108 → calculado 1,4815, diferença +8,0% → `relevante`); GMD informado 1,5 contra calculado 1,4815 → dentro da incerteza ou discreta conforme as casas (calcular no teste, não presumir); CA informado 6,8 com CMS 10,4 e GMD 1,6 (6,5) → classificar pela regra; EB 145 com CMS 10,4 e GMC 1,1 (141,8; incerteza grande) → `silencio`; arredondamento puro (GMD informado 1,6 contra 1,5866) → `silencio`; faltando qualquer entrada → nenhuma divergência para o alvo; sexos isolados; **ausência de ciclo**: nenhum alvo é entrada de si mesmo nem de um alvo que dependa dele (teste de grafo sobre a tabela de regras); alterar uma entrada muda a `assinatura`; nenhuma divergência de custos, RC ou GMC.
- [ ] **Step 2: Implementar. Step 3: `npm test`, `npm run typecheck` verdes. Step 4: Commit** `feat: conferência de consistência entre GMD, CA e EB com tolerância pela incerteza`.

---

### Task 7: Estado das decisões e valor efetivo

**Files:** Modify `src/state/pagina.ts`, `src/lib/selecao.ts`, `tests/pagina.test.ts`, `tests/selecao-calculo.test.ts` (ou o existente equivalente); Create `src/lib/decisoes.ts`, `tests/decisoes.test.ts`.

**Interfaces:**
- `EstadoPagina.decisoes: Record<string, Decisao>` com `Decisao = { decisao: 'usar_calculado' | 'manter'; assinatura: string; original: string; calculado: number; regra: 'R1' | 'R5' | 'R8'; formula: string }` (padrão `{}`; `sanear` aceita estado antigo sem o campo e descarta entradas malformadas; `limpar` zera).
- Ações: `{ tipo: 'decidir'; chave: string; decisao: Decisao }`, `{ tipo: 'desfazerDecisao'; chave: string }`, `{ tipo: 'decidirVarias'; itens: Array<{ chave: string; decisao: Decisao }> }`.
- `src/lib/decisoes.ts`: `decisaoVigente(estado, chave, assinaturaAtual): Decisao | null` (só vale se a assinatura é a mesma); `divergenciasPendentes(estado): Divergencia[]` = relevantes sem decisão vigente; `valorEfetivo(...)`.
- `ctx.valor(chave)` devolve, nesta ordem: calculado aceito (decisão `usar_calculado` vigente) → digitado → calculado automático (caixa ligada) → nulo. `ctx.detalhe(chave)` informa `origem: 'digitado' | 'calculado' | 'aceito'`. O texto digitado em `valores` **nunca** é alterado por uma decisão.
- Sem ciclo: a conferência usa só digitados e aceitos; aceitar GMD recalcula a conferência de CA; nada volta para trás (teste).

- [ ] **Step 1: Testes que falham**: decisão vale com a mesma assinatura e deixa de valer ao mudar qualquer entrada ou o texto do alvo; "manter" silencia o pop-up mas a divergência continua acessível; "usar calculado" muda `ctx.valor` e preserva `valores[chave]`; desfazer volta ao informado; aceitar o GMD calculado altera a conferência de CA (cadeia) sem ciclo; estado antigo carrega; `limpar` zera; sessionStorage grava as decisões (JSON) e nunca o calculado no texto do campo.
- [ ] **Step 2: Implementar. Step 3: `npm test`, `npm run typecheck`. Step 4: Commit** `feat: decisões do produtor sobre divergências, com original preservado e assinatura`.

---

### Task 8: Memória de cálculo e metodologia na tela

**Files:** Create `src/components/MemoriaCalculo.tsx`, `src/components/MetodologiaCalculos.tsx`, `tests/memoria-calculo.test.tsx`; Modify `src/components/CampoNumero.tsx`, `src/components/ComeceVoce.tsx`, `src/lib/derivados.ts` (descrições), `tests/comece-voce.test.tsx`.

**Interfaces:**
- `MemoriaCalculo({ chave })` — componente expansível ("Ver como foi calculado", `Recolhivel`, fechado por padrão) sob o campo, **só quando existe um cálculo** para aquele indicador (preenchido pela plataforma, conferência de GMD/CA/EB, ou aceito). Mostra em lista de definições: **Informado por você** (ou "não informado"), **Calculado pela plataforma** (com ≈ e "aproximado" quando for), **Fórmula** (texto em português), **Dados usados** (cada entrada com nome, valor e unidade), **Diferença** (percentual relativo, só quando houver informado e calculado), **Decisão** (se houver: "Você escolheu manter o valor informado" etc.) e, quando `usar_calculado`, o botão "Voltar ao valor informado".
- `MetodologiaCalculos` — bloco expansível "Como a plataforma calcula" na caixa de cálculo, em português simples: as fórmulas R1–R10 com a **arroba de 15 kg** explicitada; o que **não** é calculado e por quê (GMC a partir de pesos, rendimento de carcaça, custos, diária, custo por @); o que significa "aproximado" e a regra de precisão; as tolerâncias da conferência (silêncio / nota discreta / aviso consolidado) com o limiar de 2% e a incerteza propagada, em linguagem de produtor.
- Nota discreta (gravidade `discreta`): uma linha sob o campo, sem pop-up: "Os valores não fecham exatamente com o cálculo da plataforma. Veja como foi calculado." (sem acusar erro).

- [ ] **Step 1: Testes que falham**: memória só aparece quando há cálculo; fechada por padrão; conteúdo com os cinco itens; exemplo GMD 1,60 informado, 1,48 calculado, fórmula, entradas e diferença 8,1% (conferir o valor exato no teste: (1,60/1,4815 − 1) × 100); metodologia cita 15 kg e a lista do que não é calculado; sem hex/px; alvos ≥ 44 px; descrição acessível (`aria-controls`, `aria-expanded`).
- [ ] **Step 2: Implementar**, reaproveitando `Recolhivel` e as classes existentes; sem poluir: tudo fechado por padrão. **Step 3: `npm test`, `npm run typecheck`. Step 4: Commit** `feat: memória de cálculo sob o campo e metodologia dos cálculos na tela`.

---

### Task 9: Aviso consolidado de divergências

**Files:** Create `src/components/AvisoDivergencias.tsx`, `tests/aviso-divergencias.test.tsx`; Modify `src/components/ComeceVoce.tsx`, `src/App.tsx` (se o estado do aviso precisar subir), `src/index.css` (classes do diálogo, tokens existentes), `tests/comece-voce.test.tsx`, `tests/app-pagina.test.tsx`.

**Interfaces:**
- `AvisoDivergencias({ divergencias, aoDecidir, aoRevisar, aoFechar })` — diálogo modal (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`/`aria-describedby`, foco preso, `Esc` fecha sem decidir, foco volta ao botão que abriu): título **"Encontramos possíveis divergências nos dados informados"**; texto "Os valores abaixo não fecham com o cálculo realizado pela plataforma. Isso pode vir de critérios de pesagem, período de apuração ou arredondamentos. Confira as informações utilizadas e decida o que fazer com cada indicador."; **um bloco por divergência** (nome do indicador e do sexo em texto, tabela Informado por você / Calculado pela plataforma (≈ quando aproximado) / Diferença, memória de cálculo expansível e três botões individuais **"Revisar os dados"**, **"Usar o valor calculado"**, **"Manter o valor informado"** — a decisão tomada aparece no bloco em texto); corpo com rolagem própria (`overflow-y-auto`, altura limitada à janela) e **rodapé fixo** com **"Revisar todos"**, **"Utilizar todos os calculados"**, **"Manter todos os informados"** e "Decidir depois" (fecha). Nenhum botão fica fora da tela a 360 px nem com letra 200%; alvos ≥ 44 px.
- Gatilhos em `ComeceVoce`: botão **"Conferir meus números"** (só com a caixa ligada e algo preenchido) e o botão **"Ver meus índices técnicos"** (confere antes de navegar; se houver divergência relevante sem decisão vigente, abre o aviso; ao fechar, segue para o destino). Nunca a cada tecla. Nunca vários diálogos em sequência: o diálogo lista **todas** as divergências relevantes pendentes de uma vez.
- "Revisar os dados" / "Revisar todos": fecha o diálogo, abre o painel e **leva o foco ao primeiro campo da fórmula** (e destaca com texto "Confira este campo" os campos usados, sem cor só), mostrando uma faixa "Depois de revisar, toque em Conferir meus números." — a nova verificação é a mesma ação de conferir. Se não houver mais divergência relevante, o diálogo não abre.
- "Usar o valor calculado" / "Manter o valor informado" (individuais e gerais) despacham `decidir`/`decidirVarias` (Tarefa 7), sem mexer no texto digitado; "Utilizar todos" e "Manter todos" valem para **as divergências relevantes pendentes** listadas no diálogo.
- Linguagem: nunca "incorreto", "errado", "erro".

- [ ] **Step 1: Testes que falham** (comportamento, via App): (a) com 3 divergências relevantes aparece **um** diálogo com os 3 blocos; (b) nenhuma divergência relevante → sem diálogo, só nota discreta quando for o caso; (c) decidir um item individualmente não afeta os outros; (d) cada ação geral aplica a todas as pendentes e fecha; (e) "Revisar" fecha e foca o campo certo; depois de corrigir os dados, "Conferir meus números" roda de novo e o diálogo some se tudo fechou, ou volta com as divergências que restarem; (f) a decisão "manter" não reabre o diálogo na próxima conferência com os mesmos dados e reabre se um dado da fórmula mudar; (g) `Esc` e foco: preso dentro, volta ao botão de origem; (h) rolagem interna e botões do rodapé sempre visíveis (capturas a 360 e 1280 px, também com letra 150% e 200%); (i) nenhum texto do diálogo contém "incorreto", "errado" ou "erro de digitação".
- [ ] **Step 2: Implementar. Step 3: `npm test`, `npm run typecheck`, capturas. Step 4: Commit** `feat: aviso consolidado de divergências com decisões individuais e ações gerais`.

---

### Task 10: Privacidade verdadeira, com guarda técnica

**Files:** Modify `src/components/ComeceVoce.tsx` (texto), `src/components/Rodape.tsx` se citar privacidade, `GUIA-TI.md`, `README.md`; Create `tests/privacidade.test.ts`.

- [ ] **Step 1: Auditoria (mostrar no relatório, com comandos e saídas)**: procurar em `src`, `index.html`, `dist` e `package.json` por `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `navigator.sendBeacon`, `EventSource`, `<img src` e `<script src` externos, `localStorage`, `document.cookie`, `indexedDB`, bibliotecas de analytics (`gtag`, `ga(`, `analytics`, `hotjar`, `matomo`, `plausible`, `sentry`), `import(` com URL; conferir o que `npm run verificar-dist` já barra; conferir onde o estado é guardado (`sessionStorage`, só no navegador, só na aba) e o que é guardado (números digitados, estados, depreciação, decisões; nunca identidade). Registrar a conclusão: o que **pode** ser afirmado e o que **não** (o site anfitrião pode ter rastreadores e registros de acesso próprios, fora da ferramenta).
- [ ] **Step 2: Texto** (substitui "Nada sai do seu aparelho."), revisado em português natural e verdadeiro, na linha de: **"Seus números ficam só no seu aparelho. Eles não são enviados à Scot nem a ninguém, e ninguém consegue consultá-los. A ferramenta não pede nome, e-mail nem login. Ao fechar esta aba, eles somem."** (confirme cada frase contra a auditoria; se alguma não se sustentar, tire ou ajuste; a palavra "anônima" só entra se houver como justificar; "ao fechar a aba somem" só se `sessionStorage` for a única forma de guarda). Posição: no início do painel "Comece por você", visível sem abrir nada. Repetir a mesma ideia, mais curta, junto ao botão "Limpar meus dados".
- [ ] **Step 3: Guarda automatizada** `tests/privacidade.test.ts`: varre `src` e `index.html` e falha se aparecer qualquer item da lista da auditoria; falha se `localStorage` ou `document.cookie` aparecerem; confere que o texto da página não promete o que a auditoria não sustenta (lista de frases proibidas: "criptograf", "servidor seguro", "armazenado com segurança", "anonimiz"); confere que `sessionStorage` só é lido/escrito em `src/state/pagina.ts` e `src/App.tsx` dentro de `try/catch`.
- [ ] **Step 4: Documentos**: `GUIA-TI.md` e `README.md` com a mesma descrição e a ressalva do site anfitrião; orientação à TI de **não** acrescentar rastreadores dentro da ferramenta.
- [ ] **Step 5: `npm test`, `npm run typecheck`, `npm run build && npm run verificar-dist`. Step 6: Commit** `feat: texto de privacidade verdadeiro e guarda técnica contra envio de dados`.

---

### Task 11: Botão "Voltar para o topo"

**Files:** Create `src/components/VoltarAoTopo.tsx`, `src/lib/useRolagem.ts`, `tests/voltar-ao-topo.test.tsx`; Modify `src/App.tsx`, `src/index.css` (posição e aparência com tokens), `scripts/capturas.mjs`.

**Interfaces:** `useRolouAlem(distancia: number): boolean` (ouve `scroll` passivo, atualiza só quando cruza o limite). `VoltarAoTopo` — `<button type="button" aria-label="Voltar para o topo da página">` com seta (SVG `currentColor` + texto "Topo" visível), fixo no **canto inferior direito**, afastado das bordas e acima do `env(safe-area-inset-bottom)`; aparece depois de **rolar mais de 1,5 tela** (ou 800 px, o que for menor — constante nomeada) e some no topo (`hidden`/não renderizado, não só transparente, para não ficar no foco); ao clicar, rola ao topo com `behavior: 'smooth'` **só se** `prefers-reduced-motion: no-preference`, senão `auto`, e **leva o foco para o início** (`h1`/primeiro link com `tabIndex={-1}`). Alvo ≥ 48 px, contraste ≥ 4,5:1 (token), foco visível, não cobre a barra nem o campo de busca nem botões fixos; no celular não cobre o botão "Buscar"/"Meus dados" (que ficam no alto) nem a caixa do aviso (o diálogo tem `z-index` acima).
- [ ] **Step 1: Testes que falham**: invisível no topo e logo após pequenas rolagens; aparece depois do limite; some ao voltar; clique chama `window.scrollTo` com `{ top: 0, behavior: 'smooth' }` (e `auto` com movimento reduzido); foco vai ao início; nome acessível; navegação por teclado (Tab alcança, Enter/Espaço ativam); não aparece com o diálogo aberto por cima (o diálogo cobre, foco preso). Capturas a 360 e 1280 px (rolando): não cobre rodapé nem "Ver meus índices técnicos"; em letra 200% não causa rolagem horizontal.
- [ ] **Step 2: Implementar. Step 3: `npm test`, `npm run typecheck`. Step 4: Commit** `feat: botão para voltar ao topo da página`.

---

### Task 12: Paleta equilibrada: fundo claro, verde na identidade e na navegação

**Files:** Modify `src/index.css` (tokens e regras), componentes que dependam do fundo escuro da página (`src/App.tsx`, `Cabecalho.tsx`, `BarraTopo.tsx`, `Tema.tsx`, `Recolhivel.tsx`, `CartoesDestaque.tsx`, `Rodape.tsx`, `Busca.tsx`, `ComeceVoce.tsx`) só com classes de token; `tests/contraste.test.ts`, `tests/tema.test.ts`; `scripts/capturas.mjs`.

- [ ] **Step 1: Direção** (proposta; aprovada pelo cliente com "equilibrada"): **fundo da página claro** (branco ou um cinza-esverdeado muito claro, por exemplo `#F4F7F5`); **cabeçalho, barra fixa de temas, título dos temas, cartões de destaque e rodapé em verde** (`#1f4836` e `#284e3c`) com texto branco; **cartões, gráficos, tabelas e campos em branco** com texto preto; dourado `#d39136` para o "Você", para o item ativo da barra e para filetes; `#c1802a` para contornos e apoios (já com uso: cumpre o minor "ouro-escuro sem uso"). Nada de bloco grande de verde atrás de conteúdo extenso: o verde marca a **estrutura** (cabeçalho, barra, cabeça de cada tema, cartões de destaque), a leitura longa fica sobre claro.
- [ ] **Step 2: Tokens**: separar o que hoje mistura "fundo da página" com "fundo escuro de componente" (por exemplo `--cor-pagina` e `--cor-texto-pagina` novos, mantendo `--cor-fundo`, `-fundo-2`, `-fundo-3` e `--cor-texto` para os blocos verdes) e migrar os `.tsx` com classes de token; **sem hex em `.tsx`**.
- [ ] **Step 3: Contraste**: atualizar `tests/contraste.test.ts` com todos os pares novos (texto preto e verde sobre o fundo claro ≥ 4,5:1; branco sobre verde ≥ 4,5:1; dourado sobre verde ≥ 3:1 como gráfico; anel de foco em claro e em verde; links; bordas ≥ 3:1), sem afrouxar nada.
- [ ] **Step 4: Capturas** (360, 768, 1280; letra 100%/200%; página fechada, tema aberto, painel preenchido, diálogo): conferir que a página **não** é toda verde, que o "Você" salta aos olhos e que a barra e os temas continuam claros de achar. `node scripts/capturas.mjs` sem erro.
- [ ] **Step 5: `npm test`, `npm run typecheck`, `npm run build && npm run verificar-dist`. Step 6: Commit** `feat: paleta equilibrada com fundo claro e verde na identidade e na navegação`.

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

### Task 13: Verificação completa, documentação e prévia

**Files:** Modify `scripts/capturas.mjs`, `GUIA-TI.md`, `README.md`, `CONTEXT.md`, `docs/superpowers/ledger/…` (cópia durável). `CLAUDE.md` **não** é alterado sem aval do cliente (pergunta na entrega).

- [ ] **Step 1:** `scripts/capturas.mjs`: acrescentar cenas com valores preenchidos e a caixa de cálculo marcada (360 e 1280), e a Tabela 24 com o bloco de posição; manter rolagem horizontal, alvos ≥ 44 px e fonte 150%/200%.
- [ ] **Step 2:** rodar e mostrar a saída real de: `npm run typecheck`, `npm test`, `npm run conferir-dados`, `npm run extrair-html -- --conferir`, `npm run build && npm run verificar-dist`, `node scripts/capturas.mjs`.
- [ ] **Step 3:** atualizar `GUIA-TI.md`, `README.md` (mesmo aviso de integridade no rodapé, no guia e no README; acrescentar: cálculo opcional e quais fórmulas, IEP sem corte de grupo, comparação percentual) e `CONTEXT.md` (estado, pendências: confirmar com a Scot a fórmula do custo por @ e a arroba de 15 kg, regra de arredondamento do percentual, `CLAUDE.md` desatualizado); copiar o ledger durável.
- [ ] **Step 4: Commit** `docs: guia, README e CONTEXT após paleta, percentual, cálculo e IEP`.
- [ ] **Step 5:** revisão independente do ramo desta etapa e uma onda única de correções (controlador).

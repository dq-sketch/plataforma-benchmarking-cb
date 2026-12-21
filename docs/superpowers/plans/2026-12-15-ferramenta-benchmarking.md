> **SUBSTITUÍDO:** este plano de 5 etapas foi substituído pelo plano vigente `docs/superpowers/plans/2026-12-16-pagina-unica.md` (página única com temas). Fica aqui só como histórico; não o execute.

# Ferramenta de posicionamento — Benchmarking Confina Brasil 2026: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** construir o aplicativo estático em que o pecuarista digita os indicadores da operação e vê sua posição em relação à amostra do Benchmarking Confina Brasil 2026 e aos estados.

**Arquitetura:** React + TypeScript sem servidor. Dados de referência num JSON versionado, conferido automaticamente contra o relatório-fonte. Lógica de comparação em funções puras testadas; telas e gráficos SVG próprios consomem essas funções. Saída: pasta `dist/` com caminhos relativos e nenhuma chamada externa.

**Stack:** Vite, React, TypeScript (strict), Tailwind CSS v4 (`@tailwindcss/vite`), Vitest + Testing Library + jsdom, `tsx` para scripts, `@fontsource/anton` e `@fontsource/barlow`. Gerenciador: npm. Sem biblioteca de gráficos.

**Spec:** `docs/superpowers/specs/2026-12-15-ferramenta-benchmarking-design.md` (fonte dos dados: `docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md`). Trabalhar na branch `claude/ferramenta-benchmarking`.

## Global Constraints
- Aplicativo estático: React + TypeScript + Vite, Tailwind; gráficos próprios em SVG; `dist/` com `index.html`, `base: './'`, **sem chamadas externas** (fontes empacotadas) e sem rastreadores.
- Interface em português do Brasil; usar o nome **GMC** (nunca "GCM"). Números exibidos com vírgula decimal.
- O produtor digita tudo: **nenhum cálculo automático** de indicador dele. Campo vazio = ausente, **nunca zero**.
- Bloqueia só: não numérico, ≤ 0, rendimento de carcaça > 100%. Fora de [mínimo, máximo] da amostra → aviso, não bloqueio.
- Machos e fêmeas **nunca misturados**; custos usam referência única (`amostra única`, vale para todos os animais).
- Nunca inventar mínimo, média, mediana, quartil ou n; nunca escrever "25% melhores/piores".
- Tolerância de comparação: meia unidade da última casa decimal da referência, intervalo `[ref − 0,5u, ref + 0,5u)`; `u = 10^-casas` do indicador (ref 1,6, casas 1 → 1,55 a 1,649 contam como "na referência").
- Dados só no navegador (memória + `sessionStorage`, chave `confina-benchmarking-2026`); nada enviado a servidor, sem cadastro/login.
- Cada número do JSON de referência é idêntico ao do relatório-fonte (verificado por script). Valores `-` do relatório = `null`; `*` = `amostraReduzida: true`.
- Cores do site: `#09171B #1A2D33 #14272C` (fundos escuros), `#DBBD8D #B39975 #BC7E36` (dourado/bege/cobre), `#1F4937` (verde), `#FEF9EF` (creme). Fontes: Anton (títulos), Barlow empacotada; Bahnschrift só como primeira opção da lista de fontes (não empacotada). Áreas de gráfico em fundo claro; texto ≥ 4,5:1, elementos gráficos ≥ 3:1.
- Tarefas de tela (8–13) seguem o fluxo `ui-consistency`: `finding-patterns` antes da Tarefa 8 (projeto novo: a referência é o site e o `index.css` da Tarefa 8) e `verifying` ao fim de cada tarefa de tela. Valores visuais ficam só em `src/index.css`.
- Commits na branch `claude/ferramenta-benchmarking`, mensagens em português, terminando com as linhas de atribuição exigidas pela sessão. Não criar PR sem pedido do cliente.

## Review Focus
1. Formatos de número digitados no celular brasileiro: `1,6`, `1.6`, `1.234,5`, `1e3`, espaços, `R$ 14,44` — esperado: os três primeiros lidos corretamente; os demais recusados com mensagem clara (Tarefa 4).
2. Média = mediana (GMD 1,6/1,6) e média < mediana (eficiência biológica das fêmeas 173,8/174,0): rótulos da régua não se sobrepõem e "entre a mediana e a média" funciona nos dois sentidos (Tarefas 5 e 12).
3. Fronteiras da tolerância com ponto flutuante (`1.55` e `1.65` digitados): `1,55` conta como na referência e `1,65` como acima (Tarefa 5).
4. `sessionStorage` indisponível (lança erro), vazio ou corrompido: o aplicativo abre vazio, sem quebrar (Tarefa 7).
5. Produtor sem UF/"outro estado", ou que desmarca fêmeas depois de digitar valores delas, ou que só preencheu indicadores sem dado estadual: resultados e gráfico coerentes, sem erro nem dados da categoria desmarcada (Tarefas 7 e 13).

---

### Task 1: Esqueleto do projeto, testes e verificação do `dist/`

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.gitignore`, `src/main.tsx`, `src/App.tsx`, `tests/setup.ts`, `tests/fumaca.test.tsx`, `scripts/verificar-dist.mjs`

**Interfaces:**
- Produces: scripts npm `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`), `typecheck`, `verificar-dist`, `conferir-dados` (`tsx scripts/conferir-dados.ts`, criado na Tarefa 3). `App` (componente padrão sem props). `vite.config.ts` com `base: './'` e config do Vitest (`environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']` com `@testing-library/jest-dom`).

- [ ] **Step 1: Escrever o teste de fumaça** em `tests/fumaca.test.tsx`: renderiza `<App />` e espera `getByRole('heading', { level: 1, name: 'Onde minha propriedade está posicionada em relação aos resultados do Confina Brasil?' })`.
- [ ] **Step 2: Rodar `npx vitest run`** e confirmar que falha (sem projeto/componente).
- [ ] **Step 3: Criar o esqueleto** (dependências listadas na Stack; `tsconfig` strict com `resolveJsonModule`; `App` com o `h1` acima; `index.html` com `lang="pt-BR"`, título "Benchmarking Confina Brasil 2026 — Onde estou?" e `viewport`).
- [ ] **Step 4: Implementar `scripts/verificar-dist.mjs`**: lê todos os arquivos de `dist/`; falha (exit 1, listando arquivo e trecho) se `index.html` tiver `src="/` ou `href="/` (caminho absoluto) ou se qualquer arquivo texto contiver `http://`/`https://` fora de `www.w3.org` e `react.dev/errors`.
- [ ] **Step 5: Verificar**: `npm test` passa; `npm run build && npm run verificar-dist` termina com "dist ok" e código 0.
- [ ] **Step 6: Commit** `chore: esqueleto do projeto, testes e verificação do dist`.

---

### Task 2: Tipos e metadados dos indicadores

**Files:**
- Create: `src/data/tipos.ts`, `src/data/indicadores.ts`, `tests/indicadores.test.ts`

**Interfaces:**
- Produces (`tipos.ts`): `Direcao = 'maior'|'menor'|'neutro'`; `Grupo = 'machos'|'femeas'|'custos'`; `Categoria = 'machos'|'femeas'`; `IndicadorId = 'peso_entrada'|'peso_saida'|'dias_cocho'|'cms'|'gmd'|'gmc'|'rc'|'ca'|'eb'|'custo_nutricional'|'custo_operacional'|'diaria'|'custo_arroba'`; `Indicador { id; nome; unidade; casas: number; direcao: Direcao; grupo: 'zootecnico'|'custo'; ajuda: string; nota: string | null }`; `Estatistica { min; media; mediana; max; q1; q3; n }` (todos `number | null`); `ValorEstado { valor: number | null; amostraReduzida: boolean }`; `BaseReferencia { edicao: string; amostra: { machos; femeas; unica: Partial<Record<IndicadorId, Estatistica>> }; estados: Record<Grupo, Record<string, Partial<Record<IndicadorId, ValorEstado>>>>; mediaGeralEstados: Record<Grupo, Partial<Record<IndicadorId, number>>>; depreciacao: { inclui: number; naoInclui: number } }`.
- Produces (`indicadores.ts`): `INDICADORES: Indicador[]` (13, na ordem do id acima); `indicadorPorId(id: IndicadorId): Indicador`; `INDICADORES_ZOOTECNICOS: Indicador[]`; `INDICADORES_CUSTOS: Indicador[]`; `UFS: { sigla: string; nome: string }[]` (AC Acre, BA Bahia, ES Espírito Santo, GO Goiás, MA Maranhão, MG Minas Gerais, MS Mato Grosso do Sul, MT Mato Grosso, PA Pará, PI Piauí, PR Paraná, RJ Rio de Janeiro, RO Rondônia, RS Rio Grande do Sul, SC Santa Catarina, SP São Paulo, TO Tocantins).

Valores fixos (nome · unidade · casas · direção):
peso_entrada "Peso de entrada" · kg · 1 · neutro — peso_saida "Peso de saída" · kg · 1 · neutro — dias_cocho "Dias de cocho" · dias · 1 · neutro (nota: "Não é classificado como melhor ou pior.") — cms "Consumo de matéria seca" · kg MS/cab./dia · 1 · neutro — gmd "Ganho médio diário (GMD)" · kg/cab./dia · 1 · maior — gmc "Ganho de carcaça médio (GMC)" · kg/cab./dia · 1 · maior — rc "Rendimento de carcaça" · % · 1 · maior — ca "Conversão alimentar" · kg MS/kg PV · 1 · menor — eb "Eficiência biológica" · kg MS/@ · 1 · menor (nota: "Depende do peso, dos dias de cocho, da categoria e da genética; compare com a sua realidade.") — custo_nutricional "Custo nutricional" · R$/cab./dia · 2 · menor — custo_operacional "Custo operacional" · R$/cab./dia · 2 · menor — diaria "Diária" · R$/cab./dia · 2 · menor (nota: "Interprete junto com o desempenho: menor diária nem sempre é melhor.") — custo_arroba "Custo por @ produzida" · R$/@ · 2 · menor. `ajuda` de `gmc` e `eb` termina com "Use o mesmo critério que você usa na gestão da operação."; `eb` diz "Quilos de matéria seca consumidos para produzir uma arroba de carcaça. Menor é melhor."; `gmc` diz "Quilos de carcaça ganhos por animal por dia."; os demais têm uma frase curta com a definição do relatório.

- [ ] **Step 1: Escrever `tests/indicadores.test.ts`**: 13 indicadores; `indicadorPorId('gmc').nome === 'Ganho de carcaça médio (GMC)'`; direções conforme a lista (`gmd`,`gmc`,`rc` maior; `ca`,`eb`,custos menor; `peso_entrada`,`peso_saida`,`dias_cocho`,`cms` neutro); `casas` 2 só nos quatro custos e 1 nos demais; nenhum id contém `idade` nem `pcq`; `UFS` tem 17 entradas únicas; nenhum texto contém "GCM".
- [ ] **Step 2: Rodar** `npx vitest run tests/indicadores.test.ts` e ver falhar.
- [ ] **Step 3: Implementar** `tipos.ts` e `indicadores.ts` com os valores acima.
- [ ] **Step 4: Rodar** o teste e `npm run typecheck`; ambos passam.
- [ ] **Step 5: Commit** `feat: tipos e metadados dos indicadores`.

---

### Task 3: Dados de referência e conferência automática

**Files:**
- Create: `src/data/benchmarking-2026.json`, `src/data/base.ts`, `scripts/conferir-dados.ts`, `tests/dados.test.ts`, `tests/conferir-dados.test.ts`

**Interfaces:**
- Consumes: tipos da Tarefa 2.
- Produces (`base.ts`): `base2026: BaseReferencia`; `estatisticaDaAmostra(base: BaseReferencia, grupo: Grupo, id: IndicadorId): Estatistica | null` (`'custos'` lê `amostra.unica`); `mediasEstaduais(base, grupo: Grupo, id): { uf: string; valor: number; amostraReduzida: boolean }[]` (omite `valor: null`); `mediaGeralEstados(base, grupo: Grupo, id): number | null`.
- Produces (`scripts/conferir-dados.ts`): `conferirDados(mdTexto: string, base: BaseReferencia): string[]` (lista de divergências, `[]` se idêntico); executado como script lê `docs/fonte/...md` e `src/data/benchmarking-2026.json`, imprime divergências e sai com código 1 se houver.

Conteúdo do JSON (transcrever do relatório; nada além disso): estatísticas `min/media/mediana/max` de `machos` (Tabelas 18 e 20) e `femeas` (19 e 21) para `peso_entrada, peso_saida, dias_cocho, cms, gmd, gmc, ca, eb, rc` (ignorar linhas de idade; "GCM" da tabela = `gmc`); `unica` (Tabela 29) para `custo_nutricional, custo_operacional, diaria, custo_arroba`; `q1`, `q3`, `n` sempre `null`. `estados.machos` (Tabela 22) e `estados.femeas` (Tabela 23) com `peso_entrada, peso_saida, dias_cocho, gmd, gmc, cms, eb, rc` (`*` → `amostraReduzida: true` para a linha inteira; `-` → `valor: null`); `estados.custos` (Figura 60) com `custo_nutricional, custo_operacional, diaria`. `mediaGeralEstados`: linha "Geral" das Tabelas 22/23 e da Figura 60 (nutricional 12,50; operacional 2,17; diária **14,67**). `depreciacao: { inclui: 2.35, naoInclui: 1.82 }`.

- [ ] **Step 1: Escrever `tests/dados.test.ts`** com valores exatos: machos `gmd` = `{min:1.3, media:1.6, mediana:1.6, max:2.2}`; fêmeas `eb` = `{min:141.2, media:173.8, mediana:174.0, max:208.6}`; `unica.diaria` = `{min:10.54, media:14.44, mediana:14.30, max:21.00}`; `unica.custo_arroba.mediana === 215`; `estatisticaDaAmostra(base,'custos','diaria')` igual a `unica.diaria`; machos MT `eb` = 140.8 e `amostraReduzida` false; fêmeas ES `rc` 51.1 com `amostraReduzida` true; machos PR `cms` e `eb` com `valor: null`; machos SC `peso_entrada` `null`; `mediasEstaduais(base,'machos','peso_entrada')` não contém SC; `mediaGeralEstados(base,'custos','diaria') === 14.67` e `unica.diaria.media === 14.44`; `depreciacao` 2.35/1.82; invariantes para toda estatística: `min ≤ mediana ≤ max`, `min ≤ media ≤ max`, `q1`/`q3`/`n` nulos; nenhuma estatística de custo em `machos`/`femeas`; nenhum estado em `estados.custos` com `peso_entrada`.
- [ ] **Step 2: Escrever `tests/conferir-dados.test.ts`**: com o `.md` real e a base real, `conferirDados` devolve `[]`; cópia da base com `machos.gmd.mediana = 1.7` devolve ≥ 1 divergência contendo "Tabela 20" e "GMD"; cópia com `estados.femeas.ES.rc.amostraReduzida = false` devolve divergência; a linha "Geral" de cada tabela estadual coincide com a média da amostra do mesmo grupo/indicador (exceto `diaria` em custos, 14,67 × 14,44, que o conferidor trata explicitamente).
- [ ] **Step 3: Rodar** e ver falhar.
- [ ] **Step 4: Transcrever** o JSON e implementar `base.ts`.
- [ ] **Step 5: Implementar `conferirDados`**: localizar tabelas pela legenda (`**Tabela N.` / `**Figura 60.`), converter células pt-BR (`379,9` → 379.9; `-` → null; sufixo `*` no estado), comparar célula a célula e devolver mensagens "Tabela N / estado / indicador: relatório X ≠ JSON Y"; ler 2,35 e 1,82 do texto da seção 3.6.2.3.
- [ ] **Step 6: Rodar** `npm test` e `npm run conferir-dados` (saída "dados conferidos: 0 divergências").
- [ ] **Step 7: Commit** `feat: dados de referência do Benchmarking 2026 com conferência automática`.

---

### Task 4: Leitura e validação dos números digitados

**Files:**
- Create: `src/lib/numero.ts`, `src/lib/validacao.ts`, `tests/numero.test.ts`, `tests/validacao.test.ts`

**Interfaces:**
- Consumes: `Indicador`, `Estatistica`.
- Produces: `lerNumero(texto: string): number | null` (`null` para vazio ou ilegível); `validarEntrada(texto: string, ind: Indicador, est: Estatistica | null): ResultadoEntrada` com `ResultadoEntrada = { estado: 'vazio' } | { estado: 'invalido'; motivo: string } | { estado: 'ok'; valor: number; aviso: string | null }`.

Regras: apara espaços; um só separador (`,` ou `.`) é decimal; com os dois, o último é o decimal e o outro é milhar (`1.234,5` e `1,234.5` → 1234.5); formas ambíguas (`1,6,2`, `1.234.567`), letras, notação científica (`1e3`) e sinal "R$" → ilegível. Mensagens exatas: ilegível → "Digite um número."; texto com "R$" ou unidade → "Digite só o número, sem R$ ou unidade."; ≤ 0 → "O valor precisa ser maior que zero."; `rc` > 100 → "O rendimento não pode passar de 100%."; fora de [min,max] da amostra → aviso "Confira o valor: ele está fora do que o Confina Brasil observou." (sem bloquear).

- [ ] **Step 1: Escrever os testes**: `lerNumero`: `'1,6'`→1.6, `'1.6'`→1.6, `'14,44'`→14.44, `'1.234,5'`→1234.5, `'1,234.5'`→1234.5, `'  380 '`→380, `''`→null, `'   '`→null, `'abc'`→null, `'1e3'`→null, `'1,6,2'`→null. `validarEntrada`: `''` → `vazio`; `'0'` e `'-3'` → invalido "O valor precisa ser maior que zero."; `'R$ 14,44'` → invalido "Digite só o número, sem R$ ou unidade."; rc `'100'` ok, `'100,1'` invalido; GMD machos `'1,8'` ok sem aviso; GMD machos `'2,5'` ok com o aviso exato; `'1,3'` (= mínimo) e `'2,2'` (= máximo) sem aviso; `est = null` → nunca avisa.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** `lerNumero` (regex estrita, sem `parseFloat` frouxo) e `validarEntrada`.
- [ ] **Step 4: Rodar** os testes; passam.
- [ ] **Step 5: Commit** `feat: leitura e validação dos números digitados`.

---

### Task 5: Comparação com a amostra

**Files:**
- Create: `src/lib/comparacao.ts`, `tests/comparacao.test.ts`

**Interfaces:**
- Consumes: `Indicador`, `Estatistica`, `indicadorPorId`, `base2026`, `estatisticaDaAmostra`.
- Produces: `type Relacao = 'abaixo'|'igual'|'acima'`; `relacionar(valor: number, referencia: number, casas: number): Relacao`; `type Julgamento = 'favoravel'|'intermediario'|'desfavoravel'|'neutro'|'sem_referencia'`; `interface Comparacao { veredito: 'melhor_ambas'|'entre'|'pior_ambas'|'na_mediana'|'sem_referencia'; julgamento: Julgamento; foraDoIntervalo: 'abaixo_min'|'acima_max'|null; titulo: string; apoio: string | null }`; `compararComAmostra(valor: number, ind: Indicador, est: Estatistica | null): Comparacao`.

Regras: `relacionar` aplica a tolerância `[ref − 0,5u, ref + 0,5u)` sem erro de ponto flutuante (escalar para inteiros/epsilon): ref 1,6 casas 1 → `1.55`: igual, `1.549`: abaixo, `1.649`: igual, `1.65`: acima. `est` nulo ou `mediana` nula → `sem_referencia`, título "Sem referência disponível", apoio nulo. Com `direcao ≠ neutro`: relação com a mediana "na_mediana" tem prioridade (título "Na mediana", julgamento `intermediario`); senão melhor que mediana **e** média (fora da tolerância nas duas) → `melhor_ambas`/`favoravel` "Melhor que a mediana e a média"; pior que ambas → `pior_ambas`/`desfavoravel` "Pior que a mediana e a média"; demais → `entre`/`intermediario` "Entre a mediana e a média". "Melhor" = acima para `maior`, abaixo para `menor`. Com `media` nula usa só a mediana: títulos "Melhor que a mediana", "Pior que a mediana", "Na mediana". Neutro: julgamento `neutro`, títulos "Acima da mediana e da média", "Abaixo da mediana e da média", "Entre a mediana e a média", "Na mediana". `apoio`: melhor que a mediana → "Melhor que pelo menos metade das propriedades da amostra"; pior → "Pior que pelo menos metade das propriedades da amostra"; neutro → "Maior que o valor de pelo menos metade das propriedades da amostra" / "Menor que o valor de pelo menos metade das propriedades da amostra"; na mediana → `null`. `foraDoIntervalo`: `valor < min` → `abaixo_min`; `valor > max` → `acima_max` (sem tolerância; igual ao limite não é fora).

- [ ] **Step 1: Escrever `tests/comparacao.test.ts`** com os dados reais (`estatisticaDaAmostra(base2026, 'machos', 'gmd')` etc.): fronteiras de `relacionar` acima; também casas 2, ref 14.30: `14.295` igual, `14.305` acima. GMD machos (mediana 1,6, média 1,6): `1.8` → `melhor_ambas`, `favoravel`, título "Melhor que a mediana e a média", apoio "Melhor que pelo menos metade das propriedades da amostra"; `1.4` → `pior_ambas`; `1.6` → `na_mediana`; `2.5` → `foraDoIntervalo === 'acima_max'`; `1.3` → `null`. EB fêmeas (média 173,8 < mediana 174,0, `menor`): `170` → `melhor_ambas`; `180` → `pior_ambas`; `173.9` → `entre` (abaixo da mediana, acima da média). Peso de entrada machos `400` → `neutro`, título "Acima da mediana e da média". `est = null` → `sem_referencia`, título "Sem referência disponível". Média nula: `{min:1,media:null,mediana:2,max:3,q1:null,q3:null,n:null}` com `maior`, valor 2.5 → título "Melhor que a mediana". Nenhuma saída contém "25%".
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** `relacionar` e `compararComAmostra` conforme as regras.
- [ ] **Step 4: Rodar** os testes; passam.
- [ ] **Step 5: Commit** `feat: comparação do valor do produtor com a amostra`.

---

### Task 6: Barras da comparação entre estados

**Files:**
- Create: `src/lib/estados.ts`, `tests/estados.test.ts`

**Interfaces:**
- Consumes: `BaseReferencia`, `Grupo`, `Indicador`, `mediasEstaduais`, `mediaGeralEstados`, `UFS`.
- Produces: `indicadoresComDadoEstadual(base: BaseReferencia, grupo: Grupo): IndicadorId[]` (na ordem de `INDICADORES`); `interface BarraEstado { chave: string; rotulo: string; valor: number; tipo: 'estado'|'voce'; amostraReduzida: boolean; destacada: boolean }`; `montarBarras(base: BaseReferencia, grupo: Grupo, ind: Indicador, valorProdutor: number | null, ufProdutor: string | null): { barras: BarraEstado[]; mediaGeral: number | null; ufsSemDado: string[] }`.

Regras: ordem pelo valor, "melhor no topo" (`maior`: decrescente; `menor`: crescente; neutro: decrescente); a barra do produtor (`chave: 'voce'`, `rotulo: 'Sua propriedade'`) entra na posição do valor, depois de estados com valor igual; `destacada` só na barra do estado igual a `ufProdutor` (`'OUTRO'` ou `null` → nenhuma); estados sem dado ficam fora de `barras` e em `ufsSemDado`.

- [ ] **Step 1: Escrever `tests/estados.test.ts`**: `indicadoresComDadoEstadual(base2026,'machos')` contém `eb` e não contém `ca` nem `custo_arroba`; `('custos')` = `['custo_nutricional','custo_operacional','diaria']`. Machos `eb` (menor): três primeiras barras PA (136,9), RO (139,6), MT (140,8); `ufsSemDado` = `['PR']`; `mediaGeral === 147.3`. Com `valorProdutor = 145.9` e `ufProdutor = 'MG'`: a barra `voce` fica entre SC (145,0) e MA (148,8) e só MG tem `destacada: true`. Machos `peso_entrada` (neutro): primeira barra TO (418,6); SC fora (`ufsSemDado` contém SC). Fêmeas `rc`: ES com `amostraReduzida: true`. Custos `diaria`: `mediaGeral === 14.67`. `ufProdutor = 'OUTRO'` → nenhuma destacada; `valorProdutor = null` → nenhuma barra `voce`.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** `indicadoresComDadoEstadual` e `montarBarras`.
- [ ] **Step 4: Rodar** os testes; passam.
- [ ] **Step 5: Commit** `feat: montagem das barras por estado`.

---

### Task 7: Estado do formulário e persistência

**Files:**
- Create: `src/state/formulario.ts`, `tests/formulario.test.ts`

**Interfaces:**
- Consumes: `IndicadorId`, `Grupo`, `indicadorPorId`, `validarEntrada`, `INDICADORES_ZOOTECNICOS`, `INDICADORES_CUSTOS`.
- Produces: `interface EstadoFormulario { etapa: 1|2|3|4|5; categorias: { machos: boolean; femeas: boolean }; uf: string | null; depreciacao: 'sim'|'nao'|'nao_sei'|null; valores: Record<Grupo, Partial<Record<IndicadorId, string>>> }`; `ESTADO_INICIAL: EstadoFormulario` (etapa 1, nenhuma categoria, tudo vazio); `type Acao = { tipo: 'definirCategorias'; machos: boolean; femeas: boolean } | { tipo: 'definirUf'; uf: string | null } | { tipo: 'definirDepreciacao'; valor: 'sim'|'nao'|'nao_sei'|null } | { tipo: 'definirValor'; grupo: Grupo; id: IndicadorId; texto: string } | { tipo: 'irParaEtapa'; etapa: 1|2|3|4|5 } | { tipo: 'limpar' }`; `reduzir(e: EstadoFormulario, a: Acao): EstadoFormulario`; `interface Preenchido { grupo: Grupo; id: IndicadorId; valor: number }`; `indicadoresPreenchidos(e: EstadoFormulario): Preenchido[]` (só categorias marcadas + `custos`; só entradas com `estado: 'ok'`; ordem: machos, fêmeas, custos, na ordem de `INDICADORES`); `contagem(e): { preenchidos: number; total: number }` (`total` = 9 por categoria marcada + 4); `carregarEstado(storage: Pick<Storage,'getItem'>): EstadoFormulario`; `salvarEstado(storage: Pick<Storage,'setItem'>, e: EstadoFormulario): void`; chave `'confina-benchmarking-2026'`.

Regras: `irParaEtapa(≥ 2)` só com ao menos uma categoria; `irParaEtapa(≥ 3)` só com `contagem.preenchidos ≥ 1` (senão devolve o estado inalterado); desmarcar uma categoria mantém os textos digitados, mas ela sai de `indicadoresPreenchidos` e de `contagem`; `limpar` volta a `ESTADO_INICIAL`; `carregarEstado` devolve `ESTADO_INICIAL` se `getItem` lançar, devolver `null`, JSON inválido ou formato inesperado (etapa fora de 1–5, `valores` ausente).

- [ ] **Step 1: Escrever `tests/formulario.test.ts`**: ir para a etapa 2 sem categoria → inalterado; depois de `definirCategorias({machos:true,femeas:false})` → etapa 2 permitida; etapa 3 com 0 preenchidos → inalterado; `definirValor(machos,'gmd','1,8')` + etapa 3 → permitida; `definirValor(machos,'gmd','abc')` não conta; valor vazio nunca aparece em `indicadoresPreenchidos` (nunca 0); marcar só fêmeas após digitar em machos → `indicadoresPreenchidos` sem machos e `contagem.total === 13`; ambas → `total === 22`; `limpar` → `ESTADO_INICIAL`; ida e volta `salvarEstado`/`carregarEstado` com um storage em memória; `carregarEstado` com `getItem` que lança, com `'{'`, com `'{"etapa":9}'` e com `null` → `ESTADO_INICIAL`.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** o estado conforme as regras.
- [ ] **Step 4: Rodar** os testes; passam.
- [ ] **Step 5: Commit** `feat: estado do formulário com persistência na sessão`.

---

### Task 8: Fundação visual (tokens, fontes, logos, cabeçalho e etapas)

**Files:**
- Create: `src/index.css`, `src/lib/contraste.ts`, `src/components/Cabecalho.tsx`, `src/components/Etapas.tsx`, `src/assets/` (logos), `scripts/capturas.mjs`, `tests/contraste.test.ts`, `tests/etapas.test.tsx`
- Modify: `src/main.tsx`, `src/App.tsx`

**Interfaces:**
- Produces: `razaoContraste(hexA: string, hexB: string): number` (WCAG); variáveis CSS `--cor-*` em `src/index.css` (`@theme`: fundo escuro, fundo do gráfico `#FEF9EF`, texto, dourado, cobre `#BC7E36` para "Você", verde `#1F4937`, linha dourada); fontes (`Anton` 400, `Barlow` 400/500/700 via `@fontsource`; pilha `Bahnschrift, 'Barlow', sans-serif`); `Cabecalho()`; `Etapas({ etapa, etapaMaxima, aoIr }: { etapa: 1|2|3|4|5; etapaMaxima: 1|2|3|4|5; aoIr: (e: 1|2|3|4|5) => void })` com rótulos "1. Categorias", "2. Indicadores", "3. Resultados", "4. Amostra geral", "5. Estados"; etapa atual com `aria-current="step"`; etapas acima de `etapaMaxima` com `aria-disabled="true"` e sem ação.
- Consumes: logos do site, baixados uma vez e guardados em `src/assets`.

- [ ] **Step 1: Escrever `tests/contraste.test.ts`**: lê `src/index.css`, extrai as variáveis `--cor-*` e verifica ≥ 4,5 para texto creme sobre fundo escuro, dourado sobre fundo escuro, texto escuro sobre creme e verde sobre creme, e ≥ 3 para cobre sobre creme; `razaoContraste('#000000','#FFFFFF')` ≈ 21. **Escrever `tests/etapas.test.tsx`** com os rótulos na ordem, `aria-current` na atual, desabilitadas acima de `etapaMaxima` e `aoIr` chamado só nas habilitadas.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Baixar os logos** (`curl -sSL -o src/assets/confina-brasil.webp https://confinabrasil.com/wp-content/uploads/2025/09/Confina-Brasil-br.webp` e o análogo `scot-consultoria.webp` com `.../Scot-Consultoria.webp`); conferir tipo e tamanho com `file`. Se um download falhar, o `Cabecalho` usa o nome em texto e o problema é registrado no commit.
- [ ] **Step 4: Implementar** `contraste.ts`, `index.css`, `Cabecalho` (fundo escuro, linhas finas douradas, logos, título em Anton) e `Etapas`; ligar no `App` mantendo o `h1` da Tarefa 1.
- [ ] **Step 5: Implementar `scripts/capturas.mjs`**: abre `dist/index.html` servido por `vite preview` com o Chromium já instalado (`require('playwright')`, sem instalar) em 360, 768 e 1280 px, grava PNGs em `capturas/` (ignorado no git) e falha se `scrollWidth > innerWidth` em qualquer largura.
- [ ] **Step 6: Verificar**: `npm test` passa; `npm run build && npm run verificar-dist && node scripts/capturas.mjs`; olhar as capturas (cabeçalho legível, etapas sem estourar no celular).
- [ ] **Step 7: Commit** `feat: identidade visual, cabeçalho e navegação por etapas`.

---

### Task 9: Etapas 1 e 2 (categorias e preenchimento)

**Files:**
- Create: `src/components/Passo1Categorias.tsx`, `src/components/Passo2Indicadores.tsx`, `src/components/Campo.tsx`, `tests/passo1.test.tsx`, `tests/campo.test.tsx`, `tests/passo2.test.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `EstadoFormulario`, `Acao`, `reduzir`, `contagem`, `carregarEstado`, `salvarEstado`, `validarEntrada`, `estatisticaDaAmostra`, `base2026`, `UFS`, `INDICADORES_*`.
- Produces: `Passo1Categorias({ estado, despachar }: { estado: EstadoFormulario; despachar: (a: Acao) => void })`; `Passo2Indicadores({ estado, despachar })`; `Campo({ indicador, estatistica, valor, aoMudar }: { indicador: Indicador; estatistica: Estatistica | null; valor: string; aoMudar: (texto: string) => void })`. `App` usa `useReducer(reduzir, carregarEstado(sessionStorage))` e salva a cada mudança (se `sessionStorage` lançar erro ao salvar, ignora); `etapaMaxima` da `Etapas` é calculada no `App`: 1 sem categoria marcada; 2 com categoria e 0 preenchidos; 5 com ao menos 1 preenchido; as etapas 4 e 5 mostram o componente temporário `EmConstrucao` (removido na Tarefa 13).

Comportamento: etapa 1 tem três opções "Machos", "Fêmeas", "Ambas" (Ambas marca as duas) e a lista de UF ("Não informar", as 17 UFs, "Outro estado" = `'OUTRO'`); botão "Continuar" desabilitado sem categoria. Etapa 2: uma aba por categoria marcada ("Machos", "Fêmeas") com grupos "Pesos e prazos" (`peso_entrada, peso_saida, dias_cocho`), "Desempenho" (`gmd, gmc, rc`), "Alimentação" (`cms, ca, eb`) e um bloco "Custos da operação" (`custo_nutricional, custo_operacional, diaria, custo_arroba`) com a pergunta "Seu custo operacional inclui depreciação?" (Sim / Não / Não sei); contador "x de y indicadores preenchidos"; botão "Ver resultados" desabilitado com 0. `Campo` mostra nome, unidade, `ajuda`, `inputMode="decimal"`, erro (`role="alert"`) para `invalido` e aviso (`role="status"`) para `ok` com aviso; vazio não mostra mensagem.

- [ ] **Step 1: Escrever os testes**: Passo1 — "Continuar" desabilitado inicialmente; escolher "Ambas" despacha `definirCategorias` com as duas `true`; a lista de UF tem 19 opções (Não informar + 17 + Outro estado). Campo — rótulo com nome e unidade, `ajuda` visível; digitar `abc` mostra "Digite um número."; `14,44` sem mensagens; `2,5` em GMD machos mostra o aviso exato e não o erro. Passo2 — só abas das categorias marcadas; com "Ambas" e só um valor de fêmeas o contador diz "1 de 22 indicadores preenchidos"; trocar de aba preserva valores; "Ver resultados" desabilitado com 0 e habilitado com 1; as três opções de depreciação existem no bloco de custos.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** `Campo`, `Passo1Categorias`, `Passo2Indicadores` e a ligação no `App` (persistência com `salvarEstado`, `limpar` num link "Começar de novo").
- [ ] **Step 4: Rodar** `npm test`; passam. Build + `verificar-dist` + capturas (preencher via `sessionStorage` na captura) e olhar 360/768/1280 px: alvos de toque ≥ 44 px, nenhum rolamento horizontal.
- [ ] **Step 5: Commit** `feat: etapas de categorias e preenchimento`.

---

### Task 10: Etapa 3 (resultados em cartões)

**Files:**
- Create: `src/lib/formato.ts`, `src/components/Selo.tsx`, `src/components/NotaDepreciacao.tsx`, `src/components/Passo3Resumo.tsx`, `tests/formato.test.ts`, `tests/passo3.test.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `indicadoresPreenchidos`, `compararComAmostra`, `estatisticaDaAmostra`, `indicadorPorId`, `base2026`.
- Produces: `formatarNumero(valor: number, casas: number): string` (pt-BR: `1.6, 1` → "1,6"; `14.3, 2` → "14,30"; `1234.5, 1` → "1.234,5"); `Selo({ julgamento }: { julgamento: Julgamento })` com textos "Favorável", "Intermediário", "Desfavorável", "Sem julgamento", "Sem referência" (texto + forma, nunca só cor); `NotaDepreciacao({ resposta }: { resposta: EstadoFormulario['depreciacao'] })` ("Média de quem inclui depreciação: R$ 2,35 · de quem não inclui: R$ 1,82", com a que corresponde à resposta em negrito); `Passo3Resumo({ estado, despachar })`.

Comportamento: cartões agrupados em "Machos", "Fêmeas", "Custos da operação"; cada cartão: nome, unidade, valor formatado, selo, `titulo`, `apoio`, nota do indicador (`ind.nota`) e, se houver, o aviso de fora do intervalo ("Confira o valor: ele está fora do que o Confina Brasil observou."); `custo_operacional` mostra `NotaDepreciacao`; faixa de resumo "x favoráveis · y intermediários · z desfavoráveis" contando só indicadores com direção; botões "Voltar e editar" (etapa 2) e "Ver comparação" (etapa 4).

- [ ] **Step 1: Escrever os testes**: `formatarNumero` (três casos acima); Passo3 com machos `gmd='1,8'` → cartão "Ganho médio diário (GMD)", selo "Favorável", título "Melhor que a mediana e a média"; fêmeas `eb='180'` → "Desfavorável" e a nota da eficiência biológica; machos `peso_entrada='400'` → selo "Sem julgamento"; custos `diaria='14,44'` com a nota da diária; `custo_operacional` com depreciação `'sim'` → "R$ 2,35" em negrito; só machos marcados com valores de fêmeas digitados → nenhum cartão de fêmeas; indicador vazio → sem cartão; faixa de resumo conta apenas indicadores com direção.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** `formato.ts`, `Selo`, `NotaDepreciacao`, `Passo3Resumo`; ligar a etapa 3 no `App`.
- [ ] **Step 4: Rodar** `npm test`; passam. Build + `verificar-dist` + capturas da etapa 3 com dados de exemplo; olhar 360/768/1280 px.
- [ ] **Step 5: Commit** `feat: etapa de resultados em cartões`.

---

### Task 11: Ponto de parada — prévia privada para o cliente

**Files:**
- Nenhum arquivo de código novo.

- [ ] **Step 1: Verificar tudo**: `npm test && npm run typecheck && npm run conferir-dados && npm run build && npm run verificar-dist` sem erros.
- [ ] **Step 2: Publicar a prévia privada**: ler o guia `pages` do servidor de artefatos e publicar o conteúdo de `dist/` como página privada (`index.html` e a pasta de arquivos), conferindo no resultado que o endereço é privado e que a página abre (etapas 1 a 3 funcionam; etapas 4 e 5 mostram "Em construção").
- [ ] **Step 3: Parar e pedir a validação do cliente** (link da prévia + o que olhar: cabeçalho e cores, preenchimento no celular, mensagens dos resultados). **Não iniciar a Tarefa 12 antes da resposta.** Registrar os ajustes pedidos como correções nas tarefas 8–10 antes de seguir.

---

### Task 12: Régua e etapa 4 (comparação com a amostra)

**Files:**
- Create: `src/lib/regua.ts`, `src/components/Regua.tsx`, `src/components/Passo4Amostra.tsx`, `tests/regua.test.ts`, `tests/regua-componente.test.tsx`, `tests/passo4.test.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `Estatistica`, `Indicador`, `Comparacao`, `compararComAmostra`, `formatarNumero`, `Selo`, `NotaDepreciacao`, `indicadoresPreenchidos`.
- Produces (`regua.ts`): `interface PosicaoRegua { dominio: [number, number]; marcas: { min: number; mediana: number; media: number | null; max: number; voce: number }; voceFora: 'abaixo' | 'acima' | null }` (marcas normalizadas 0–1 dentro do domínio); `posicionarNaRegua(valor: number, est: Estatistica): PosicaoRegua | null` (`null` se faltar `min`, `mediana` ou `max`); `interface MarcaRotulo { id: string; texto: string; pos: number }`; `interface GrupoRotulo { ids: string[]; texto: string; pos: number }`; `agruparRotulos(marcas: MarcaRotulo[], distanciaMinima: number): GrupoRotulo[]` (marcas a menos de `distanciaMinima` se fundem em um grupo, transitivamente; texto = textos unidos por " · "; `pos` = média das posições).
- Produces: `Regua({ indicador, estatistica, valor }: { indicador: Indicador; estatistica: Estatistica; valor: number })` (SVG com `role="img"` e `aria-label` "Régua de {nome}: mínimo X, mediana Y, média Z, máximo W; seu valor V"); `Passo4Amostra({ estado, despachar })`.

Regras: domínio = `[min, max]`; se o valor sair, o domínio se estende até o valor mais 5% de `(max − min)`; `voceFora` indica o lado. As duas metades separadas pela mediana são sombreadas (para `maior`/`menor`, lado melhor e lado pior com tons diferentes e legendas de texto "metade com resultados melhores"/"metade com resultados piores"; neutro: cinza); marcas: mínimo, mediana, média, máximo e "Você" em destaque (cor cobre, maior que as outras); rótulos agrupados com `agruparRotulos` (distância mínima 0,12) para não se sobreporem.

- [ ] **Step 1: Escrever os testes**: `posicionarNaRegua` com GMD machos e valor 1,8 → `voce ≈ 0.5556`, `voceFora null`, `marcas.min === 0`, `marcas.max === 1`; valor 2,5 → `voceFora 'acima'`, `dominio[1] ≈ 2.545`, `voce < 1`; valor 1,0 → `'abaixo'`, `dominio[0] ≈ 0.955`; `est` sem `mediana` → `null`. `agruparRotulos` com mediana e média na mesma posição → um grupo com ids `['mediana','media']`; três marcas encadeadas (0,50 / 0,55 / 0,60 com distância 0,12) → um só grupo; marcas distantes → grupos separados. `Regua` renderiza `aria-label` com os números formatados (GMD machos, 1,8: "Régua de Ganho médio diário (GMD): mínimo 1,3, mediana 1,6, média 1,6, máximo 2,2; seu valor 1,8"), o texto "Você" e as legendas das metades; para neutro não há legendas de melhor/pior. `Passo4Amostra`: uma régua por indicador preenchido com referência, com `titulo`/`apoio` da comparação; indicador sem referência mostra "Sem referência disponível" e nenhuma régua; custo operacional mostra `NotaDepreciacao`; botões "Voltar" (etapa 3) e "Ver estados" (etapa 5).
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** `regua.ts`, `Regua.tsx` (SVG próprio) e `Passo4Amostra.tsx`; ligar a etapa 4 no `App`.
- [ ] **Step 4: Rodar** `npm test`; passam. Build + `verificar-dist` + capturas da etapa 4 (incluir GMD machos 1,6, onde mediana = média, e valor fora do intervalo); olhar 360/768/1280 px: rótulos legíveis e sem sobreposição.
- [ ] **Step 5: Commit** `feat: régua de comparação com a amostra`.

---

### Task 13: Etapa 5 (comparação entre estados)

**Files:**
- Create: `src/components/BarrasEstados.tsx`, `src/components/Passo5Estados.tsx`, `tests/barras-estados.test.tsx`, `tests/passo5.test.tsx`
- Modify: `src/App.tsx` (remover `EmConstrucao`)

**Interfaces:**
- Consumes: `montarBarras`, `indicadoresComDadoEstadual`, `BarraEstado`, `indicadorPorId`, `formatarNumero`, `base2026`, `indicadoresPreenchidos`, `UFS`.
- Produces: `BarrasEstados({ barras, mediaGeral, rotuloMedia, indicador }: { barras: BarraEstado[]; mediaGeral: number | null; rotuloMedia: string; indicador: Indicador })` (barras horizontais em SVG/HTML com `data-tipo="estado"|"voce"` e `data-amostra-reduzida="true|false"`; linha da média geral rotulada); `Passo5Estados({ estado, despachar })`.

Comportamento: seletor de grupo (abas "Machos"/"Fêmeas" conforme marcado, mais "Custos") e seletor de indicador com os de `indicadoresComDadoEstadual`; indicador inicial = primeiro preenchido que tenha dado estadual, senão o primeiro da lista (com a mensagem "Os indicadores que você preencheu não têm comparação por estado."); barra do produtor em cor própria ("Sua propriedade") só se o indicador foi preenchido (senão dica "Preencha este indicador na etapa 2 para ver sua propriedade no gráfico."); estados com `amostraReduzida` tracejados e com `*` no rótulo; legenda fixa "* amostra reduzida — leitura indicativa" e "O relatório não divulga o número de propriedades por estado."; rótulo da média: "Média geral do Confina Brasil" para machos/fêmeas e "Média geral desta tabela" para custos; UF do produtor destacada; botão "Voltar" (etapa 4) e "Começar de novo".

- [ ] **Step 1: Escrever os testes**: `BarrasEstados` renderiza uma barra por item na ordem recebida, `data-amostra-reduzida="true"` para ES (fêmeas `rc`), a barra `voce` com `data-tipo="voce"`, e o texto do rótulo da média com o valor formatado. `Passo5Estados`: machos `eb` preenchido `145,9` com UF MG → PR não aparece, a barra "Sua propriedade" fica entre SC e MA, MG destacada, legendas exatas presentes; trocar para a aba "Fêmeas" troca os dados; UF `'OUTRO'` → nenhuma barra destacada; só `ca` e `custo_arroba` preenchidos → mensagem "Os indicadores que você preencheu não têm comparação por estado." e gráfico ainda navegável; indicador não preenchido → dica e sem barra do produtor; aba "Custos" mostra só `custo_nutricional`, `custo_operacional`, `diaria` e a linha "Média geral desta tabela: R$ 14,67" para a diária.
- [ ] **Step 2: Rodar** e ver falhar.
- [ ] **Step 3: Implementar** `BarrasEstados` e `Passo5Estados`; ligar a etapa 5 e remover `EmConstrucao`.
- [ ] **Step 4: Rodar** `npm test`; passam. Build + `verificar-dist` + capturas da etapa 5 (machos `eb`, fêmeas com vários asteriscos); olhar 360/768/1280 px: 17 barras legíveis no celular.
- [ ] **Step 5: Commit** `feat: comparação entre estados`.

---

### Task 14: Entrega para a TI e verificação final

**Files:**
- Create: `GUIA-TI.md`, `README.md`

**Interfaces:**
- Produces: `GUIA-TI.md` com: o que é a pasta `dist/` (arquivos estáticos, sem servidor/banco, sem chamadas externas); requisitos (HTTPS, servir `index.html`; sem regras de reescrita); três formas de publicar — (1) subdomínio: copiar o conteúdo de `dist/` para a raiz; (2) pasta do site (ex.: `/ferramenta-benchmarking/`): funciona porque os caminhos são relativos; (3) página do WordPress com `<iframe src="https://SEU-ENDERECO/ferramenta-benchmarking/" title="Benchmarking Confina Brasil 2026 — Onde estou?" style="width:100%;min-height:1400px;border:0" loading="lazy"></iframe>` e nota sobre altura e celular; como atualizar os dados (editar `src/data/benchmarking-2026.json`, rodar `npm run conferir-dados` e `npm run build`). `README.md`: comandos npm e estrutura de pastas.

- [ ] **Step 1: Escrever `GUIA-TI.md` e `README.md`** conforme acima.
- [ ] **Step 2: Verificação completa**: `npm test && npm run typecheck && npm run conferir-dados && npm run build && npm run verificar-dist && node scripts/capturas.mjs` sem erros; percorrer as 5 etapas nas capturas em 360/768/1280 px com dados de exemplo (machos e fêmeas, custos, UF) e conferir contra a Review Focus.
- [ ] **Step 3: Verificar o guia**: `grep -c "iframe" GUIA-TI.md` ≥ 1 e os três títulos de publicação presentes.
- [ ] **Step 4: Republicar a prévia privada** com a versão final (como na Tarefa 11) e enviar o link ao cliente.
- [ ] **Step 5: Commit** `docs: guia para a TI e README`. Depois, usar `superpowers:finishing-a-development-branch` (envio da branch só com autorização do cliente; sem criar PR sem pedido).

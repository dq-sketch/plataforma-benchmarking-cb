# Primeira prévia navegável (cinco temas expansíveis) — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar ao cliente uma prévia privada em que ele navega pela organização nova (página inicial com cartões de destaque, cinco temas expansíveis, busca interna, "Comece por você" discreto), usando só os 64 cartões já implementados.

**Architecture:** A página continua única e estática. Os 11 capítulos atuais (ids preservados) passam a viver dentro de 5 temas (`src/lib/temas.ts`). Cada tema é uma seção que abre e fecha; fechada, não desenha as figuras. O estado de abertura fica no `App`; estados em destaque e números digitados ficam no reducer de sempre e **não** são afetados por abrir/fechar. A busca usa um índice montado em tempo de carga a partir de dados que já existem (`DADOS`, registro de figuras) e abre o tema ao navegar.

**Tech Stack:** React + TypeScript (strict) + Vite + Tailwind v4 + Vitest (jsdom). Sem novas dependências.

**Spec:** `docs/superpowers/specs/2026-12-16-revisao-1-pagina-unica.md` (vigente) e a proposta de evolução discutida com o cliente em 2026-12-21 (`/tmp/claude-0/s/537953592707/scratchpad/proposta-evolucao-benchmarking-v2.md`, fora do repositório; as decisões que valem estão resumidas abaixo em "Decisões do cliente" e em "Rulings").

## Decisões do cliente (2026-12-21, vinculantes)
- Plataforma única e integrada; resultados do levantamento são a base; dados próprios são **opcionais e discretos**.
- **Linha A**: manter creme + verde-petróleo. Nenhum token de cor novo.
- Sem Score de Infraestrutura nem qualquer pontuação composta. Figuras 124–126 não entram.
- **Não exibir n** nos gráficos (metadado interno). Notas metodológicas só quando relevantes. Manter aviso de amostra reduzida e de múltipla resposta como já existem.
- Cinco temas expansíveis como estrutura inicial; indicadores gerais visíveis na página inicial.
- **Busca interna** que acha conteúdo dentro de temas fechados e abre o tema.
- Mapas: avaliar caso a caso (fora desta etapa). Tópico 2 (conjuntura de mercado) fora.
- Dados que não puderem ser recuperados com segurança: não estimar, não completar; registrar a limitação. F106 e "3,8 milhões" ficam só como apontamento no diagnóstico.
- **Sem push, PR, merge ou publicação definitiva.** Só a prévia privada. Branch: `claude/hopeful-ride-egvgq1`; `claude/ferramenta-benchmarking` fica intacta.

## Global Constraints
(Do CLAUDE.md; valem para toda tarefa.)
- Português do Brasil em todo texto visível e em commits. **GMC**, nunca "GCM".
- Valores visuais só em `src/index.css` (`@theme`, tokens `--cor-*`). **Nenhum hex, px arbitrário ou nome de fonte em `.tsx`** (`tests/tema.test.ts`). Contraste: texto ≥ 4,5:1, elementos gráficos ≥ 3:1 (`tests/contraste.test.ts`). Áreas claras dentro de `.area-clara`. **Alvos de toque ≥ 44 px** (`min-h-12 min-w-12`). Só Anton 400 e Barlow 400/500/700 (nada de `font-semibold`).
- Sem `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `fetch`/XHR/WebSocket em `src`. `sessionStorage` sempre em `try/catch`. Nenhuma chamada externa (`npm run verificar-dist`).
- Campo vazio ≠ zero; "Você" só com valor válido; estados em destaque independentes dos dados do produtor; machos e fêmeas nunca misturados.
- **Nunca**: percentil estimado, "25% melhores/piores", "Confira o valor", enquadramento do produtor nos grupos do IEP.
- Ordem dos estados nos textos = ordem de `UFS`.
- Nenhum dado existente é alterado: `benchmarking-2026.json`, `figuras.json` e `correcoes-texto.ts` ficam como estão.
- Commits pequenos, em português, terminando (depois de linha em branco) com as linhas de atribuição exigidas pela sessão.
- Cada tarefa termina com `npm test` e `npm run typecheck` verdes.

## Review Focus
1. **Link direto para capítulo de tema fechado** (`#indices`, `#reposicao`, `#fig-…`): abre o tema pai e rola até o alvo, ao carregar a página e ao clicar. (Tarefa 3, 6.)
2. **Fechar e reabrir um tema não perde** estados em destaque nem números digitados, e o "Você" volta a aparecer nas figuras. (Tarefa 3.)
3. **Busca**: com ou sem acento e maiúsculas ("nutricao", "Sanidade"); termos sem resultado mostram mensagem; campo vazio não lista nada; escolher um resultado em tema fechado abre o tema. (Tarefa 6.)
4. **Teclado e leitor de tela**: botão do tema com `aria-expanded` e `aria-controls`; conteúdo de tema fechado não recebe foco; abrir/fechar com Enter e Espaço; foco visível. (Tarefa 3.)
5. **Celular a 360 px**: sem rolagem horizontal, alvos ≥ 44 px, fonte do sistema a 150% e 200%. (Tarefa 7.)
6. **Números dos cartões de destaque** saem de `base2026` (conferida) e da Tabela 1 do PDF; nenhum é digitado à mão em `.tsx`. (Tarefa 1.)

---

## Rulings (decisões do controlador; listar ao cliente no fim)
- **R1.** Mapeamento dos 11 capítulos nos 5 temas (primeira versão, ajustável pelo cliente na prévia):
  1. **Perfil e operação** → `manejo`
  2. **Desempenho e custos** → `indices`, `iep`, `custos`
  3. **Reposição, venda e proteção de preços** → `reposicao`, `venda`
  4. **Nutrição, sanidade e infraestrutura** → `nutricao`, `sanidade`, `infra`
  5. **Gestão, pessoas e perspectivas** → `gestao`, `pessoas`
  Motivo do desvio da proposta: com só os 64 cartões, "Perfil e capacidade" ficaria vazio; "Manejo do lote" (critérios de lote, momento da venda, giros) descreve como a operação funciona. Por isso o tema 1 chama "Perfil e operação" e o tema 4 perdeu "Manejo" do nome.
- **R2.** Cartão de tema fechado mostra título, descrição, número de figuras e os nomes dos capítulos. **Sem "números-chave" por tema nesta etapa**: só os de `base2026` estão conferidos, e repetiriam os cartões de destaque.
- **R3.** Seis cartões de destaque, **provisórios** (o cliente avalia na prévia): amostra (160 propriedades, 17 estados), GMD, eficiência biológica e rendimento de carcaça **dos machos** (Tabela 20), custo por @ e diária (Tabela 29). Escolhidos por serem 100% de fontes conferidas. GMD vem da Tabela 20 (1,6), não da Figura 58 (1,59).
- **R4.** Estado de abertura dos temas só na memória da página (como o resto: nada persistente além do que já existe). Padrão: **todos fechados**, exceto se o endereço apontar para um alvo.
- **R5.** Barra fixa: 5 botões de tema + botão de busca + botão de estados/"Meus dados". Os capítulos aparecem como atalhos **dentro** do tema aberto (sem segunda barra fixa).

---

## File Structure
- Create `src/data/amostra.ts` — Tabela 1 do relatório (n por estado) e totais. Responsabilidade: dado de amostra, interno.
- Create `src/data/destaques.ts` — os 6 cartões, montados de `base2026` e `amostra`.
- Create `docs/fonte/amostra-tabela-1.md` — cópia literal da Tabela 1 (PDF p. 16) para rastreio.
- Create `src/lib/temas.ts` — os 5 temas e funções de lookup.
- Create `src/lib/useTemasAbertos.ts` — estado de abertura + abrir pelo endereço.
- Create `src/components/Tema.tsx` — seção expansível de um tema.
- Create `src/components/CartoesDestaque.tsx` — cartões da página inicial.
- Create `src/lib/busca.ts` e `src/components/Busca.tsx` — índice e campo de busca.
- Modify `src/App.tsx`, `src/components/BarraTopo.tsx`, `Cabecalho.tsx`, `Capitulo.tsx`, `ComeceVoce.tsx`, `src/lib/useCapituloAtivo.ts`, `src/index.css` (só classes novas com tokens existentes), `scripts/capturas.mjs`, `GUIA-TI.md`, `README.md`, `CONTEXT.md`, testes afetados.

---

### Task 1: Dados dos cartões de destaque
**Files:** Create `src/data/amostra.ts`, `src/data/destaques.ts`, `docs/fonte/amostra-tabela-1.md`; Test `tests/destaques.test.ts`.

**Interfaces:**
- Produces:
  ```ts
  // amostra.ts
  export interface LinhaAmostra { uf: string; inLoco: number; remoto: number; total: number }
  export const AMOSTRA_2026: { propriedades: 160; estados: 17; inLoco: 128; remoto: 32; porEstado: readonly LinhaAmostra[] };
  // destaques.ts
  export interface Destaque { id: string; valor: string; unidade: string; legenda: string; origem: string }
  export const DESTAQUES: readonly Destaque[];   // 6 itens, ordem fixa de R3
  ```
- `valor` já formatado em pt-BR com as casas do relatório (`formatarNumero`), sem unidade. `origem` = "Tabela 20", "Tabela 29" ou "Tabela 1".

- [ ] **Step 1: Copiar a Tabela 1 literal** do PDF (texto em `/tmp/claude-0/s/537953592707/scratchpad/pdf/rel.txt`, página 16, linhas ESTADO…TOTAL e a nota dos estados com menos de quatro propriedades) para `docs/fonte/amostra-tabela-1.md`, com cabeçalho dizendo "Fonte: PDF do relatório, p. 16; copiado sem alterações".
- [ ] **Step 2: Escrever o teste** `tests/destaques.test.ts`: (a) `porEstado` tem 17 linhas, soma de `total` = 160, de `inLoco` = 128, de `remoto` = 32, e `total === inLoco + remoto` em cada linha; (b) `DESTAQUES` tem 6 itens com ids únicos; (c) cada valor é igual ao formatado a partir de `base2026`: `gmd` = `formatarNumero(base2026.amostra.machos.gmd.media, 1)` ("1,6"), `eficiencia_biologica` = `eb` (147,3), `rendimento` = `rc` (55,8), `custo_arroba` = `base2026.amostra.unica.custo_arroba.media` com 2 casas ("211,65"), `diaria` = `unica.diaria.media` com 2 casas ("14,44"); (d) o primeiro destaque é "160" com legenda "propriedades em 17 estados"; (e) nenhum `legenda` contém "GCM" nem "n =".
- [ ] **Step 3: Rodar** `npx vitest run tests/destaques.test.ts` — deve FALHAR (módulos inexistentes).
- [ ] **Step 4: Implementar** `amostra.ts` (valores copiados do passo 1) e `destaques.ts` (valores calculados de `base2026` e `AMOSTRA_2026`, sem número digitado em outro lugar). Ids: `amostra`, `gmd`, `eficiencia_biologica`, `rendimento`, `custo_arroba`, `diaria`. Legendas dos machos dizem "machos".
- [ ] **Step 5: Rodar** o teste do arquivo, depois `npm test` e `npm run typecheck`. Esperado: verdes.
- [ ] **Step 6: Commit** `feat: dados da amostra e dos cartões de destaque (conferidos)`.

---

### Task 2: Os cinco temas
**Files:** Create `src/lib/temas.ts`; Test `tests/temas.test.ts`.

**Interfaces:**
- Produces:
  ```ts
  export interface TemaInfo { id: string; titulo: string; descricao: string; capitulos: readonly string[] }
  export const TEMAS: readonly TemaInfo[];                         // 5, ordem de R1; ids: 'perfil', 'desempenho', 'cadeia', 'manejo-nutricao', 'gestao'
  export function temaDoCapitulo(capituloId: string): TemaInfo | null;
  export function temaDoAlvo(alvoId: string): TemaInfo | null;     // aceita id de tema, de capítulo ou 'fig-<capitulo>-<n>'; 'comece' e desconhecidos → null
  ```
- Consumes: `CAPITULOS` de `src/lib/capitulos.ts`.

- [ ] **Step 1: Testes** (`tests/temas.test.ts`): cada um dos 11 ids de `CAPITULOS` aparece em exatamente um tema; a união dos temas cobre `CAPITULOS` sem sobra; ordem dos capítulos dentro do tema segue a de `CAPITULOS`; `temaDoCapitulo('infra')?.id === 'manejo-nutricao'`; `temaDoAlvo('desempenho')`, `temaDoAlvo('iep')` e `temaDoAlvo('fig-iep-2')` devolvem o tema `desempenho`; `temaDoAlvo('comece')`, `temaDoAlvo('xyz')`, `temaDoAlvo('fig-xyz-1')` e `temaDoAlvo('')` devolvem `null`; títulos e descrições não vazios; nenhuma descrição contém "n =".
- [ ] **Step 2: Rodar** — FALHA.
- [ ] **Step 3: Implementar** `temas.ts` com os títulos de R1 e descrições curtas (uma frase, simples, só o que os capítulos de fato contêm; não prometer conteúdo que não existe).
- [ ] **Step 4: Rodar** `npm test` + `npm run typecheck` — verdes.
- [ ] **Step 5: Commit** `feat: os cinco grandes temas e o mapa de capítulos`.

---

### Task 3: Temas expansíveis, barra fixa e links diretos
**Files:** Create `src/components/Tema.tsx`, `src/components/Recolhivel.tsx` (botão-disclosure genérico `Recolhivel({ aberto, aoAlternar, idRegiao, children: ReactNode })` que `Tema` usa e a Tarefa 5 reutiliza), `src/lib/useTemasAbertos.ts`; Modify `src/App.tsx`, `src/components/BarraTopo.tsx`, `src/components/Capitulo.tsx`, `src/components/CartaoFigura.tsx`, `src/components/figuras/reguas.tsx` (níveis de título), `src/lib/useCapituloAtivo.ts` (só se necessário), `src/index.css`; Test `tests/temas-expansiveis.test.tsx`, `tests/barra-topo.test.tsx`, e ajustes em todos os testes que renderizam `App` e esperam figuras visíveis.

**Interfaces:**
- Consumes: `TEMAS`, `temaDoAlvo` (Tarefa 2); `figurasDoCapitulo`.
- Produces:
  ```ts
  // useTemasAbertos.ts
  export function useTemasAbertos(): {
    abertos: ReadonlySet<string>;
    alternar: (temaId: string) => void;
    abrir: (temaId: string) => void;
    abrirTodos: () => void;
    fecharTodos: () => void;
  };
  /** Ao carregar e a cada `hashchange`: se o endereço aponta para um alvo dentro de um tema, abre o tema e, depois de desenhar, rola até o alvo. */
  export function useAbrirPeloEndereco(abrir: (temaId: string) => void): void;
  // Tema.tsx
  export default function Tema(props: { tema: TemaInfo; aberto: boolean; aoAlternar: () => void; ctx: ContextoFigura }): JSX.Element;
  // BarraTopo.tsx — nova assinatura
  type Props = { temas: readonly TemaInfo[]; ativo: string | null; ufs: readonly string[]; aoAbrirTema: (id: string) => void; aoIrParaMeusDados: () => void };   // `aoBuscar` entra só na Tarefa 6
  // Capitulo.tsx: cada figura fica num <div id="fig-<capitulo>-<n>"> (n a partir de 1, na ordem de figurasDoCapitulo) com a classe alvo-ancora.
  ```
- Hierarquia de títulos: tema `h2`, capítulo `h3`, figura `h4`, régua `h5`.

- [ ] **Step 1: Testes novos** (`tests/temas-expansiveis.test.tsx`), renderizando `<App />`: (a) ao carregar, 5 botões de tema com `aria-expanded="false"` e nenhum cartão de figura na tela; (b) clicar no botão do tema "Desempenho e custos" → `aria-expanded="true"`, aparecem os capítulos Índices técnicos, Índice de Eficiência Produtiva e Custos, e figuras; clicar de novo fecha e as figuras somem; (c) "Abrir todos" abre os 5 e "Fechar todos" fecha; (d) com `window.location.hash = '#reposicao'` antes de montar, o tema `cadeia` abre e `section#reposicao` existe; idem `#fig-custos-2` (usar `scrollIntoView` mockado e verificar que foi chamado no alvo); (e) estados e valores preservados: marcar GO, digitar 1,8 no GMD de machos, abrir "Desempenho e custos", fechar e abrir de novo → "Estados em destaque: GO" continua e o "Você" 1,8 aparece de novo na Tabela 20; (f) o botão do tema tem `aria-controls` apontando para a região do conteúdo, e o conteúdo fechado não está na árvore de acessibilidade; (g) teclado: Enter e Espaço no botão alternam; (h) a barra fixa tem 5 links/botões de tema; clicar num deles abre o tema; (i) níveis de título: existe `h2` por tema, `h3` por capítulo aberto, e cartão de figura usa `h4`.
- [ ] **Step 2: Rodar** os testes novos — FALHAM.
- [ ] **Step 3: Implementar** `useTemasAbertos` (estado interno `Set`, funções estáveis com `useCallback`) e `useAbrirPeloEndereco` (efeito na montagem e em `hashchange`; abre `temaDoAlvo(hash)`; depois do commit, `requestAnimationFrame` → `document.getElementById(alvo)?.scrollIntoView?.()`).
- [ ] **Step 4: Implementar** `Tema.tsx`: `<section id={tema.id} aria-labelledby>` com `h2` contendo um `<button aria-expanded aria-controls>` (alvo ≥ 44 px, indicador de aberto/fechado que não dependa só de cor), descrição, "N figuras · capítulos: …", e uma região `id` com `Capitulo`s **só quando aberto**. Quando aberto, uma linha de atalhos para os capítulos do tema (`<a href="#id">`). Usar só classes e tokens existentes; classes novas entram em `index.css` usando `var(--cor-*)`.
- [ ] **Step 5: Implementar** a mudança de `App.tsx`: lista dos 5 `Tema` no lugar da lista de capítulos; botões "Abrir todos" e "Fechar todos" acima da lista; `useAbrirPeloEndereco`. `BarraTopo` passa a listar `temas` (rótulo = título curto do tema; nome acessível completo no `aria-label`). `useCapituloAtivo` observa os ids dos temas (que sempre existem). `Capitulo` troca `h2`→`h3` e envolve cada figura em `div#fig-…`; `CartaoFigura` `h3`→`h4`; `reguas.tsx` `h4`→`h5`.
- [ ] **Step 6: Ajustar os testes existentes** que dependiam de capítulos sempre desenhados: o jeito preferido é um auxiliar `renderizarAppAberto()` em `tests/ajuda-figuras.ts` que renderiza `<App />` e clica "Abrir todos". Não enfraquecer nenhuma asserção.
- [ ] **Step 7: Rodar** `npm test` e `npm run typecheck` — verdes. Conferir no relatório que o número de testes não caiu.
- [ ] **Step 8: Commit** (pode ser em duas partes: `feat: temas expansíveis…` e `test: ajusta testes…`).

---

### Task 4: Página inicial com cartões de destaque
**Files:** Create `src/components/CartoesDestaque.tsx`; Modify `src/components/Cabecalho.tsx` e/ou `src/App.tsx`, `src/index.css`; Test `tests/cartoes-destaque.test.tsx`.

**Interfaces:** Consumes `DESTAQUES`. Produces `CartoesDestaque(): JSX.Element` — `<section aria-labelledby>` com título "O levantamento em números" e uma lista de 6 cartões (valor grande em `font-titulo`, unidade, legenda e "Fonte: Tabela 20, Benchmarking Confina Brasil 2026").

- [ ] **Step 1: Testes**: renderiza 6 itens; o primeiro mostra "160" e "propriedades em 17 estados"; o do GMD mostra "1,6"; cada cartão cita a origem; não aparece "n =", "GCM", "percentil"; os cartões ficam **fora** de qualquer tema (visíveis com todos os temas fechados); a página inicial na ordem: cabeçalho → título/apresentação → cartões → "Comece por você" → temas.
- [ ] **Step 2: Rodar** — FALHA.
- [ ] **Step 3: Implementar** o componente (grade de 1/2/3 colunas), com os cartões em tom claro (`area-clara`) sobre o fundo escuro; a frase de apresentação existente permanece. O cabeçalho não muda de logos.
- [ ] **Step 4: Rodar** `npm test` + typecheck — verdes.
- [ ] **Step 5: Commit** `feat: cartões de destaque na página inicial`.

---

### Task 5: "Comece por você" discreto e opcional
**Files:** Modify `src/components/ComeceVoce.tsx`, `src/App.tsx`, `src/components/BarraTopo.tsx` (botão abre o painel); Test `tests/comece-voce.test.tsx` (ajustes) e `tests/app-pagina.test.tsx`.

**Interfaces:** O bloco "1. Estados" fica **sempre visível** (comparar estados é função de resultados, não dado próprio). Tudo de "2. Seus índices" e o botão "Limpar meus dados" ficam num recolhível "Quero comparar com o meu confinamento (opcional)": fechado por padrão, **aberto** se já houver número digitado ou depreciação respondida (estado carregado do `sessionStorage`). O botão da barra ("Meus dados"/"N estados") continua levando ao painel; se houver campo a mostrar, abre o recolhível.

- [ ] **Step 1: Testes**: ao carregar sem dados, os campos numéricos não estão na tela e o botão do recolhível tem `aria-expanded="false"`; clicar abre e mostra os 29 campos; com dado guardado, carrega aberto; abrir/fechar não apaga valores; "Ver meus índices técnicos" continua levando a `#indices` (abrindo o tema); "Limpar meus dados" mantém as duas etapas e o Esc; estados continuam visíveis e selecionáveis com o recolhível fechado; o texto do painel deixa claro que preencher é opcional e que nada sai do aparelho.
- [ ] **Step 2: Rodar** — FALHA.
- [ ] **Step 3: Implementar** reutilizando o padrão de botão-disclosure de `Tema.tsx` (reutilizar o componente `Recolhivel` criado na Tarefa 3).
- [ ] **Step 4: Rodar** `npm test` + typecheck — verdes.
- [ ] **Step 5: Commit** `feat: Comece por você discreto e opcional`.

---

### Task 6: Busca interna
**Files:** Create `src/lib/busca.ts`, `src/components/Busca.tsx`; Modify `src/App.tsx`, `src/components/BarraTopo.tsx`; Test `tests/busca.test.ts`, `tests/busca-ui.test.tsx`.

**Interfaces:**
- Produces:
  ```ts
  export interface EntradaBusca { alvo: string; tema: string; capitulo: string; rotulo: string; titulo: string; texto: string }
  export function normalizar(texto: string): string;                       // minúsculas, sem acentos, espaços colapsados
  export function montarIndice(): readonly EntradaBusca[];                  // temas, capítulos e figuras (fig-<cap>-<n>)
  export function buscar(indice: readonly EntradaBusca[], consulta: string, limite?: number): EntradaBusca[]; // todos os termos precisam aparecer; título vale mais; vazio → []
  // Busca.tsx
  export default function Busca(props: { aoEscolher: (alvo: string) => void }): JSX.Element;
  ```
- O campo `texto` de uma figura reúne: rótulo, título, `nota`, título/abertura do capítulo e **todas as strings** dos argumentos das `chamadas` e `meKeys` da figura em `DADOS.figuras` (varredura recursiva; nada digitado à mão). Conclusões dinâmicas (ReactNode) **não** entram.

- [ ] **Step 1: Testes de `busca.ts`**: `normalizar('  Nutrição ')` = `'nutricao'`; `buscar(indice, 'sanidade')` acha o capítulo e figuras de sanidade; `'NUTRICAO'` e `'nutrição'` dão o mesmo resultado; `'boitel'`/`'silagem'`/`'GMD'` devolvem pelo menos uma entrada existente; consulta com dois termos exige os dois; `''`, `'  '` e `'zzzz'` → `[]`; título casa antes de texto; o índice tem entrada para cada um dos 5 temas, 11 capítulos e as 64 figuras, com `alvo` único; todo `alvo` resolve por `temaDoAlvo`.
- [ ] **Step 2: Testes de UI**: digitar mostra a lista (máx. 12) com tema › capítulo › título; "sem resultados" tem mensagem clara; escolher um resultado de tema fechado abre o tema e rola ao alvo (via hash); campo rotulado, alvo ≥ 44 px, resultado navegável por teclado; o botão "Buscar" da barra leva o foco ao campo.
- [ ] **Step 3: Rodar** — FALHAM.
- [ ] **Step 4: Implementar** índice (montado uma vez, `useMemo`/módulo) e o componente (lista de `<a href="#alvo">`; `aria-live="polite"` para a contagem de resultados). O campo fica logo abaixo dos cartões de destaque.
- [ ] **Step 5: Rodar** `npm test` + typecheck — verdes.
- [ ] **Step 6: Commit** `feat: busca interna que abre o tema do resultado`.

---

### Task 7: Verificação completa, documentação e fechamento da etapa
**Files:** Modify `scripts/capturas.mjs`, `GUIA-TI.md`, `README.md`, `CONTEXT.md`, `docs/superpowers/ledger/…` (cópia durável).

- [ ] **Step 1:** `scripts/capturas.mjs`: depois de carregar a página, clicar "Abrir todos" (ou abrir só os temas da cena) antes das capturas por capítulo; trocar o seletor da barra (`nav[aria-label="Temas"]`) para os 5 temas; manter as checagens de rolagem horizontal, alvos ≥ 44 px e fonte 150% e 200%. Acrescentar cenas: página inicial fechada (360, 768, 1280) e busca com resultados.
- [ ] **Step 2:** Rodar toda a verificação e mostrar a saída real: `npm run typecheck`, `npm test`, `npm run conferir-dados`, `npm run extrair-html -- --conferir`, `npm run build && npm run verificar-dist`, `node scripts/capturas.mjs`.
- [ ] **Step 3:** Atualizar `GUIA-TI.md` e `README.md` (estrutura de temas, busca, tamanho do `dist`, mesmo aviso de integridade nos três textos) e o `CONTEXT.md` (estado, próximos passos).
- [ ] **Step 4: Commit** `docs: guia, README e CONTEXT após a primeira prévia navegável`.
- [ ] **Step 5:** Revisão independente de todo o ramo desta etapa (`superpowers` — revisão final) e ciclo de correção dos achados Critical/Important.

### Task 8 (controlador): prévia privada
- [ ] `build`; copiar `dist/` para pasta temporária; `<meta name="claude:search" …>` após `<title>`; **ler `guide` (topic pages) antes**; `publish_files` como **artefato novo** (o antigo não é acessível por esta conta), privado; entregar o link. Nada de push.

---

## Self-Review
- **Cobertura:** cartões (T1, T4), página inicial (T4), 5 temas (T2, T3), 64 cartões reaproveitados (T3), identidade (Global Constraints), busca (T6), discreto/opcional (T5), prévia (T8). Fora desta etapa: conteúdo novo do relatório, mapas, Fase 1 de conferência dos 64 cartões, refinos visuais.
- **Consistência de tipos:** `TemaInfo`/`TEMAS`/`temaDoAlvo` (T2) usados em T3, T6; `DESTAQUES` (T1) em T4; ids `fig-<capitulo>-<n>` definidos em T3 e usados em T2 (`temaDoAlvo`) e T6.
- **Proporção:** plano menor que o código que descreve; sem corpos de função.

# Ajustes: alinhamento dos campos, diária total sugerida, rodapé, botão permanente e links das logos

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Branch de trabalho `claude/hopeful-ride-egvgq1`. Sem push, PR, merge ou publicação definitiva. Metodologia enxuta: testes automatizados + UMA revisão independente objetiva por tarefa (só Crítico/Importante); menores vão para o ledger.

**Goal:** aplicar os ajustes pedidos pelo cliente na mensagem de 2026-12-22 (itens 1, 2, 4, 5, 6 e 7; o item 3 fica retido, ver Ruling 21) sem refatorações extras.

**Architecture:** reaproveita `CampoNumero`/`ComeceVoce` (grade de campos), `selecao.ts` (funil de valores), tokens `--cor-*` em `src/index.css`, `useRolagem.ts` e o padrão do botão `VoltarAoTopo`.

**Tech Stack:** React + TypeScript strict + Vite + Tailwind v4 + Vitest (jsdom).

**Spec:** a mensagem do cliente (itens 1–8) + `CLAUDE.md` (regras vinculantes; as regras de produto abaixo substituem o que a mensagem substituir).

## Global Constraints
- Tudo em português do Brasil; valores visuais só em `src/index.css` (tokens `--cor-*` com alias `--color-*`); nenhum hex/px arbitrário/nome de fonte em `.tsx` (`tests/tema.test.ts`); contraste texto ≥ 4,5:1 e gráficos ≥ 3:1; alvos de toque ≥ 44 px; só `font-bold`/`font-medium` (nunca `font-semibold`); fontes empacotadas; sem `dangerouslySetInnerHTML/innerHTML/eval/fetch/XHR/WebSocket` em `src`.
- Os únicos endereços externos permitidos na página são os 3 links de navegação do cliente (abaixo), em UM arquivo de constantes `src/data/links.ts`; `<a>` com `target="_blank"` e `rel="noopener noreferrer"`. O guarda de privacidade (`tests/privacidade.test.ts`) e o `scripts/verificar-dist.mjs` continuam valendo, com liberação ESTRITA e testada só desses 3 endereços (e só como `href` de link). Nenhuma chamada de rede.
  - Scot Consultoria: `https://www.scotconsultoria.com.br/`
  - Confina Brasil: `https://confinabrasil.com/`
  - Benchmarking completo: `https://materiais.confinabrasil.com/baixar-benchmarking-cb-2026`
- Campo vazio ≠ zero; valor digitado nunca é sobrescrito; "Você" dourado; GMC (nunca "GCM").
- Não alterar `src/data/benchmarking-2026.json` nem `src/data/relatorio/figuras.json`.
- Commits pequenos em português, terminando (depois de linha em branco) com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` e `Claude-Session: https://claude.ai/code/session_01HFDiKzn5Lxo8hpdK1T6mai`.
- Verificação por tarefa: `npm run typecheck` e `npm test` verdes (hoje 62 arquivos / 3.390 testes); só na Tarefa 5 o conjunto completo.

## Review Focus
- Campos alinhados com e sem texto calculado, com memória de cálculo aberta, a 360 px e com letra a 200%, sem rolagem horizontal.
- Diária total só com os DOIS componentes válidos (> 0); com um ausente/inválido não aparece nada parecido com total; troca de qualquer componente atualiza; campo "Diária" digitado nunca é alterado.
- Botão permanente não cobre campos/botão "Topo"/aviso; some no rodapé e volta ao subir; fora da ordem de leitura/Tab quando escondido; movimento reduzido respeitado.
- Links das logos: nome acessível diz o destino; aparência/tamanho idênticos; foco visível.
- Rodapé sem os dois parágrafos e sem texto substituto; README/GUIA-TI coerentes com isso.

---

### Task 1: Texto curto do calculado e alinhamento dos campos (itens 4 e 1)
**Files:** Modify `src/components/CampoNumero.tsx`, `src/components/ComeceVoce.tsx` (a grade `GRADE`), possivelmente `src/index.css` (só tokens/classes de estrutura) e testes que citam o texto antigo (`tests/*calculo*`, `tests/aproximado-ui.test.tsx` etc.).
- O texto sob o campo calculado vira SÓ `Calculado pela plataforma` ou `Calculado pela plataforma (aproximado)`. O VALOR calculado continua visível (a pessoa precisa vê-lo; hoje ele aparece dentro desse texto): apresente como `Calculado pela plataforma: 6,7 kg MS/kg PV` / `Calculado pela plataforma (aproximado): ≈ 6,7 kg MS/kg PV` (sem a fórmula entre parênteses). A fórmula, os dados usados e a memória continuam no botão "Ver como foi calculado" (`MemoriaCalculo`), sem perder nada. Texto de leitor de tela (`aria-describedby`) acompanha.
- Alinhamento: solução ESTRUTURAL (não alturas fixas indiscriminadas): cada campo vira item de grade que ocupa 4 linhas (rótulo, ajuda, caixa, mensagens) com `grid-template-rows: subgrid` (Tailwind `grid-rows-subgrid row-span-4`), de modo que as linhas de uma mesma fileira têm a altura do maior do conjunto e as caixas ficam alinhadas; o texto calculado/eco/mensagem e a memória de cálculo ficam NA LINHA DE BAIXO (que só cresce abaixo da caixa, nunca empurra as caixas vizinhas). Sem `min-h` exagerado. Funciona em 1, 2 e 3 colunas (`sm:`/`lg:`), com letra a 150%/200% e 360 px. Fallback sem subgrid: empilha normalmente (sem quebra). Revisar o comentário do componente que dizia o contrário.
- Testes: texto novo (com e sem aproximado), ausência da fórmula sob o valor e presença dela na memória; teste de estrutura (classes de subgrid/`row-span`) onde jsdom permite; captura Playwright a 360 px e 1280 px (copiar `scripts/capturas.mjs` para arquivo temporário, `--bypass-lock`, porta própria, apagar depois) com campos preenchidos para produzir "calculado" em dois campos lado a lado, e olhar a imagem.

### Task 2: Diária total sugerida (item 2)
**Files:** Create/Modify `src/lib/` (função pura, ex. `diariaTotal.ts`), `src/components/ComeceVoce.tsx` (bloco de custos), testes novos.
- `diariaTotalSugerida(nutricional, operacional)`: soma dos valores digitados de `custos.custo_nutricional` e `custos.custo_operacional` (R$/cab./dia, 2 casas, mesma unidade nos dois: `indicadores.ts`); só retorna número se AMBOS forem válidos (> 0); senão `null`. Soma exata em 2 casas sem erro de ponto flutuante (trabalhar em centavos).
- Apresentação: linha própria abaixo dos dois campos de custo, rótulo "Diária total sugerida", valor com unidade `R$/cab./dia`, e uma frase curta "Soma do custo nutricional e do custo operacional que você informou." Atualiza ao digitar. Com um componente ausente/inválido: NADA aparece (não mostrar soma parcial). Não preenche nem altera o campo "Diária" (digitado prevalece; a sugestão é só informativa) e não entra em conferência/IEP/derivados. Independe da caixa de cálculo automático. Identificada como calculada pela plataforma (mesmo estilo tracejado dourado do calculado) e acessível (`role`/texto lido; `aria-live="polite"` discreto).
- Documentar na metodologia (`MetodologiaCalculos.tsx`) a regra: soma de dois componentes na mesma unidade; ressalva factual vinda do relatório: na amostra, a soma das médias (R$ 14,67, Figura 60) difere da diária média declarada (R$ 14,44, Tabela 29), pois o critério de apuração/depreciação pode variar de uma propriedade para outra — a soma é uma sugestão, não substitui a diária que a propriedade declara. Atualizar a nota que o Ruling 3 criou ("custos não são calculados") para dizer que SÓ a soma de dois custos informados é feita.
- Testes: ambos presentes, um ausente (cada), um inválido, alteração de cada componente, "0,1 + 0,2 = 0,30" sem erro de ponto flutuante, vírgula/ponto, diária digitada intacta, ausência do texto "total" quando incompleto.

### Task 3: Rodapé limpo e links das logos (itens 5 e 7)
**Files:** `src/components/Rodape.tsx`, `src/components/Cabecalho.tsx`, create `src/data/links.ts`, `tests/rodape.test.tsx`, `tests/privacidade.test.ts`, `scripts/verificar-dist.mjs` (+ seu teste), `README.md`, `GUIA-TI.md`, `CONTEXT.md` (menções ao aviso de integridade/crédito).
- Remover do rodapé os dois parágrafos (aviso "Sobre os dados…" e o crédito "Releitura visual…"), sem texto substituto. O rodapé continua existindo como faixa verde com o espaço inferior (o botão "Topo" não pode cobrir nada) e vai receber o botão da Tarefa 4; nesta tarefa fica com a estrutura mínima (um contêiner vazio de conteúdo é aceitável, sem texto).
- `README.md` e `GUIA-TI.md`: tirar o aviso de integridade do rodapé e o crédito (a decisão do cliente substitui a regra "os três textos idênticos"); registrar em uma frase factual, na parte metodológica já existente, qual conferência foi feita (tópico 3.6 contra o relatório; demais temas contra o HTML do cliente), sem afirmar que aparece no rodapé. Ajustar `tests/rodape.test.tsx`.
- Logos: cada `<img>` embrulhada em `<a href target="_blank" rel="noopener noreferrer">`; a `<img>` mantém `alt`, `width`, `height` e classes atuais (aparência igual); o link tem nome acessível `Scot Consultoria (abre o site em nova aba)` / `Confina Brasil (abre o site em nova aba)` (`aria-label` ou texto `sr-only` — o nome acessível deve CONTER o texto do alt para não duplicar leitura); foco visível pelo anel do `.area-verde` já existente; alvo de toque ≥ 44 px de altura (as logos têm `h-10`/`h-12`: o link deve ocupar a altura da logo; se ficar < 44 px, acrescentar `min-h-11` com `inline-flex items-center`).
- Endereços só em `src/data/links.ts` (3 constantes). Liberar estritamente no `scripts/verificar-dist.mjs` e no guarda de `tests/privacidade.test.ts` (somente esses 3, só como href) com teste que prove que OUTRO endereço continua reprovado.

### Task 4: Botão permanente "Acessar benchmarking completo" (item 6)
**Files:** create `src/components/BotaoBenchmarkingCompleto.tsx` (+ ajuste em `Rodape.tsx`), `src/index.css` (tokens/classes), `src/lib/useRolagem.ts` se necessário, `src/App.tsx`, testes novos.
- Decisão de posição (Ruling 22): botão-pílula fixo no CANTO INFERIOR ESQUERDO, espelhando o "Topo" (inferior direito); a barra de temas fixa e o cabeçalho ficam como estão (a barra já está cheia a 360 px). Cores: verde-escuro com texto branco e contorno dourado (identidade), ícone de seta/externo `aria-hidden`; texto "Acessar benchmarking completo" (quebra em 2 linhas em tela estreita, sem cobrir o "Topo": largura máxima = largura da tela − Topo − margens; z-index 30, abaixo do diálogo 50, e escondido enquanto o aviso de divergências está aberto, como o Topo).
- Troca com o rodapé: o rodapé tem uma versão do MESMO botão (mesmo link, maior/centralizada, na faixa verde). Quando o rodapé entra na tela (parte do rodapé visível na janela — medir pela geometria do rodapé, independe de seções abertas/fechadas), o botão flutuante some com efeito (fade + leve deslocamento para baixo) e o do rodapé aparece com efeito (fade + leve subida), ao mesmo tempo; ao rolar para cima acontece o inverso. Com `prefers-reduced-motion: reduce`: só troca de opacidade, sem deslocamento (ou imediata). Quem está escondido fica `visibility:hidden` (fora do Tab e da leitura de tela); nunca dois links iguais visíveis ao mesmo tempo. No jsdom (sem layout) usar a mesma lógica pura testável (função que decide `noRodape` a partir de `rect.top` e `innerHeight`).
- Reaproveitar `useRolagem`/padrão de `VoltarAoTopo`; não alterar o comportamento do "Topo" (exceto onde precisar conviver; se o "Topo" cobrir o botão do rodapé, o rodapé reserva espaço lateral).
- Testes: renderização, link correto + `target`/`rel`, estado flutuante×rodapé conforme rolagem simulada (mock de `getBoundingClientRect`/`innerHeight`), `visibility`/atributos do escondido, escondido com diálogo aberto, texto e nome acessível; captura a 360 px, 1280 px e fonte 200% no topo, no meio e no rodapé (olhar as imagens: o botão não cobre campos, nem o "Topo", nem o diálogo).

### Task 5: Verificação completa, documentação e prévia
- `npm run typecheck`, `npm test`, `npm run conferir-dados`, `npm run extrair-html -- --conferir`, `npm run build && npm run verificar-dist`, `node scripts/capturas.mjs` (cenas existentes + as novas de campos alinhados, diária total, rodapé e botão); atualizar `scripts/capturas.mjs` com cenas novas, `README.md`, `GUIA-TI.md`, `CONTEXT.md` (§3/§6/§7), ledger durável. Depois: UMA revisão final objetiva do diff inteiro da rodada (Crítico/Importante), uma onda de correções no máximo e a nova prévia privada (artefato novo).

---
## Rulings desta rodada
- **Ruling 21 (item 3):** NÃO trocar "Critérios citados" por "Entre os dois principais critérios". Nas Figuras 27 e 28 a pergunta era de múltipla resposta (qualquer número de critérios; o relatório diz "critérios citados" e que a soma passa de 100%); "dois principais" vale só para os indicadores zootécnicos do tópico 3.6 (a pergunta pedia dois). A troca diria algo que os dados não dizem. Sugerir ao cliente alternativas fiéis e esperar a escolha. Custo se errado: duas séries de rótulos (figuras.json, fixtures, testes) a trocar depois.
- **Ruling 22:** posição do botão permanente = canto inferior esquerdo, pílula verde com contorno dourado (ver Tarefa 4). Custo se errado: mudar uma classe de posição.
- **Ruling 23:** a "Diária total sugerida" é informativa (linha própria), não preenche o campo "Diária" nem entra em comparações/conferência: a diária declarada do relatório (14,44) não equivale à soma das médias nutricional+operacional (14,67). Custo se errado: ligar a sugestão ao campo Diária numa próxima rodada.
- **Ruling 24:** a remoção do aviso de integridade do rodapé é decisão do cliente e substitui a regra do CLAUDE.md de manter o texto igual no rodapé/GUIA-TI/README; README/GUIA-TI continuam dizendo a verdade sobre a conferência, fora do rodapé. O `CLAUDE.md` não é editado (pergunta ao cliente).

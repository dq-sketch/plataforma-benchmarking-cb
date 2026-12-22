# Tipografia Montserrat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Branch `claude/hopeful-ride-egvgq1` (já enviada ao GitHub até d651dc4 com autorização do cliente; NOVOS commits NÃO são enviados: sem push, PR, merge ou publicação). Metodologia enxuta: testes + UMA revisão objetiva (Crítico/Importante).

**Goal:** trocar a tipografia da plataforma (Anton + Barlow) pela família Montserrat oficial do Google Fonts, hospedada no próprio projeto, sem mudanças funcionais nem de dados.

**Architecture:** pacote `@fontsource-variable/montserrat` (os arquivos woff2 oficiais do Google Fonts, fonte variável, eixo `wght` 100–900, licença OFL-1.1), subconjunto latin (cobre o português), importado em `src/main.tsx` como os atuais; tokens de fonte só em `src/index.css` (`--font-titulo`, `--font-sans`).

**Tech Stack:** React + TypeScript strict + Vite + Tailwind v4 + Vitest.

**Spec:** mensagem do cliente de 2026-12-22 (orientações 1–8) + `CLAUDE.md`.

## Global Constraints
- Fontes empacotadas, sem Google Fonts nem chamada externa (`npm run verificar-dist`); licença OFL do Montserrat incluída em `public/LICENCAS-FONTES.txt` (texto da OFL 1.1 + "Copyright 2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat)", conferido no pacote instalado, não de memória) e citada em README/GUIA-TI.
- Valores visuais só em `src/index.css` (nenhum nome de fonte, hex ou px em `.tsx`; `tests/tema.test.ts`). Não alterar tamanhos, espaçamentos, cores ou dados sem necessidade (só onde a Montserrat, que é mais larga que Barlow/Anton, quebrar o layout — e documentar cada exceção).
- Hierarquia: títulos (hoje Anton 400, `font-titulo`) → Montserrat em peso 800; texto Barlow 400/500/700 → Montserrat 400/500/700 (`font-bold`/`font-medium` continuam as classes; `font-semibold` segue proibida por regra do projeto, mesmo a variável permitindo).
- Contraste, alvos ≥ 44 px, ordem de foco e comportamento: iguais. Não alterar `src/data/*`, `figuras.json`, nem lógica.
- Português: acentos e `ç ã õ é ê á à â í ó ô ú ü` (e `º ª € ≈ − → ↗ ×` onde usados) devem ter glifo em Montserrat latin, sem cair em fonte substituta (verificar no navegador).
- Commits pequenos em português, terminando (depois de linha em branco) com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` e `Claude-Session: https://claude.ai/code/session_01HFDiKzn5Lxo8hpdK1T6mai`.

## Review Focus
- Nenhum texto vaza de botão/cartão/rótulo de gráfico nem gera rolagem horizontal a 360, 768 e 1280 px, com letra a 100%, 150% e 200%.
- Larguras calibradas à mão para Barlow (botões fixos do celular `--largura-botao-topo`/`--largura-minima-flutuante`, rótulos `lw` de gráficos, régua do IEP, barra de temas) remedidas para Montserrat.
- Símbolos e números (≈, −, ↗, 1.250,50) legíveis; números alinhados nas tabelas (usar `tabular-nums` só se já existir regra; não inventar).

---
### Task 1: Instalar e aplicar a Montserrat
**Files:** `package.json`/`package-lock.json` (+ `@fontsource-variable/montserrat`, − `@fontsource/anton`, `@fontsource/barlow`), `src/main.tsx`, `src/index.css`, `public/LICENCAS-FONTES.txt`, `README.md`, `GUIA-TI.md`, `scripts/verificar-dist.mjs` e testes que citam Anton/Barlow (`tests/tema.test.ts`, `tests/verificar-dist.test.ts`, `tests/memoria-calculo.test.tsx`).
- `npm i @fontsource-variable/montserrat` (registro npm; ver os arquivos reais do pacote para escolher o CSS do subconjunto latin com eixo `wght`, sem subconjuntos extras — só latin, como antes). Remover as dependências Anton/Barlow e os imports. `--font-titulo` e `--font-sans` passam a usar `'Montserrat Variable'` (nome da família que o pacote declara) com fallback `system-ui, sans-serif` (sem Bahnschrift).
- Peso de títulos: regra base em `src/index.css` (onde hoje há `font-family: var(--font-titulo)`) com `font-weight: 800`; ajustar `letter-spacing`/`text-transform` só se a hierarquia visual original (caixa alta, `tracking-wide`) exigir. Documentar a decisão.
- Licença: substituir o conteúdo de `public/LICENCAS-FONTES.txt` (Anton/Barlow) pela da Montserrat, copiando o texto da licença do pacote instalado (`node_modules/@fontsource-variable/montserrat/LICENSE`) e a linha de copyright oficial; mantê-lo no `dist` (build). Atualizar `scripts/verificar-dist.mjs` (lista de fontes esperadas) e seus testes; atualizar README/GUIA-TI (Anton/Barlow → Montserrat; só texto sobre fontes).
- Testes: ajustar os que citam Anton/Barlow e a regra de pesos (proibir `font-semibold`; as classes de peso permitidas continuam `font-bold`, `font-medium`, `font-normal`, mais `font-extrabold` se usada nos títulos); teste novo que prove que o CSS compilado só referencia `Montserrat Variable` empacotada (sem `fonts.googleapis`/`fonts.gstatic`) e que `dist` contém o woff2 latin e a licença.
- Verificar: `npm run typecheck`, `npm test`, `npm run build && npm run verificar-dist`.

### Task 2: Conferir e corrigir o layout com a Montserrat
**Files:** `src/index.css` (tokens/larguras em rem), componentes só onde um texto realmente vazar, `scripts/capturas.mjs` e testes que dependem de larguras de texto.
- Rodar a bateria oficial (`node scripts/capturas.mjs`) e capturas próprias a 360, 768 e 1280 px, letra 100%/150%/200% (topo, meio, fim; painel "Comece por você" preenchido com cálculo automático; um capítulo de gráficos por tema aberto; aviso de divergências aberto), OLHAR as imagens e corrigir cada vazamento, corte, quebra feia ou desalinhamento causado pela fonte (botões fixos e suas larguras `--largura-botao-topo`/`--largura-minima-flutuante`, barra de temas, cartões de destaque, rótulos de gráficos `lw`, régua do IEP, tabelas, selos). Correções mínimas, em rem/clamp, com comentário do motivo; nenhuma mudança funcional.
- Conferir acentos/caracteres: renderizar uma página com a frase-teste do português (`ÁÉÍÓÚÂÊÔÃÕÇ áéíóúâêôãõç ÜÑ ºª € ≈ − → × ↗ 0123456789 R$ 1.250,50`) usando as classes reais (título, texto, botão, campo) e confirmar que todos têm glifo da Montserrat (checar `document.fonts.check`/medir contra a fonte substituta).
- Verificação final completa da rodada fica com o controlador (Task 3).

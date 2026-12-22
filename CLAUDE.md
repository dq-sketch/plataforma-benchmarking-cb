# Plataforma de Benchmarking Confina Brasil — instruções do projeto (leia antes de qualquer tarefa)

> Estado exato do desenvolvimento, o que falta e o próximo passo: **`CONTEXT.md`** (leia em seguida). Histórico de decisões e achados: `docs/superpowers/ledger/`.

## Quem é o usuário e como trabalhar com ele
- Não é programador. Responda sempre em **português do Brasil**, em linguagem simples, passo a passo.
- Trabalho **por etapas validadas**. Não decida sozinho questões importantes de produto, metodologia ou arquitetura: apresente alternativas. Prioridades dele, nesta ordem: 1) precisão dos cálculos, 2) confiabilidade das comparações, 3) consistência metodológica com o Benchmarking, 4) facilidade de uso, 5) qualidade visual.
- Seja honesto sobre estimativas e prazos (já se subestimou o tamanho de uma rodada de correção): não diga "falta pouco" sem base no que existe (`git log`, ledger).
- Nunca peça nem grave credenciais, chaves ou senhas.

## O que é
Ferramenta **estática e independente** para confinabrasil.com (WordPress + Elementor na Hostinger): o pecuarista digita seus indicadores e vê, numa página única que rola, onde está em relação à amostra do Benchmarking Confina Brasil 2026 e aos estados. Stack: React + TypeScript (strict) + Vite + Tailwind v4 + Vitest (jsdom). Sem servidor, sem login, sem chamadas externas, sem rastreadores; dados só no navegador (`sessionStorage`).
- **Totalmente independente da plataforma interna "Scot Expedições / confina-brasil"** (Vercel + Supabase), que vive em outro repositório/diretório (`/home/user/confina-brasil`). **Não reutilizar nem tocar** código, dados, decisões, chaves ou credenciais dela, nem o CLAUDE.md dela.
- Repositório: `dq-sketch/plataforma-benchmarking-cb`, branch de trabalho `claude/ferramenta-benchmarking`. **Push só com autorização explícita do cliente; não abrir PR sem pedido.** Commits em português, terminando (depois de linha em branco) com as linhas de atribuição exigidas pela sessão.

## Regras de produto (decisões do cliente — vinculantes)
- Tudo numa **página única** que rola: barra fixa com 11 botões de temas + botão de estados; painel "Comece por você" (estados → Machos → Fêmeas logo abaixo, sem clique extra → Custos + depreciação → Operação e outros); depois os 11 capítulos (64 figuras). Estados em destaque por seleção múltipla, **independente** dos dados do produtor (não existe campo "estado do produtor"). "Limpar meus dados" em duas etapas.
- O produtor **digita tudo**; nenhum cálculo automático dos indicadores dele, **exceto a diferença percentual contra a média** `(valor − média)/média × 100` (0 casas, sinal com U+2212; omitida quando arredonda para 0). **Campo vazio ≠ zero.** Só bloqueia: não numérico, ≤ 0, rendimento de carcaça > 100%. **Valor fora de [mín, máx] não gera aviso**: a régua apenas estica.
- **Nunca**: "Confira o valor"/"erro de digitação"; percentil estimado ("melhor que ~58%"); "25% melhores/piores"; "regra de bolso"/regressão de raio por porte; enquadramento do produtor nos grupos do IEP (existe só a nota "A posição do seu confinamento nos grupos do IEP não é calculada aqui."). Apoio da comparação sempre pela mediana ("pelo menos metade das propriedades da amostra").
- **Machos e fêmeas nunca misturados**; custos usam referência única. Indicadores neutros (pesos, dias de cocho, CMS) não recebem julgamento. Tolerância = meia unidade da última casa da referência, intervalo `[ref − 0,5u, ref + 0,5u)`.
- **Casas decimais como no relatório oficial**: 1 casa para indicadores técnicos, 2 para custos. O número digitado aparece como digitado. **Sem idade de entrada/saída** (removida a pedido). Usar **GMC** (nunca "GCM").
- "Você" só aparece com valor válido (> 0). Cor de "Você" = `--cor-voce` (tinta) com losango; estados selecionados = `--cor-destaque-estado`; sentido nunca só por cor.
- **Integridade dos dados**: só o **tópico 3.6** (réguas e tabelas por estado de indicadores técnicos e custos; fonte `docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md`, dados em `src/data/benchmarking-2026.json`, conferidos por `npm run conferir-dados`) foi conferido linha a linha com o relatório oficial. Os demais capítulos (e a mortalidade) reproduzem o HTML do cliente (`docs/fonte/confina-brasil-2026-em-graficos.html`, extraído para `src/data/relatorio/figuras.json`; conferido contra o HTML por `npm run extrair-html -- --conferir`). O rodapé da página, o `GUIA-TI.md` e o README dizem isso — mantenha os três textos coerentes.
- **Português corrigido por UMA lista nomeada** (`src/data/relatorio/correcoes-texto.ts`, cada entrada com `motivo`): os testes de paridade com o HTML aplicam a mesma lista ao gabarito. Nada de exceções soltas em testes. Regra geral: "No ${UF}" → "Em ${UF}".
- Ordem dos estados nos textos = ordem de `UFS` (não a ordem de clique).

## Regras de código
- **Valores visuais só em `src/index.css`** (`@theme`, tokens `--cor-*` com aliases `--color-*`). Nenhum hex, px arbitrário ou nome de fonte em `.tsx` (`tests/tema.test.ts` obriga). Contraste: texto ≥ 4,5:1, elementos gráficos ≥ 3:1 (`tests/contraste.test.ts` lê o CSS real). Áreas claras dentro de `.area-clara`. Alvos de toque ≥ 44 px. Fonte Montserrat variável (100–900, licença OFL em `public/LICENCAS-FONTES.txt`) empacotada (só latin; títulos peso 800); **sem Google Fonts nem qualquer chamada externa** (`npm run verificar-dist`).
- Sem `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `fetch`/XHR/WebSocket em `src`. Acesso a `sessionStorage` sempre em `try/catch`; carregar estado nunca pode lançar erro.
- Figuras: dados vêm de `figuras.json` via `DADOS` (cópia com as correções de texto); o mapeador genérico `desenharChamadas` desenha; figuras que leem números do produtor (`meKeys`) precisam de `grafico` próprio (guarda em `tests/capitulos-final.test.tsx`). Conclusões em texto são portadas à mão com testes de paridade contra `tests/fixtures/html-textos.json`.
- Testes: `npm test` (43 arquivos / ~2.900 testes), `npm run typecheck`, `npm run conferir-dados`, `npm run extrair-html -- --conferir`, `npm run build && npm run verificar-dist`, `node scripts/capturas.mjs` (usa Playwright global; confere sem rolagem horizontal, alvos ≥ 44 px, cenas de fonte 150%/200%). Rode tudo antes de dizer que algo está pronto; mostre a saída real.

## Método de execução usado (para continuar igual)
*Subagent-driven development*: por tarefa, um implementador novo (modelo `sonnet`) + um revisor independente (também `sonnet`); achados Critical/Important entram num ciclo de correção (retomar o implementador, depois re-revisão com escopo); achados menores vão para o ledger. Ao final, revisão do ramo inteiro. O controlador **não corrige código sozinho**. Guarde decisões como `Ruling N` e achados como `minor (deferred)` no ledger; ao encerrar, liste ambos ao cliente. Subagentes foram interrompidos 3 vezes por limite de uso da API: peça commits pequenos e frequentes.
- O ledger de trabalho fica em `.superpowers/sdd/…` (ignorado pelo git); as cópias duráveis estão em `docs/superpowers/ledger/`.

## Mapa rápido
`src/data/` (base oficial, indicadores, campos, `relatorio/`) · `src/lib/` · `src/state/pagina.ts` · `src/components/` (casca, campos, `graficos/`, `figuras/`) · `scripts/` · `tests/` · `docs/fonte/` · `docs/superpowers/{specs,plans,ledger}/` · `GUIA-TI.md` · `README.md` · `CONTEXT.md`.
Specs vigentes: `docs/superpowers/specs/2026-12-16-revisao-1-pagina-unica.md` (inclui "Revisão 2") sobre `2026-12-15-ferramenta-benchmarking-design.md`. Plano vigente: `docs/superpowers/plans/2026-12-16-pagina-unica.md` (o plano de 5 etapas de 2026-12-15 está substituído).

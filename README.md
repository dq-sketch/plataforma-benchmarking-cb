# Benchmarking Confina Brasil 2026 — "Onde estou?"

Página única, estática, que mostra os resultados do Confina Brasil 2026 (11 capítulos, 64 figuras, em **cinco temas expansíveis**,
todos fechados ao abrir) e deixa o pecuarista, se quiser, digitar os próprios números para ver a posição dele em réguas e gráficos.
A página inicial traz cartões de destaque com os números gerais do levantamento, uma busca interna que abre o tema do resultado e o
painel opcional "Quero comparar com o meu confinamento". React + TypeScript (strict) + Vite + Tailwind v4,
sem servidor, sem login, sem chamadas externas. Os números digitados ficam só no navegador (`sessionStorage`; veja "Privacidade" abaixo).

Quem vai publicar o site (TI): leia o [`GUIA-TI.md`](GUIA-TI.md). Este arquivo é para quem mexe no código.

## Comandos

Node.js 22.22.2 ou mais novo da série 22, 24.15 ou mais novo da série 24, ou 26 ou mais novo (`engines` do `package.json`; testado com Node 22.23.5 / npm 10.9.9).

| Comando | O que faz |
| --- | --- |
| `npm ci` | instala as dependências exatamente como no `package-lock.json` |
| `npm run dev` | servidor de desenvolvimento (Vite) |
| `npm test` | todos os testes (Vitest + Testing Library + jsdom) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run conferir-dados` | confere `src/data/benchmarking-2026.json` com o relatório oficial (`docs/fonte/topico-3.6-…md`), linha a linha; deve dizer `0 divergências` |
| `npm run extrair-html` | regenera `src/data/relatorio/figuras.json` e `tests/fixtures/html-textos.json` a partir do HTML do cliente (`docs/fonte/confina-brasil-2026-em-graficos.html`) |
| `npm run extrair-html -- --conferir` | só compara os dois arquivos versionados com uma extração nova; falha se diferirem |
| `npm run build` | `tsc --noEmit` + `vite build` → pasta `dist/` |
| `npm run verificar-dist` | confere o `dist/`: nenhum endereço externo (exceto o texto das licenças em `LICENCAS-FONTES.txt`, na raiz), nenhum caminho absoluto no `index.html` (aceita outra pasta: `node scripts/verificar-dist.mjs <pasta>`) |
| `node scripts/capturas.mjs` | (depois do build) tira capturas de tela em 360, 768 e 1280 px na pasta `capturas/` (ou na de `CAPTURAS_PASTA`), abrindo todos os temas antes das cenas por capítulo; inclui a página inicial fechada, a busca e a letra do sistema em 150% e 200%. Falha se houver rolagem horizontal, alvo de toque menor que 44 px, barra do topo cobrindo título, tema atual da barra errado, barra sem acesso aos temas (chip inteiro ou link "Temas") ou busca que não abre o tema do resultado. Usa o Playwright, que **não** está no `package.json` (precisa estar instalado na máquina) |

Antes de enviar uma mudança: `npm test && npm run typecheck && npm run conferir-dados && npm run extrair-html -- --conferir && npm run build && npm run verificar-dist`.

`dist/`, `capturas/` e `.superpowers/` ficam fora do git (`.gitignore`).

## Estrutura de `src/`

```
App.tsx, main.tsx        página única: cabeçalho, barra fixa (5 chips curtos ou o link "Temas" em barra estreita, Buscar, estados), cartões de destaque, busca, "Comece por você" (estados sempre visíveis; números no recolhível opcional), 5 temas expansíveis com os 11 capítulos, rodapé
index.css                ÚNICO lugar de cores, fontes e raios (nenhum hex/px/fonte em .tsx; tests/tema.test.ts confere)
state/pagina.ts          estado da página (estados em destaque, números digitados, depreciação) + sessionStorage
data/
  benchmarking-2026.json   indicadores técnicos e custos (tópico 3.6), OFICIAL, conferido contra o relatório
  base.ts, indicadores.ts, campos.ts, tipos.ts   leitura desse JSON, definição dos indicadores e dos 29 campos digitáveis
  amostra.ts, destaques.ts   tabela da amostra (160 propriedades, 17 estados) e os 6 cartões de destaque (só de fontes conferidas)
  relatorio/
    figuras.json           dados de todas as figuras, EXTRAÍDOS do HTML do cliente (não editar à mão)
    correcoes-texto.ts     lista única de correções de português/escolhas sobre os textos do HTML
    dados.ts               figuras.json já com as correções aplicadas (DADOS)
lib/                     regras puras, sem React (numero, validacao, comparacao, regua, graficos, estados, porte, formato, textos, selecao…); temas.ts (5 temas × 11 capítulos), busca.ts (índice e consulta), useTemasAbertos.ts (abrir/fechar e abrir pelo endereço)
components/
  figuras/               uma definição por figura (conclusão em JSX + chamada ao motor de gráfico), por capítulo; Renderizador e registro
  graficos/              motor de gráficos próprio em SVG/CSS (barras, grupos, empilhado, linha, rosca, faixas, régua)
  (demais)               BarraTopo, Cabecalho, CartoesDestaque, Busca, Tema, Recolhivel, Capitulo, ComeceVoce, CampoNumero, LimparDados, Rodape…
```

### Fluxo dos dados

```
HTML do cliente ──npm run extrair-html──▶ figuras.json ──corrigirDados(correcoes-texto.ts)──▶ DADOS ──▶ components/figuras ──▶ components/graficos
relatório oficial 3.6 ──(conferir-dados)── benchmarking-2026.json ──▶ data/base.ts ──▶ réguas, tabelas por estado, custos
números digitados ──state/pagina.ts──▶ lib/selecao.ts (ContextoFigura) ──▶ as figuras (marca "Você")
```

As conclusões de cada figura são escritas à mão em JSX e **testadas por paridade** contra o texto que o próprio HTML do cliente
gera (gabarito em `tests/fixtures/html-textos.json`, depois de aplicar `correcoes-texto.ts`). Nada do código do HTML do cliente
vai para o aplicativo: só dados.

### Onde estão as regras

- Digitação: `lib/numero.ts` (formas aceitas, `1.250`, vírgula decimal) e `lib/validacao.ts` (bloqueia só não numérico, ≤ 0 e rendimento de carcaça > 100%; campo vazio ≠ zero; valor fora de mín–máx não gera aviso). Eco e dica do `1.250`: `components/CampoNumero.tsx`.
- Comparação com a amostra e frase de apoio (mediana, tolerância de meia unidade da última casa): `lib/comparacao.ts`. Diferença percentual contra a média: único cálculo sobre o número do produtor.
- Réguas (eixo esticado quando o valor sai de mín–máx): `lib/regua.ts`; barras: `lib/graficos.ts`; estados: `lib/estados.ts`.
- Casas decimais (1 nos indicadores técnicos, 2 nos custos) e sentido (maior/menor/neutro) de cada indicador: `data/indicadores.ts`.
- Correções de texto sobre o HTML do cliente: `data/relatorio/correcoes-texto.ts` (regra permanente: nunca uma exceção solta dentro de um teste).
- Armazenamento: chave `confina-benchmarking-2026-pagina` em `sessionStorage` (`state/pagina.ts`); se o navegador bloquear o armazenamento, a página funciona só na memória.

## Privacidade

O texto que a página mostra ao produtor, no início de "Comece por você" (com uma versão curta junto ao botão "Limpar meus dados"), só afirma o que o código sustenta (auditoria técnica na Tarefa 10; guarda em `tests/privacidade.test.ts`):

> Seus números ficam só no seu aparelho. Eles não são enviados à Scot nem a ninguém, e a Scot não tem como consultá-los. A ferramenta não pede nome, e-mail nem login. Ficam só nesta aba do navegador, que os descarta ao fechá-la. Para apagá-los agora, use Limpar meus dados.

Em computador compartilhado, use Limpar meus dados antes de sair; reabrir a aba fechada ou restaurar a sessão do navegador pode trazer os números de volta.

A ferramenta não faz nenhuma chamada de rede, não usa cookies, `localStorage` nem rastreadores, e só guarda na `sessionStorage` (por aba) os números, os estados, a depreciação, a caixa de cálculo e as decisões, nunca identidade. O que a ferramenta **não** controla: o site que hospeda a página (WordPress/Hostinger) pode ter registros de acesso e rastreadores próprios, que não incluem os números digitados; e quem usa o navegador do aparelho pode ler a `sessionStorage` ali mesmo. A TI **não acrescente** rastreadores ou estatísticas dentro da ferramenta nem na página que a hospeda sem avisar o produtor (e o desenvolvimento, para reescrever o texto). Detalhes: `GUIA-TI.md`, seção 8. O texto fica em `src/components/AvisoPrivacidade.tsx`; mantenha os três iguais.

## Integridade dos dados

O rodapé da página mostra este aviso, que vale também para o `GUIA-TI.md` (seção 9):

> Sobre os dados: os indicadores técnicos e os custos (tópico 3.6), exceto a mortalidade, foram conferidos com o relatório oficial do Benchmarking Confina Brasil 2026. Os demais temas e a mortalidade reproduzem a releitura em gráficos do estudo e ainda serão conferidos com o relatório.

Só o tópico 3.6 é conferido linha a linha contra o relatório oficial (`npm run conferir-dados`). Os demais capítulos e a mortalidade (Tabela 38, que o relatório oficial não traz no tópico 3.6) reproduzem a releitura em gráficos do cliente e são conferidos apenas contra esse HTML (`npm run extrair-html -- --conferir`). O cartão da mortalidade avisa isso dentro dele.

O `dist/` atual tem 13 arquivos, 598.470 bytes (cerca de 584 KB; JavaScript 385 KB, 118 KB com gzip). Detalhes e como publicar: `GUIA-TI.md`.

Documentos de projeto: `docs/superpowers/specs/` (desenho e decisões do cliente) e `docs/superpowers/plans/`.

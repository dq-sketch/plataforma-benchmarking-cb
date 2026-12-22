# Benchmarking Confina Brasil 2026 — "Onde estou?"

Página única, estática, que mostra os resultados do Confina Brasil 2026 (11 capítulos, 64 figuras, em **cinco temas expansíveis**,
todos fechados ao abrir) e deixa o pecuarista, se quiser, digitar os próprios números para ver a posição dele em réguas e gráficos.
A página inicial traz cartões de destaque com os números gerais do levantamento, uma busca interna que abre o tema do resultado e o
painel opcional "Quero comparar com o meu confinamento". O pecuarista digita os números dele; a comparação com a média da amostra é
dita em percentual ("N% acima da média", "N% abaixo", "Igual à média") e, só se ele marcar a caixa, a plataforma calcula os indicadores
que as fórmulas permitem (seção "Cálculo automático opcional") e confere se os números dele fecham entre si. React + TypeScript
(strict) + Vite + Tailwind v4, sem servidor, sem login, sem chamadas externas (os únicos endereços externos são três links de navegação para os sites da Scot Consultoria e da Confina Brasil e para o relatório completo, em `src/data/links.ts`; abrem em nova aba e não fazem requisição). Os números digitados ficam só no navegador (`sessionStorage`; veja "Privacidade" abaixo).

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
| `npm run verificar-dist` | confere o `dist/`: nenhum endereço externo (exceto o texto da licença da fonte em `LICENCAS-FONTES.txt`, na raiz, e os três links de navegação do cliente, que ficam em `src/data/links.ts`), nenhum caminho absoluto no `index.html`, e a fonte Montserrat empacotada (`@font-face` só dela, com o `.woff2` presente) mais a licença OFL em `LICENCAS-FONTES.txt` (aceita outra pasta: `node scripts/verificar-dist.mjs <pasta>`) |
| `node scripts/capturas.mjs` | (depois do build) tira capturas de tela em 360, 768 e 1280 px na pasta `capturas/` (ou na de `CAPTURAS_PASTA`), abrindo todos os temas antes das cenas por capítulo; inclui a página inicial fechada, a busca, a letra do sistema em 150% e 200%, o botão "Voltar ao topo" e as cenas do cálculo automático (calculado aproximado com a memória de cálculo, divergência relevante com o aviso consolidado, decisão "usar o calculado" e a Tabela 24 com a posição no IEP; a 360 e 1280 px e com letra grande), as dos **campos alinhados** (caixas da mesma fileira no mesmo `top`, ±1 px, com e sem resultado calculado e com a memória de cálculo aberta; 360, 768, 1280 px e letra em 200%) e as da **Diária total sugerida** (12,50 + 2,17 = 14,67; muda, some e deixa a "Diária" digitada intacta). Em toda cena confere ainda as duas logos (links em nova aba, nome acessível com o destino, imagem do mesmo tamanho) e o rodapé sem nenhum parágrafo (só o botão); nas cenas do botão "Voltar ao topo" confere o botão "Acessar benchmarking completo" (flutuante no topo e no meio, o do rodapé no fim, e a volta ao subir), o texto sem vazar dos botões fixos e, no celular com letra a 100%, os dois botões fixos lado a lado ocupando no máximo 9% da altura da janela (empilhados, com respiro mínimo de 4 px, quando a letra é maior e não cabem lado a lado). Além do abaixo, essas cenas conferem os textos ("≈", "aproximado", "calculado, aceito por você", a nota de que o grupo do IEP não é dito) e que o aviso cabe na tela. Falha se houver rolagem horizontal, alvo de toque menor que 44 px, barra do topo cobrindo título, tema atual da barra errado, barra sem acesso aos temas (chip inteiro ou link "Temas") ou busca que não abre o tema do resultado. Usa o Playwright, que **não** está no `package.json` (precisa estar instalado na máquina) |

Antes de enviar uma mudança: `npm test && npm run typecheck && npm run conferir-dados && npm run extrair-html -- --conferir && npm run build && npm run verificar-dist`.

`dist/`, `capturas/` e `.superpowers/` ficam fora do git (`.gitignore`).

## Estrutura de `src/`

```
App.tsx, main.tsx        página única: cabeçalho, barra fixa (5 chips curtos ou o link "Temas" em barra estreita, Buscar, estados), cartões de destaque, busca, "Comece por você" (estados sempre visíveis; números no recolhível opcional), 5 temas expansíveis com os 11 capítulos, botão fixo "Acessar benchmarking completo" (que passa para dentro do rodapé no fim da página), rodapé
index.css                ÚNICO lugar de cores, fontes e raios (nenhum hex/px/fonte em .tsx; tests/tema.test.ts confere)
state/pagina.ts          estado da página (estados em destaque, números digitados, depreciação, caixa de cálculo, decisões) + sessionStorage; `derivadosDoEstado` (o que se calcula, nunca guardado)
data/
  benchmarking-2026.json   indicadores técnicos e custos (tópico 3.6), OFICIAL, conferido contra o relatório
  base.ts, indicadores.ts, campos.ts, tipos.ts   leitura desse JSON, definição dos indicadores e dos 29 campos digitáveis
  amostra.ts, destaques.ts   tabela da amostra (160 propriedades, 17 estados) e os 6 cartões de destaque (só de fontes conferidas)
  relatorio/
    figuras.json           dados de todas as figuras, EXTRAÍDOS do HTML do cliente (não editar à mão)
    correcoes-texto.ts     lista única de correções de português/escolhas sobre os textos do HTML
    dados.ts               figuras.json já com as correções aplicadas (DADOS)
lib/                     regras puras, sem React (numero, validacao, comparacao, regua, graficos, estados, porte, formato, textos, selecao, derivados, consistencia, decisoes, origem, posicaoIep…); temas.ts (5 temas × 11 capítulos), busca.ts (índice e consulta), useTemasAbertos.ts (abrir/fechar e abrir pelo endereço)
components/
  figuras/               uma definição por figura (conclusão em JSX + chamada ao motor de gráfico), por capítulo; Renderizador e registro
  graficos/              motor de gráficos próprio em SVG/CSS (barras, grupos, empilhado, linha, rosca, faixas, régua)
  (demais)               BarraTopo, Cabecalho, CartoesDestaque, Busca, Tema, Recolhivel, Capitulo, ComeceVoce, CampoNumero, MemoriaCalculo, MetodologiaCalculos, AvisoDivergencias, AvisoPrivacidade, VoltarAoTopo, BotaoBenchmarkingCompleto, DiariaTotalSugerida, LimparDados, Rodape…
```

### Fluxo dos dados

```
HTML do cliente ──npm run extrair-html──▶ figuras.json ──corrigirDados(correcoes-texto.ts)──▶ DADOS ──▶ components/figuras ──▶ components/graficos
relatório oficial 3.6 ──(conferir-dados)── benchmarking-2026.json ──▶ data/base.ts ──▶ réguas, tabelas por estado, custos
números digitados ──state/pagina.ts──▶ lib/selecao.ts (ContextoFigura) ──▶ as figuras (marca "Você")
caixa de cálculo marcada: números digitados ──lib/derivados.ts (R1–R10)──▶ calculados (só em campo vazio, nunca guardados) ──▶ mesmo ContextoFigura
                          digitados ──lib/consistencia.ts──▶ divergências ──lib/decisoes.ts + AvisoDivergencias──▶ decisões (guardam original, calculado, fórmula, assinatura)
```

As conclusões de cada figura são escritas à mão em JSX e **testadas por paridade** contra o texto que o próprio HTML do cliente
gera (gabarito em `tests/fixtures/html-textos.json`, depois de aplicar `correcoes-texto.ts`). Nada do código do HTML do cliente
vai para o aplicativo: só dados.

### Onde estão as regras

- Digitação: `lib/numero.ts` (formas aceitas, `1.250`, vírgula decimal) e `lib/validacao.ts` (bloqueia só não numérico, ≤ 0 e rendimento de carcaça > 100%; campo vazio ≠ zero; valor fora de mín–máx não gera aviso). Eco e dica do `1.250`: `components/CampoNumero.tsx`.
- Comparação com a amostra e frase de apoio (mediana, tolerância de meia unidade da última casa): `lib/comparacao.ts`. A comparação com a média é percentual e sem julgamento de desempenho (nada de "Favorável/Desfavorável"): `descreverDiferenca` devolve "N% acima da média", "N% abaixo da média" ou "Igual à média", com N = |valor/média − 1| × 100 arredondado ao inteiro e "menos de 1%" quando arredonda a zero; indicadores neutros (pesos, dias de cocho, CMS) também recebem só o percentual, sem juízo.
- Cálculo automático opcional: `lib/derivados.ts` (fórmulas R1–R10, precisão pela incerteza propagada, "aproximado"), `lib/consistencia.ts` (conferência e tolerâncias), `lib/decisoes.ts` (decisões e assinatura), `lib/origem.ts` (rótulos "calculado", "aproximado", "aceito por você"), `components/MemoriaCalculo.tsx`, `MetodologiaCalculos.tsx` e `AvisoDivergencias.tsx`. Ver a seção abaixo.
- Posição no IEP: `lib/posicaoIep.ts` e `components/figuras/PosicaoIEP.tsx` (Tabela 24).
- Réguas (eixo esticado quando o valor sai de mín–máx): `lib/regua.ts`; barras: `lib/graficos.ts`; estados: `lib/estados.ts`.
- Casas decimais (1 nos indicadores técnicos, 2 nos custos) e sentido (maior/menor/neutro) de cada indicador: `data/indicadores.ts`.
- Correções de texto sobre o HTML do cliente: `data/relatorio/correcoes-texto.ts` (regra permanente: nunca uma exceção solta dentro de um teste).
- Armazenamento: chave `confina-benchmarking-2026-pagina` em `sessionStorage` (`state/pagina.ts`); se o navegador bloquear o armazenamento, a página funciona só na memória.

## Cálculo automático opcional

Tudo isto só existe com a caixa **"Quero que a plataforma calcule automaticamente os indicadores que forem possíveis com os dados informados"** marcada (desmarcada por padrão; a premissa de que o produtor digita tudo continua valendo sem ela). Leia os arquivos antes de mudar qualquer regra.

**O que se calcula** (`lib/derivados.ts`, por sexo, só em campo **vazio** e só quando todos os números da fórmula existem, digitados ou já calculados; ordem fixa R1…R10; a arroba é de **15 kg**, `ARROBA_KG`):

| Regra | Indicador | Fórmula |
| --- | --- | --- |
| R1 | GMD | (peso de saída − peso de entrada) ÷ dias de cocho (só se peso de saída > peso de entrada) |
| R2 | dias de cocho | (peso de saída − peso de entrada) ÷ GMD |
| R3 | peso de saída | peso de entrada + GMD × dias de cocho |
| R4 | peso de entrada | peso de saída − GMD × dias de cocho |
| R5 | conversão alimentar (CA) | CMS ÷ GMD |
| R6 | CMS | CA × GMD |
| R7 | GMD | CMS ÷ CA |
| R8 | eficiência biológica (EB) | CMS × 15 ÷ GMC |
| R9 | GMC | CMS × 15 ÷ EB |
| R10 | CMS | EB × GMC ÷ 15 |

**O que NÃO é calculado**: o ganho de carcaça (GMC) a partir dos pesos (o rendimento de carcaça é critério de cada gestão e o relatório não o publica), o rendimento de carcaça (não há peso de carcaça digitado), os **custos** (nutricional, operacional e diária: o relatório não publica o que entra em cada um) e o **custo por @ produzida** (o relatório não publica a fórmula). A única conta com custos é a "Diária total sugerida" (seção abaixo), uma soma informativa dos dois custos digitados. A arroba de 15 kg é premissa do projeto (padrão de mercado; confere com a Tabela 24) e **ainda precisa de confirmação da Scot**.

**Precisão** (`derivados.ts`): cada número digitado vale ± meia unidade da última casa que o produtor escreveu (380 kg = 380 ± 0,5; 1,6 = 1,6 ± 0,05). A incerteza se propaga (soma e subtração somam as incertezas absolutas; produto e quociente somam as relativas; a arroba é constante exata). O resultado mostra só as casas que essa incerteza sustenta e, quando fica menos exato que a casa que o relatório usa para o indicador, vem com "≈" e a palavra "aproximado" (em texto, na frase, na régua, nas faixas, nas barras e no IEP; nunca só por cor). Calculado nunca vira texto de campo nem é guardado: sai de `derivadosDoEstado`. O digitado sempre prevalece sobre o calculado.

**Conferência de consistência** (`lib/consistencia.ts`; só com a caixa ligada; alvos fixos por sexo: GMD = R1, CA = R5, EB = R8; custos, rendimento e GMC nunca são conferidos): compara o que o produtor digitou com a conta. Dentro da incerteza propagada das entradas somada a meia unidade da última casa do alvo: silêncio. Acima disso e até `LIMIAR_RELEVANCIA` (**2%** do calculado): nota discreta sob o campo. Acima de 2%: entra no **aviso consolidado único** (`AvisoDivergencias.tsx`, diálogo com foco preso e Esc), aberto por "Conferir meus números" ou ao tocar em "Ver meus índices técnicos", nunca a cada tecla. Cada bloco mostra informado, calculado, diferença e "Ver como foi calculado" (memória de cálculo: fórmula e dados usados) e oferece "Revisar os dados", "Usar o valor calculado" e "Manter o valor informado"; o rodapé tem as ações gerais ("Revisar todos", "Utilizar todos os calculados", "Manter todos os informados", "Decidir depois"). As decisões são aplicadas em ordem (GMD antes do CA: o CA é conferido contra o GMD em uso, e a tela avisa quando o cálculo do CA muda se o GMD calculado for usado). Cada decisão guarda **original, calculado, fórmula e uma assinatura** (texto digitado e valor efetivo das entradas): se o produtor mudar qualquer número envolvido, a decisão deixa de valer. O valor digitado nunca é apagado ("Voltar ao valor informado" desfaz). O bloco **"Como a plataforma calcula"** (`MetodologiaCalculos.tsx`) mostra tudo isso em português simples.

## Posição no IEP

A Tabela 24 traz o bloco "Onde o seu valor fica em relação ao IEP" (`lib/posicaoIep.ts`, `PosicaoIEP.tsx`): GMC e eficiência biológica **dos machos** e o custo por @ (base única, para todos os animais), com a régua da amostra e as **médias** dos três grupos de eficiência. A posição é só em relação a essas médias, com a mesma tolerância semiaberta `[ref − 0,5u, ref + 0,5u)` do resto da página (por isso, no GMC, com 1 casa, os intervalos dos três grupos são contíguos e a frase nunca sai "Entre": todo valor cai em "Mesmo valor da média publicada do grupo …"; EB e custo por @ podem sair "Entre"). **A ferramenta não diz em qual grupo o produtor está**: o relatório não publica os valores de corte dos grupos.

## Alinhamento dos campos, Diária total sugerida e botão do benchmarking completo

- **Alinhamento (`CampoNumero.tsx`, `ComeceVoce.tsx`)**: cada campo é uma **subgrade** de 4 linhas (rótulo, ajuda, caixa, mensagens e memória de cálculo) dentro da grade do painel (`grid-rows-subgrid row-span-4`). Em cada fileira, cada linha tem a altura do maior conjunto, então as caixas ficam no mesmo `top` e o que aparece embaixo (eco do valor, "Calculado pela plataforma", nota de divergência, memória de cálculo) só cresce para baixo, sem empurrar a caixa do vizinho. Não há alturas fixas novas (só o `min-h-11` que já evitava o salto ao digitar); sem suporte a subgrade as 4 partes empilham. O texto sob o valor calculado é só "Calculado pela plataforma: …" ou "Calculado pela plataforma (aproximado): ≈ …"; fórmula, dados usados e memória continuam em "Ver como foi calculado".
- **Diária total sugerida (`lib/diariaTotal.ts`, `components/DiariaTotalSugerida.tsx`)**: soma do custo nutricional e do custo operacional digitados, em R$/cab./dia (mesma unidade nos dois, `indicadores.ts`), com soma em inteiros (12,50 + 2,17 = 14,67 exato) e só quando os DOIS são válidos (> 0); com um ausente ou inválido a linha não existe. É **informativa**: não preenche nem altera o campo "Diária", não entra na conferência nem no IEP e não é região viva (`aria-live`). O critério dos dois componentes **não é garantido igual** (cada fazenda inclui itens diferentes e a depreciação pode estar ou não no operacional): a soma das médias do relatório é R$ 14,67 (Figura 60), enquanto a diária média declarada é R$ 14,44 (Tabela 29); a metodologia (`MetodologiaCalculos.tsx`) diz isso.
- **Rótulos das barras empilhadas**: o número dentro do segmento só aparece se cabe inteiro (regra de CSS em `.segmento-rotulado`, medida pelo navegador com a letra ampliada); o valor completo continua no `title` do segmento e no nome acessível da barra. `capturas.mjs` falha se algum rótulo visível ficar cortado.
- **Logos e rodapé**: as duas logos do cabeçalho são links em nova aba (`rel="noopener noreferrer"`, nome acessível com o destino); o rodapé não tem nenhum texto além do botão (aviso de integridade e crédito saíram por decisão do cliente). Os três endereços externos ficam em `src/data/links.ts`.
- **Botão "Acessar benchmarking completo" (`BotaoBenchmarkingCompleto.tsx`, `lib/useRolagem.ts`)**: pílula verde com contorno dourado no canto inferior esquerdo (o "Voltar ao topo" fica à direita; em tela estreita com letra grande ele sobe para cima do "Voltar ao topo"). **No computador e no tablet (a partir de 40 rem de largura, o breakpoint `sm` do Tailwind) os dois botões fixos são os maiores pedidos pelo cliente (fonte 1,25 rem, altura mínima 3,5 rem); no celular (abaixo de `sm`, em rem, de modo que vale também com letra aumentada) ficam menores por pedido do cliente: fonte de 1 rem ("Voltar ao topo", que quebra em "Voltar" / "ao topo") e 0,8125 rem (flutuante, em caixa alta, 2 linhas; medido com a Montserrat), altura mínima de 2,75 rem (44 px), lado a lado na mesma linha, ocupando ~63 px dos 844 px de uma tela de 390 x 844 (antes ~165 px); só empilham quando não cabem lado a lado (ex.: 360 px com letra a 150% ou 200%). O botão do rodapé também diminui no celular (3,5 rem de altura mínima, fonte de 1,125 rem). Tudo em `src/index.css` (`@media (width < 40rem)`).** Quando o conteúdo do rodapé entra na janela, o flutuante some (`opacity`/`transform`, depois `visibility`/`inert`) e o botão do rodapé aparece, e o inverso ao subir; em "reduzir movimento" só muda a opacidade. Escondido, o botão sai da ordem de Tab e da leitura. `html { scroll-padding-bottom }` impede que um campo focado por Tab fique atrás dos botões fixos.

## Privacidade

O texto que a página mostra ao produtor, no início de "Comece por você" (com uma versão curta junto ao botão "Limpar meus dados"), só afirma o que o código sustenta (auditoria técnica na Tarefa 10; guarda em `tests/privacidade.test.ts`):

> Seus números ficam só no seu aparelho. Eles não são enviados à Scot nem a ninguém, e a Scot não tem como consultá-los. A ferramenta não pede nome, e-mail nem login. Ficam só nesta aba do navegador, que os descarta ao fechá-la. Para apagá-los agora, use Limpar meus dados.

Em computador compartilhado, use Limpar meus dados antes de sair; reabrir a aba fechada ou restaurar a sessão do navegador pode trazer os números de volta.

A ferramenta não faz nenhuma chamada de rede (os links das logos, e o do relatório completo, só abrem outro site quando o produtor clica), não usa cookies, `localStorage` nem rastreadores, e só guarda na `sessionStorage` (por aba) os números, os estados, a depreciação, a caixa de cálculo e as decisões, nunca identidade. O que a ferramenta **não** controla: o site que hospeda a página (WordPress/Hostinger) pode ter registros de acesso e rastreadores próprios, que não incluem os números digitados; e quem usa o navegador do aparelho pode ler a `sessionStorage` ali mesmo. A TI **não acrescente** rastreadores ou estatísticas dentro da ferramenta nem na página que a hospeda sem avisar o produtor (e o desenvolvimento, para reescrever o texto). Detalhes: `GUIA-TI.md`, seção 8. O texto fica em `src/components/AvisoPrivacidade.tsx`; mantenha os três iguais.

## Integridade dos dados

A página não traz mais aviso de integridade nem crédito no rodapé (decisão do cliente: o rodapé ficou sem esses textos). O que foi conferido, e que vale também para o `GUIA-TI.md` (seção 9), é o seguinte.

Só o tópico 3.6 é conferido linha a linha contra o relatório oficial (`npm run conferir-dados`). Os demais capítulos e a mortalidade (Tabela 38, que o relatório oficial não traz no tópico 3.6) reproduzem a releitura em gráficos do cliente e são conferidos apenas contra esse HTML (`npm run extrair-html -- --conferir`). O cartão da mortalidade avisa isso dentro dele.

O `dist/` atual tem 6 arquivos, 517.613 bytes (cerca de 505 KB; JavaScript 422 KB, 128 KB com gzip; fonte Montserrat variável latin, 37 KB). Detalhes e como publicar: `GUIA-TI.md`.

**Tipografia:** Montserrat (Google Fonts), versão variável com pesos 100 a 900, hospedada no próprio projeto (pacote `@fontsource-variable/montserrat`, só o conjunto latin; declarada em `src/index.css`). Títulos em peso 800 e texto em 400, 500 e 700. Não há chamada ao Google Fonts. Licença: SIL Open Font License 1.1, Copyright 2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat), texto integral em `public/LICENCAS-FONTES.txt` (vai para a raiz do `dist/`).

Documentos de projeto: `docs/superpowers/specs/` (desenho e decisões do cliente) e `docs/superpowers/plans/`.

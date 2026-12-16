# Revisão 1 do desenho — página única com temas (2026-12-16)

Origem: validação da prévia (etapas 1 a 3) pelo cliente, duas imagens de referência e o arquivo
`Confina_Brasil_2026_em_gráficos_Último.html` (cópia guardada em `docs/fonte/confina-brasil-2026-em-graficos.html`).
Esta revisão **substitui** as seções 4 (fluxo em 5 etapas), 6 (régua na etapa 4) e 7 (estados na etapa 5) do desenho de 2026-12-15 e
o “escopo de dados” da seção 3. O restante (regras de comparação, tolerância, digitação, dados só no navegador) continua valendo.

## Decisões do cliente (2026-12-16)
1. **Uma única página**, rolando: no começo o pecuarista coloca os dados dele; dali para baixo só os resultados do Confina Brasil.
2. **Fêmeas logo abaixo dos machos**, no mesmo formulário (sem aba ou botão para abrir).
3. **Botões no topo com os temas** do Benchmarking (um botão por capítulo) e **botões de estados** (seleção múltipla): os estados escolhidos
   ficam em destaque em todos os gráficos por estado. O estado do produtor **não é campo à parte**: ele escolhe o(s) estado(s) que quiser
   comparar e digita (ou não) os próprios números, de forma independente.
4. **Sem a mensagem “Confira o valor… erro de digitação”**. Mostrar mínimo e máximo da amostra e deixar o produtor ver onde está (régua).
5. **Sem percentual estimado** (“melhor que ~58% da amostra”). Continua “pelo menos metade das propriedades da amostra”.
6. **A diferença percentual contra a média** (“acima da média, +6%”) **é calculada pela ferramenta** sobre o valor digitado.
7. **Todos os temas do HTML do cliente** entram na primeira versão, **sem conferência contra o relatório** (decisão do cliente, ciente do risco:
   só o tópico 3.6 tem relatório oficial em mãos; o HTML repete o número 93,8% de software que contradizia o artigo público no arquivo descartado).
8. **Todos os campos do formulário do HTML** entram já na primeira versão (capacidade, giros, raio, colaboradores, tratos, idades de entrada e saída,
   volumoso, mortalidade), além dos indicadores técnicos (machos e fêmeas) e custos.
9. Visual: cartões claros (creme/branco) sobre a identidade do site (cabeçalho escuro, ouro, Anton), com a lógica de gráficos do HTML.

## Integridade dos dados nesta versão (anti-objetivo explícito)
- Fonte oficial conferida célula a célula: **só o tópico 3.6** (indicadores técnicos machos/fêmeas, estados, custos). Conferido também contra o HTML:
  as 136 células do quadro por estado (machos) e as faixas mín/mediana/média/máx batem 100% com o JSON oficial.
- Demais capítulos: números **iguais aos do HTML do cliente** e conferidos **contra o HTML** por script (fidelidade da cópia), **não** contra o relatório.
  A tela de “fonte” e o guia para a TI dizem isso. Quando o cliente enviar o texto oficial de outro tópico, ele passa pela mesma conferência do 3.6.
- Não reproduzidos do HTML por serem estimativas/cálculos que não vêm do relatório: o “melhor que ~X% (estimado)”, a “regra de bolso” (regressão)
  do raio por porte e o **enquadramento do produtor** nos grupos do IEP (depende do percentual estimado). As tabelas do IEP, essas sim, entram como publicadas.
- Onde o HTML só traz dados de machos (régua dos índices técnicos), as **fêmeas** usam o JSON oficial do 3.6 (referência própria, nunca misturadas).

## Estrutura do produto
- Cabeçalho (logos Confina Brasil e Scot) + **barra fixa**: botões dos 11 capítulos (rolagem com marcação do atual) e botão “Estados: GO, TO” / “Meus dados”.
- Painel **“Comece por você”**: 1) estados (17 botões, seleção múltipla); 2) “Seus índices”: Machos → Fêmeas → Custos (com pergunta de depreciação) →
  Operação e outros; “Limpar meus dados” (duas etapas). Nada sai do aparelho (memória + `sessionStorage`).
- Capítulos: Índices técnicos, Índice de Eficiência Produtiva, Custos, Manejo do lote, Reposição, Venda e mercado, Gestão e tecnologia, Nutrição,
  Sanidade e bem-estar, Infraestrutura e ambiente, Pessoas e desafios — cada um com cartões de figura (título, conclusão em texto que fala dos estados
  escolhidos, gráfico, nota, fonte).
- Em cada indicador do produtor: régua (mín–máx, mediana, média, **você**; eixo esticado se ele sai da amostra) + frase “Você: X · acima da média (+6%) ·
  Favorável · Melhor que a mediana e a média” e apoio “pelo menos metade…”. Em gráficos por estado entra a barra “Você”.

---

## Revisão 2 — decisões do cliente após a prévia 2 (2026-12-16)

1. **Idades de entrada e saída saem da ferramenta** (campos do produtor, réguas da Tabela 18 e qualquer texto que as use). Não é um indicador desejado.
2. **Capítulo "Índices técnicos" mantém a estrutura atual** (sem abas, sem recolher) por enquanto.
3. **Casas decimais como no relatório oficial:** 1 casa para os indicadores técnicos (peso, dias, CMS, GMD, GMC, CA, EB, RC) e 2 casas para os custos. Vale para réguas, rótulos, barras por estado e valores mostrados; a conferência é feita contra o texto do relatório (`docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md`).
4. **Corrigir todos os erros de português** do HTML do cliente nos textos exibidos (inclui "em linha com da média", "igual da média geral", "igual que a média", "gmd", "consumo de ms" e quaisquer outros). A paridade com o HTML passa a ser provada **depois** de aplicar uma lista nomeada de correções de texto (um único arquivo), nunca por exceção solta.
5. **IEP**: confirmado — quadros publicados entram; o enquadramento do produtor nos grupos não entra.
6. O restante dos dados (capítulos além do 3.6) será trazido pelo cliente depois para conferência contra o relatório; até lá os capítulos reproduzem o HTML e o site/guia da TI dizem isso.
7. O botão de estados da barra no celular mostra "N estados" (e "Meus dados" quando nenhum).

> **SUBSTITUÍDO (em parte):** este desenho foi revisado pelo spec vigente `docs/superpowers/specs/2026-12-16-revisao-1-pagina-unica.md` (incluindo a "Revisão 2"), que substitui as seções 4 (fluxo em 5 etapas), 6 (régua na etapa 4) e 7 (estados na etapa 5) e o "escopo de dados" da seção 3. As seções 3 (nos demais pontos), 5 e 8 continuam valendo, conforme o plano vigente `docs/superpowers/plans/2026-12-16-pagina-unica.md`.

# Ferramenta de posicionamento — Benchmarking Confina Brasil 2026 (desenho)

Data: 2026-12-15 · Estado: **para aprovação**

## 1. Intenção
Transformar os resultados do Benchmarking Confina Brasil 2026 numa ferramenta interativa em que o
pecuarista digita os indicadores da sua operação e vê, de forma simples e visual, **onde sua propriedade
está em relação à amostra do Confina Brasil e aos estados**. Pergunta que a ferramenta responde:
*"Onde minha propriedade está posicionada em relação aos resultados do Confina Brasil?"*

Projeto **independente** de qualquer outra plataforma da empresa: nada é reaproveitado de outros projetos.

## 2. Objetivos, não-objetivos e anti-objetivos
**Objetivos**
- Comparar cada indicador informado com a amostra (mínimo, mediana, média, máximo) e mostrar a posição do produtor.
- Comparar com os estados (média de cada estado), destacando o resultado do produtor.
- Machos e fêmeas comparados **separadamente**, nunca misturados.
- Uso fácil por quem não tem familiaridade com análise de dados; celular, tablet e computador.
- Visual integrado à identidade do site confinabrasil.com.
- Entrega simples para a TI do cliente: uma pasta estática (sem servidor, sem banco de dados).

**Não-objetivos da primeira versão** (a arquitetura não deve dificultá-los depois)
- Cálculos automáticos pelo produtor (decisão: **o produtor digita tudo**; a ferramenta não calcula indicadores dele).
- IEP (exige os valores de cada propriedade da amostra, que não temos), quartis, percentis.
- Relatório em PDF, salvar dados em conta, comparar ciclos, edições anteriores, recortes por porte/genética.
- Idade de entrada e de saída; peso de carcaça em @ (não há referência no relatório).

**Anti-objetivos (falha mesmo que "funcione")**
- Inventar média, mediana, quartil, n ou valor estadual que não esteja no relatório.
- Tratar campo vazio como zero.
- Comparar fêmeas com referência de machos (ou o contrário).
- Dar ao produtor a impressão de precisão que os dados não têm (ex.: n por estado inexistente).
- Os dados digitados saírem do aparelho do produtor.

## 3. Fonte dos dados (única)
`docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md` (tópico 3.6 do Benchmarking Confina Brasil 2026,
Scot Consultoria, dez/2026). O arquivo anterior com números diferentes foi **descartado**.
Qualquer dado novo (ex.: valores com duas casas decimais) entra por esse mesmo caminho, sem mexer nas telas.

### 3.1 O que o relatório traz (e só isso é usado)
| Indicador (unidade) | Machos | Fêmeas | Por estado | Direção |
|---|:-:|:-:|:-:|---|
| Peso de entrada (kg) | mín/média/mediana/máx | idem | média, 17 UFs | neutro |
| Peso de saída (kg) | idem | idem | média | neutro |
| Dias de cocho | idem | idem | média | neutro |
| Consumo de MS (kg/cab./dia) | idem | idem | média | neutro |
| GMD (kg/cab./dia) | idem | idem | média | maior é melhor |
| GMC — ganho de carcaça médio (kg/cab./dia) | idem | idem | média | maior é melhor |
| Rendimento de carcaça (%) | idem | idem | média | maior é melhor |
| Conversão alimentar (kg MS/kg PV) | idem | idem | — | menor é melhor |
| Eficiência biológica (kg MS/@) | idem | idem | média | menor é melhor |
| Custo nutricional (R$/cab./dia) | amostra única | amostra única | média, 14 UFs | menor é melhor |
| Custo operacional (R$/cab./dia) | idem | idem | média | menor é melhor |
| Diária (R$/cab./dia) | idem | idem | média | menor é melhor, com nota |
| Custo por @ produzida (R$/@) | idem | idem | — | menor é melhor |

- "Amostra única" = tabela de custos sem divisão por categoria; vale para todos os animais (confirmado pelo cliente).
- O relatório **não** traz quartis, percentis nem n por estado. Estados com asterisco têm "amostra reduzida:
  leitura indicativa"; "-" = indicador não informado no estado.
- Nome oficial na interface: **GMC** (o relatório escreve "GCM" numa tabela, é erro de rótulo).
- Referências extras de custo operacional (Seção 3.6.2.3): média **R$ 2,35** entre quem inclui depreciação e **R$ 1,82**
  entre quem não inclui (58,2% das propriedades incluem).
- Valores de GMD, GMC, consumo e conversão vêm com **uma casa decimal** no relatório (limitação conhecida; ver §10).
- Foram conferidos com o cliente os valores aparentemente atípicos (machos do RS, peso de saída 430,3 kg; fêmeas de GO,
  entrada 423,0 e saída 487,3 kg): **estão corretos** e são mantidos.
- Médias por estado não "fecham" entre si (ex.: saída − entrada ≠ GMD × dias), porque cada indicador é a média das
  propriedades que o informaram. Por isso a ferramenta **nunca deriva** um indicador a partir de outros.

## 4. Fluxo do usuário (5 etapas)
1. **Categorias:** Machos, Fêmeas ou Ambas. UF da propriedade (opcional; inclui "outro estado").
2. **Preenchimento:** uma aba por categoria escolhida + um bloco "Custos da operação" (único, pois a referência é única).
   Todos os campos opcionais; botão "Ver resultados" liberado com 1 indicador preenchido; contador "x de y".
   Cada campo mostra nome, unidade e explicação curta. Pergunta única: *"Seu custo operacional inclui depreciação?"*
   (Sim / Não / Não sei).
3. **Resultados:** resumo em cartões, um por indicador informado, com selo (favorável / intermediário / desfavorável / neutro).
4. **Comparação com a amostra:** uma régua por indicador (§6).
5. **Comparação entre estados:** gráfico de barras (§7).

## 5. Entrada de dados
- O produtor digita todos os valores; **nenhum cálculo automático**. Campo vazio = ausente (nunca zero).
- Aceita vírgula ou ponto decimal; casas decimais e unidade por indicador.
- **Bloqueia** apenas valor impossível (não numérico, ≤ 0, rendimento > 100%). Valor fora de [mínimo, máximo] da amostra
  **não bloqueia**: mostra aviso "confira o valor; ele está fora do que o Confina Brasil observou".
- Dados ficam só no navegador (memória e `sessionStorage` para não perder ao recarregar; apagados ao fechar a aba).
  Nada é enviado a servidor; sem cadastro nem login.

## 6. Régua de comparação com a amostra (etapa 4)
Eixo horizontal de **mínimo a máximo** da amostra da categoria (machos ou fêmeas; custos: amostra única), com marcas:
mínimo, **mediana**, **média**, máximo e **destaque forte** para "Você". Se o valor do produtor sair do intervalo, o eixo se
estende e o ponto é sinalizado. As duas metades separadas pela mediana são sombreadas (melhor / pior lado, conforme a
direção do indicador; cinza nos neutros) — por definição, metade da amostra fica de cada lado.

**Regra de interpretação (decisão do desenho; usa só mediana, média, mínimo e máximo):**
- Comparação feita com **tolerância de meia unidade da última casa decimal da referência**
  (referência 1,6 → valores de 1,55 a 1,649 contam como "na referência"). Evita falso "acima" por arredondamento do relatório.
- Indicador com direção: melhor que a mediana **e** a média → "Melhor que a mediana e a média" (favorável);
  pior que ambas → "Pior que a mediana e a média" (desfavorável); entre as duas → "Entre a mediana e a média"
  (intermediário); igual à mediana → "Na mediana".
- Texto de apoio exato: melhor que a mediana = "melhor que pelo menos metade das propriedades da amostra"
  (e o análogo para pior). **Nunca** "entre os 25% melhores/piores".
- Indicador neutro (peso, dias, consumo): só "acima/abaixo da mediana e da média", sem cor de julgamento.
- Notas contextuais fixas: **Diária** ("interprete junto com o desempenho; menor diária não é sempre melhor");
  **Eficiência biológica** (depende de peso, dias de cocho, categoria e genética, conforme o relatório);
  **Custo operacional** (conforme a resposta sobre depreciação, mostrar também a média de quem inclui / não inclui);
  **Dias de cocho** (sem julgamento).
- Sem referência para o indicador/categoria → mensagem "sem referência disponível", nunca resultado inventado.

## 7. Comparação entre estados (etapa 5)
- Seleção de categoria (machos/fêmeas, conforme escolhido) e de indicador; barras ordenadas pelo valor
  (indicadores com direção: melhor no topo; neutros: decrescente), com a **média geral** da categoria como linha de referência.
- O resultado do produtor aparece como **barra/marcador de cor própria**, inserido na posição correspondente.
- Estados com "-" no indicador **não aparecem**. Estados com asterisco aparecem tracejados com legenda
  "amostra reduzida — leitura indicativa" (texto do próprio relatório).
- O relatório não divulga n por estado; a legenda diz isso de forma discreta. Se o n vier depois, o dado já tem campo.
- Indicadores disponíveis por estado: ver §3.1 (conversão alimentar e custo por @ produzida não têm quebra estadual).
- Custos por estado usam a tabela dos 14 estados (média geral da amostra 14,67 na linha de referência dessa tabela); a régua
  da etapa 4 usa a "Diária" declarada (14,44). Cada gráfico usa a referência da sua própria tabela, com o rótulo.
- UF do produtor (se informada e existir no gráfico) fica destacada; "outro estado" apenas mostra o resultado do produtor.

## 8. Arquitetura (decisões do desenho)
- **Aplicativo estático**: React + TypeScript + Vite, estilos com Tailwind; gráficos próprios em SVG (régua e barras), sem
  biblioteca de gráficos. Resultado: pasta `dist/` com `index.html` + arquivos, caminhos relativos, **sem chamadas externas**
  (fontes empacotadas), sem rastreadores.
- **Dados de referência** em arquivo JSON versionado por edição (`benchmarking-2026`): indicadores (id, nome, unidade,
  casas decimais, direção, explicação) e estatísticas por recorte (`machos`, `femeas`, `amostra_unica`, `estados[UF]`) com
  campos `min, media, mediana, max, q1, q3, n` — ausentes = `null`; a interface trata `null` como "sem referência".
  Nova edição ou novos recortes entram só nos dados.
- **Lógica de comparação** em funções puras e testadas (tolerância, classificação, posição na régua, ordenação de estados).
- **Conferência automática dos dados**: um script lê as tabelas do arquivo-fonte `.md` e confirma que cada número do JSON é
  idêntico; testes verificam mín ≤ mediana ≤ máx e a média dentro do intervalo.
- **Identidade visual** (extraída do site): base verde-petróleo escura (`#09171B`, `#1A2D33`, `#14272C`), dourado/bege
  (`#DBBD8D`, `#B39975`, cobre `#BC7E36`), verde `#1F4937`, creme `#FEF9EF`; linhas finas douradas; menu/rótulos em
  maiúsculas espaçadas; títulos em Anton; texto em Bahnschrift com alternativa empacotada (Barlow) para quem não tem a fonte.
  Logos do Confina Brasil e da Scot do próprio site (`confinabrasil.com/wp-content/uploads/2025/09/Confina-Brasil-br.webp`
  e `.../Scot-Consultoria.webp`), baixados uma vez e guardados em `src/assets` (marca do próprio cliente); se algum não
  estiver disponível, usa-se o nome em texto como marca provisória. **Bahnschrift não é empacotada** (fonte da Microsoft):
  entra só como primeira opção da lista de fontes, valendo para quem a tem instalada; **Anton** e **Barlow** (licença aberta)
  são empacotadas. *(Decisão do desenho.)* Áreas de gráfico em fundo claro para leitura; cores de texto com contraste verificado.
- **Entrega para a TI:** `dist/` + `GUIA-TI.md` com três formas de publicar (subdomínio, pasta do site, iframe numa página do
  WordPress, com exemplo) e requisitos (arquivos estáticos, sem backend).
- **Prévia privada** para o cliente avaliar no navegador antes da entrega: o `dist/` é publicado como página privada
  (visível só para a conta do cliente, por link), sem hospedagem nem conta nova; a mesma verificação de "sem chamadas externas e
  sem rastreadores" vale para ela. Alternativa se necessário: `dist/` compactado em zip para abrir localmente. *(Decisão do desenho.)*

## 9. Abordagens consideradas
- **A. Aplicativo estático separado (escolhida pelo cliente, "a que for melhor para a TI"):** isolado do WordPress, testável,
  publicável de várias formas. Custo: a TI cria o subdomínio/pasta ou a página com iframe.
- B. Página do WordPress com a ferramenta em iframe: mesmo endereço do site; ajustes de altura/rolagem no celular. É apenas
  uma forma de publicar a opção A.
- C. Plugin do WordPress: mais integrado, porém arriscado no site no ar e não testável aqui. Descartada.

## 10. Pendências e limitações conhecidas
- Relatório com **uma casa decimal** em GMD, GMC, consumo e conversão → comparações grosseiras nesses indicadores; se o cliente
  fornecer valores com duas casas, basta trocar os dados.
- Sem n por estado e sem quartis. Se vierem (ou a lista anônima por propriedade), `q1/q3/n` já têm campo e a régua pode ganhar faixas.
- Valores de GMC e eficiência biológica dependem do critério de carcaça inicial da Scot, que o relatório não descreve (os
  valores do Benchmarking são **declarados** pelas propriedades). O texto de ajuda desses campos usa só as definições do
  relatório (GMC: quilos de carcaça ganhos por dia; eficiência biológica: kg de matéria seca consumidos por arroba de carcaça
  produzida; menor é melhor) e orienta o produtor a usar o mesmo critério que usa na gestão da operação. Lacuna conhecida:
  se a Scot fornecer o critério, o texto é atualizado. *(Decisão do desenho.)*
- Direção "neutro/maior/menor é melhor" de cada indicador é decisão do desenho (§3.1, §6) e pode ser ajustada nos dados.
- Pergunta sobre depreciação foi adotada como proposta e pode ser removida.

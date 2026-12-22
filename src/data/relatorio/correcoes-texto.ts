/**
 * Lista ÚNICA de correções de texto sobre o que vem do HTML do cliente (`docs/fonte/confina-brasil-2026-em-graficos.html`).
 *
 * Duas formas de uso, com a mesma lista:
 * - textos que vêm do `figuras.json` (títulos, notas, aberturas, rótulos) passam por `corrigirDados`, uma vez, ao carregar;
 * - as conclusões, portadas à mão para JSX, já saem corrigidas no código; os testes de paridade aplicam esta lista ao
 *   texto do HTML (gabarito) antes de comparar. Não existe exceção solta por teste: tudo que difere do HTML está aqui.
 *
 * `de` deve aparecer de fato no HTML (gabarito ou dados); um teste falha se uma correção ficar velha.
 * Regra permanente: erro de português de um capítulo novo entra nesta lista (nunca num teste), e idade (de entrada
 * ou de saída) nunca aparece na ferramenta.
 */
export interface CorrecaoTexto {
  id: string;
  /** Trecho do HTML; texto exato, ou expressão regular (com `g`) quando o erro tem várias formas. */
  de: string | RegExp;
  /** Substituição; numa expressão regular, `$1` etc. valem. */
  para: string;
  motivo: string;
  /**
   * Só quando `de` não aparece pronto no gabarito nem no `figuras.json` (a frase é montada na hora pelo HTML e nenhuma
   * seleção do gabarito a produz): trecho do código-fonte do HTML que prova o erro. O teste de correções velhas o procura lá.
   */
  provaNoHtml?: string;
}

export const CORRECOES_TEXTO: readonly CorrecaoTexto[] = [
  // ---- português ----
  {
    id: 'em-linha-com-a-media',
    de: 'em linha com da média',
    para: 'em linha com a média',
    motivo: 'Faltava o artigo: "em linha com a média" (Figura 34).',
    provaNoHtml: "'em linha com'} da média",
  },
  {
    id: 'igual-a-media-geral',
    de: 'igual da média geral',
    para: 'igual à média geral',
    motivo: '"igual" pede a preposição "a": "igual à média geral" (Tabela 38).',
  },
  {
    id: 'igual-a-media',
    de: 'igual que a média',
    para: 'igual à média',
    motivo: '"igual" pede "a", não "que": "igual à média" (Tabela por estado).',
  },
  {
    id: 'sigla-gmd',
    de: 'média geral de gmd',
    para: 'média geral de GMD',
    motivo: 'Sigla em minúsculas por causa do `toLowerCase()` do HTML: GMD se escreve em maiúsculas.',
  },
  {
    id: 'sigla-gmc',
    de: 'média geral de gmc',
    para: 'média geral de GMC',
    motivo: 'Sigla em minúsculas por causa do `toLowerCase()` do HTML: GMC se escreve em maiúsculas.',
  },
  {
    id: 'sigla-ms',
    de: 'média geral de consumo de ms',
    para: 'média geral de consumo de MS',
    motivo: '"MS" (matéria seca) é sigla: maiúsculas.',
  },
  {
    id: 'em-sigla-do-estado',
    de: /\bNo ([A-Z]{2})\b/g,
    para: 'Em $1',
    motivo: 'Estado por sigla não tem gênero fixo ("No SP", "No RJ" soam errado): "Em GO", "Em SP" vale para todos.',
  },
  {
    id: 'percentual-colado',
    de: /(\d) %/g,
    para: '$1%',
    motivo: 'O sinal de percentual vai colado ao número, como no resto da página ("55,8%", não "55,8 %").',
  },
  {
    id: 'nota-estado-sem-dado',
    de: '(–) indicador não informado no estado.',
    para: 'Estado que não informou o indicador não aparece no gráfico.',
    motivo: 'O gráfico não desenha o traço "(–)" da tabela do relatório: o estado sem dado simplesmente não aparece.',
  },
  // ---- idade de entrada e de saída saiu da ferramenta (revisão 2, item 1) ----
  {
    id: 'idade-titulo-tabela-18',
    de: 'Idade e peso na entrada e na saída',
    para: 'Peso na entrada e na saída',
    motivo: 'A Tabela 18 só tem pesos agora: as idades de entrada e de saída saíram da ferramenta.',
  },
  {
    id: 'idade-abertura-indices',
    de: 'O benchmarking de desempenho do macho confinado: peso e idade, ganho,',
    para: 'O benchmarking de desempenho de machos e fêmeas confinados: peso, ganho,',
    motivo: 'Sem idade (saiu da ferramenta); e o capítulo agora traz machos e fêmeas, cada grupo no seu bloco.',
  },
  {
    id: 'idade-texto-tabela-18',
    de: ' e 20 meses e sai com 551 kg e 25 meses.',
    para: ' e sai com 551 kg.',
    motivo: 'Sem idade: o texto da Tabela 18 fala só de peso.',
  },
  // ---- machos e fêmeas, sem estimativa de posição (revisão 1) ----
  {
    id: 'nota-tabela-20-sem-estimativa',
    de: 'Machos confinados. A posição em percentual é uma estimativa desta página, interpolada entre mínimo, mediana e máximo, já que a distribuição completa não foi publicada.',
    para: 'Machos e fêmeas confinados, cada grupo comparado só com o seu.',
    motivo: 'A página não estima posição em percentual; e a figura traz machos e fêmeas em blocos separados.',
  },
  {
    id: 'nota-tabela-18-machos-e-femeas',
    de: 'Machos confinados.',
    para: 'Machos e fêmeas confinados, cada grupo comparado só com o seu.',
    motivo: 'A figura traz machos e fêmeas em blocos separados.',
  },
  // ---- gestão e nutrição (Task 11) ----
  {
    id: 'virgula-antes-do-e-figura-52',
    de: 'estação meteorológica em 29%, e leitura de cocho',
    para: 'estação meteorológica em 29% e leitura de cocho',
    motivo: 'Vírgula errada antes do "e" que liga os dois itens da enumeração (Figura 52).',
  },
  {
    id: 'dois-pontos-seguidos-figura-54',
    de: 'automatizar já é a regra no estado: quem ainda',
    para: 'automatizar já é a regra no estado; quem ainda',
    motivo: 'Dois "dois-pontos" na mesma frase ("…a mistura: … no estado: quem…"): o segundo vira ponto e vírgula (Figura 54).',
  },
  // ---- reposição: a "regra de bolso" não entra (revisão 1) ----
  {
    id: 'nota-figura-40-sem-regra-de-bolso',
    de: 'Regra de bolso calculada para esta página (regressão linear nos pontos médios 1; 3,5; 7,5 e 15 mil cabeças), não faz parte do relatório. O ganho por mil cabeças é maior nas faixas pequenas e menor nas grandes. Sua faixa aparece em vermelho.',
    para: 'Raio médio por faixa de capacidade estática. Sua faixa, se informada, aparece em vermelho.',
    motivo: 'A página não reproduz a "regra de bolso" (regressão do raio por porte) nem estima o raio esperado: a nota fala só das barras por faixa.',
  },
  // ---- rótulo de legenda das Figuras 27 e 28 (decisão do cliente, 2026-12-22) ----
  {
    id: 'rotulo-citado-como-criterio',
    de: 'Critérios citados',
    para: 'Citado como critério',
    motivo: 'Nas Figuras 27 e 28 a pergunta era de múltipla resposta, sem limite de critérios (a soma passa de 100%); "Citado como critério" diz isso sem sugerir que só dois foram escolhidos, e combina com "Citado como principal" do tópico 3.6. Troca só o rótulo exato da legenda.',
  },
  // ---- cor do marcador do produtor: no HTML do cliente era preto; agora o "Você" é um losango dourado com contorno preto ----
  {
    id: 'marcador-voce-losango-dourado',
    de: 'losango preto',
    para: 'losango dourado',
    motivo: 'O "Você" é um losango dourado com contorno preto (decisão do cliente de 2026-12-21, paleta); o HTML dizia "losango preto" (abertura de Índices técnicos e Tabela 20).',
  },
  // ---- pessoas: singular quando o produtor digita 1 (o HTML escreve sempre o plural) ----
  {
    id: 'um-colaborador-singular',
    de: /Você informou 1 colaboradores/g,
    para: 'Você informou 1 colaborador',
    motivo: 'Com 1 colaborador o texto do HTML sairia "1 colaboradores"; a página usa o singular (Tabela 39).',
    provaNoHtml: 'colaboradores no confinamento.',
  },
  {
    id: 'uma-cabeca-singular',
    de: /Você tem 1 cabeças por colaborador/g,
    para: 'Você tem 1 cabeça por colaborador',
    motivo: 'Com 1 cabeça por colaborador o texto do HTML sairia "1 cabeças"; a página usa o singular (Figura 129).',
    provaNoHtml: 'cabeças por colaborador.',
  },
  // ---- IEP: o enquadramento do produtor nos grupos não entra (decisão do cliente, Task 12) ----
  {
    id: 'nota-tabela-24-sem-iep-pessoal',
    de: 'Custo por @ considera custos nutricional e operacional. O IEP pessoal é uma aproximação desta página: o estudo usa os percentis reais da amostra, aqui eles são interpolados entre mínimo, mediana e máximo da Tabela 20.',
    para: 'Custo por @ considera custos nutricional e operacional.',
    motivo: 'A página não calcula o IEP do produtor nem estima percentis: a nota fala só da tabela publicada. O aviso de que a posição dele não é calculada fica no cartão.',
  },
  // ---- números e frases conferidos com o relatório oficial (revisão final) ----
  {
    id: 'tabela-24-28-por-cento-a-mais',
    de: 'no de baixa: 28,1% mais barato.',
    para: 'no de baixa: o grupo de baixa eficiência paga 28,1% a mais.',
    motivo: 'R$ 183,39 é 21,9% mais barato que R$ 234,86; os 28,1% do relatório (tópico 3.6, "uma diferença de 28,1%") são quanto o grupo de baixa eficiência paga A MAIS: (234,86 − 183,39) ÷ 183,39.',
  },
  {
    id: 'tabela-24-custo-baixa-2-casas',
    de: 'EB, kg MS/@ 235 R$ por @ produzida',
    para: 'EB, kg MS/@ 234,86 R$ por @ produzida',
    motivo: 'Custos com 2 casas, como no relatório (Tabela 24 imprime 234,86); o HTML arredondava para 235.',
    provaNoHtml: '${nf(g[3],0)}</span><small>R$ por @ produzida',
  },
  {
    id: 'tabela-24-custo-media-2-casas',
    de: 'EB, kg MS/@ 204 R$ por @ produzida',
    para: 'EB, kg MS/@ 203,68 R$ por @ produzida',
    motivo: 'Custos com 2 casas, como no relatório (Tabela 24 imprime 203,68); o HTML arredondava para 204.',
    provaNoHtml: '${nf(g[3],0)}</span><small>R$ por @ produzida',
  },
  {
    id: 'tabela-24-custo-alta-2-casas',
    de: 'EB, kg MS/@ 183 R$ por @ produzida',
    para: 'EB, kg MS/@ 183,39 R$ por @ produzida',
    motivo: 'Custos com 2 casas, como no relatório (Tabela 24 imprime 183,39); o HTML arredondava para 183.',
    provaNoHtml: '${nf(g[3],0)}</span><small>R$ por @ produzida',
  },
  {
    id: 'tabelas-26-27-dieta-melhor-eb',
    de: 'dieta R$ 12,80/dia',
    para: 'dieta R$ 12,81/dia',
    motivo: 'O texto do relatório (tópico 3.6) dá R$12,81 para o grupo de melhor eficiência biológica; a tabela imprime 12,8 e o HTML completava com zero (12,80).',
  },
  {
    id: 'tabelas-26-27-dieta-pior-eb',
    de: 'R$ 12,60/dia',
    para: 'R$ 12,61/dia',
    motivo: 'O texto do relatório (tópico 3.6) dá R$12,61 para o grupo de pior eficiência biológica; a tabela imprime 12,6 e o HTML completava com zero (12,60).',
  },
  {
    id: 'tabelas-26-27-faixa-da-dieta',
    de: 'R$ 12,30 a 12,80)',
    para: 'R$ 12,30 a 12,81)',
    motivo: 'Mesmo ajuste: o maior custo diário da dieta é o R$12,81 do texto do relatório (e não 12,80), como na legenda da barra.',
    provaNoHtml: 'R$ 12,30 a 12,80',
  },
  {
    id: 'tabela-20-macho-medio',
    de: 'O confinamento médio fica 108 dias',
    para: 'O macho médio fica 108 dias',
    motivo: 'Os números da frase são só dos machos (Tabela 20), e as fêmeas aparecem logo abaixo com outros valores: "o confinamento médio" misturava os dois.',
  },
  {
    id: 'tabela-20-por-dia',
    de: 'e 1,1 kg de carcaça, gasta',
    para: 'e 1,1 kg de carcaça por dia, gasta',
    motivo: 'GMD e GMC são ganhos por dia (relatório: "GMD de 1,6 kg e GMC de 1,1 kg por dia"); sem "por dia" o texto lia como ganho total.',
  },
  {
    id: 'figura-59-faixa-das-edicoes',
    de: 'depois de seis anos praticamente parados em torno de 55,6%.',
    para: 'depois de seis edições praticamente paradas, entre 55,0% e 55,7%.',
    motivo: 'As seis edições anteriores variam de 55,0% (2021) a 55,7% (2023), não "em torno de 55,6%"; o relatório (3.6.1.2) fala em "entre 55,0% e 55,8%" para as sete edições, com 55,8% sendo o de 2026.',
  },
];

/** Aplica a lista, na ordem, a um texto do HTML. */
export function corrigirTexto(texto: string): string {
  let t = texto;
  for (const c of CORRECOES_TEXTO) t = typeof c.de === 'string' ? t.split(c.de).join(c.para) : t.replace(c.de, c.para);
  return t;
}

/** Cópia profunda de um dado do HTML (JSON) com todos os textos corrigidos; números e estrutura ficam iguais. */
export function corrigirDados<T>(valor: T): T {
  if (typeof valor === 'string') return corrigirTexto(valor) as T;
  if (Array.isArray(valor)) return valor.map((x) => corrigirDados(x)) as T;
  if (valor !== null && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, corrigirDados(v)])) as T;
  }
  return valor;
}

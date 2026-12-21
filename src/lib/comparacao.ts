import type { Estatistica, Indicador } from '../data/tipos';

export type Relacao = 'abaixo' | 'igual' | 'acima';

export interface Comparacao {
  /** Relação com a mediana (neutra: nunca é "melhor" nem "pior"); `null` sem mediana. */
  relacaoMediana: Relacao | null;
  foraDoIntervalo: 'abaixo_min' | 'acima_max' | null;
  titulo: string;
  apoio: string | null;
}

/** Folga numérica (em meias unidades) que absorve o erro de ponto flutuante dos decimais digitados. */
const EPSILON = 1e-6;

/**
 * Relaciona o valor com a referência dentro da tolerância de meia unidade da última casa:
 * "igual" quando valor está em [ref − 0,5u, ref + 0,5u), com u = 10^-casas.
 * Os números são postos na escala de meias unidades (valor × 10^casas × 2); ali, o intervalo é
 * [ref − 1, ref + 1) e o erro de ponto flutuante (ex.: 1,65 < 1,6 + 0,05) some com a folga EPSILON.
 */
export function relacionar(valor: number, referencia: number, casas: number): Relacao {
  const escala = 2 * 10 ** casas;
  const v = valor * escala;
  const r = referencia * escala;
  if (v < r - 1 - EPSILON) return 'abaixo';
  if (v < r + 1 - EPSILON) return 'igual';
  return 'acima';
}

function foraDoIntervalo(valor: number, est: Estatistica | null): Comparacao['foraDoIntervalo'] {
  if (!est || est.min === null || est.max === null) return null;
  if (valor < est.min) return 'abaixo_min';
  if (valor > est.max) return 'acima_max';
  return null;
}

const TITULO_DA_RELACAO: Record<Relacao, string> = {
  acima: 'Acima da mediana',
  igual: 'Na mediana',
  abaixo: 'Abaixo da mediana',
};

const APOIO_DA_RELACAO: Record<Relacao, string | null> = {
  acima: 'Maior que o valor de pelo menos metade das propriedades da amostra',
  igual: null,
  abaixo: 'Menor que o valor de pelo menos metade das propriedades da amostra',
};

/**
 * Compara o valor do produtor com a mediana da amostra, sempre de forma neutra (acima, na ou abaixo da mediana),
 * igual para qualquer indicador: a direção do indicador não entra, porque estar acima ou abaixo não é desempenho.
 * A tolerância usa `ind.casas`. O `apoio` descreve só a relação com a mediana (a afirmação exata).
 */
export function compararComAmostra(
  valor: number,
  ind: Pick<Indicador, 'casas'>,
  est: Estatistica | null,
): Comparacao {
  const fora = foraDoIntervalo(valor, est);
  if (!est || est.mediana === null) {
    return { relacaoMediana: null, foraDoIntervalo: fora, titulo: 'Sem referência disponível', apoio: null };
  }
  const relacaoMediana = relacionar(valor, est.mediana, ind.casas);
  return {
    relacaoMediana,
    foraDoIntervalo: fora,
    titulo: TITULO_DA_RELACAO[relacaoMediana],
    apoio: APOIO_DA_RELACAO[relacaoMediana],
  };
}

export interface DiferencaComMedia {
  /** "N% acima da média", "N% abaixo da média", "menos de 1% acima/abaixo da média" ou "Igual à média". */
  texto: string;
  relacao: Relacao;
}

/**
 * Diferença percentual do valor do produtor contra a média da amostra: `(valor / média − 1) × 100`, em número
 * inteiro (meio arredondado para longe do zero). É a única conta que a ferramenta faz sobre o número digitado.
 * Dentro da tolerância de `relacionar` (meia unidade da última casa) o texto é "Igual à média"; diferença que arredonda
 * para 0% vira "menos de 1% acima/abaixo da média". Sem sinal no texto: a palavra acima/abaixo dá o sentido.
 * `null` sem média válida (nula, 0 ou não finita).
 */
export function descreverDiferenca(valor: number, media: number | null, casas: number): DiferencaComMedia | null {
  if (media === null || !Number.isFinite(media) || media === 0 || !Number.isFinite(valor)) return null;
  const relacao = relacionar(valor, media, casas);
  if (relacao === 'igual') return { texto: 'Igual à média', relacao };
  const percentual = Math.abs((valor / media - 1) * 100);
  // Folga de 1e-9: o ponto flutuante não pode derrubar uma metade exata (87,5 → 88) para o lado do zero.
  const inteiro = Math.round(percentual + 1e-9);
  const lado = relacao === 'acima' ? 'acima' : 'abaixo';
  return { texto: `${inteiro === 0 ? 'menos de 1' : inteiro}% ${lado} da média`, relacao };
}

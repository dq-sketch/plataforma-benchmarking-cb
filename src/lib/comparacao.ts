import type { Estatistica, Indicador } from '../data/tipos';

export type Relacao = 'abaixo' | 'igual' | 'acima';

export type Julgamento =
  | 'favoravel'
  | 'intermediario'
  | 'desfavoravel'
  | 'neutro'
  | 'sem_referencia';

export interface Comparacao {
  veredito: 'melhor_ambas' | 'entre' | 'pior_ambas' | 'na_mediana' | 'sem_referencia';
  julgamento: Julgamento;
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

type Veredito = Comparacao['veredito'];

const TITULO_ENTRE = 'Entre a mediana e a média';

// [com média, só mediana]; "entre" só existe quando há média (sem ela a mediana decide sozinha).
const TITULOS_DIRECIONAIS: Record<'melhor_ambas' | 'pior_ambas', [string, string]> = {
  melhor_ambas: ['Melhor que a mediana e a média', 'Melhor que a mediana'],
  pior_ambas: ['Pior que a mediana e a média', 'Pior que a mediana'],
};

const TITULOS_NEUTROS: Record<'melhor_ambas' | 'pior_ambas', [string, string]> = {
  melhor_ambas: ['Acima da mediana e da média', 'Acima da mediana'],
  pior_ambas: ['Abaixo da mediana e da média', 'Abaixo da mediana'],
};

const JULGAMENTO_DIRECIONAL: Record<Exclude<Veredito, 'sem_referencia'>, Julgamento> = {
  melhor_ambas: 'favoravel',
  pior_ambas: 'desfavoravel',
  entre: 'intermediario',
  na_mediana: 'intermediario',
};

function veredicto(
  relMediana: Relacao,
  relMedia: Relacao | null,
  ladoMelhor: Relacao,
): Exclude<Veredito, 'sem_referencia'> {
  if (relMediana === 'igual') return 'na_mediana';
  const ladoPior: Relacao = ladoMelhor === 'acima' ? 'abaixo' : 'acima';
  // Sem média, só a mediana decide; com média, o valor precisa estar do mesmo lado nas duas.
  if (relMediana === ladoMelhor && (relMedia === null || relMedia === ladoMelhor)) {
    return 'melhor_ambas';
  }
  if (relMediana === ladoPior && (relMedia === null || relMedia === ladoPior)) {
    return 'pior_ambas';
  }
  return 'entre';
}

function apoioDaMediana(relMediana: Relacao, direcional: boolean, ladoMelhor: Relacao): string | null {
  if (relMediana === 'igual') return null;
  if (direcional) {
    return relMediana === ladoMelhor
      ? 'Melhor que pelo menos metade das propriedades da amostra'
      : 'Pior que pelo menos metade das propriedades da amostra';
  }
  return relMediana === 'acima'
    ? 'Maior que o valor de pelo menos metade das propriedades da amostra'
    : 'Menor que o valor de pelo menos metade das propriedades da amostra';
}

/**
 * Compara o valor do produtor com a amostra. A tolerância usa `ind.casas`; a direção decide o que é
 * "melhor". O `apoio` descreve só a relação com a mediana (a afirmação exata); a média só entra no veredito.
 */
export function compararComAmostra(
  valor: number,
  ind: Indicador,
  est: Estatistica | null,
): Comparacao {
  const fora = foraDoIntervalo(valor, est);
  if (!est || est.mediana === null) {
    return {
      veredito: 'sem_referencia',
      julgamento: 'sem_referencia',
      foraDoIntervalo: fora,
      titulo: 'Sem referência disponível',
      apoio: null,
    };
  }

  const relMediana = relacionar(valor, est.mediana, ind.casas);
  const relMedia = est.media === null ? null : relacionar(valor, est.media, ind.casas);
  const direcional = ind.direcao !== 'neutro';
  const ladoMelhor: Relacao = ind.direcao === 'menor' ? 'abaixo' : 'acima';
  // Neutro: "acima" faz o papel do lado melhor, só para reaproveitar o veredito.
  const veredito = veredicto(relMediana, relMedia, direcional ? ladoMelhor : 'acima');

  let titulo: string;
  if (veredito === 'na_mediana') {
    titulo = 'Na mediana';
  } else if (veredito === 'entre') {
    titulo = TITULO_ENTRE;
  } else {
    const tabela = direcional ? TITULOS_DIRECIONAIS : TITULOS_NEUTROS;
    titulo = tabela[veredito][relMedia === null ? 1 : 0];
  }

  return {
    veredito,
    julgamento: direcional ? JULGAMENTO_DIRECIONAL[veredito] : 'neutro',
    foraDoIntervalo: fora,
    titulo,
    apoio: apoioDaMediana(relMediana, direcional, ladoMelhor),
  };
}

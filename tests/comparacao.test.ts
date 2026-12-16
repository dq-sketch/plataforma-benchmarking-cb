import { describe, expect, it } from 'vitest';
import { base2026, estatisticaDaAmostra } from '../src/data/base';
import { indicadorPorId } from '../src/data/indicadores';
import { compararComAmostra, diferencaPercentual, formatarDiferenca, relacionar } from '../src/lib/comparacao';
import type { Comparacao } from '../src/lib/comparacao';
import type { Estatistica, Indicador } from '../src/data/tipos';

const gmd = indicadorPorId('gmd');
const eb = indicadorPorId('eb');
const pesoEntrada = indicadorPorId('peso_entrada');
const estGmd = estatisticaDaAmostra(base2026, 'machos', 'gmd');
const estEb = estatisticaDaAmostra(base2026, 'femeas', 'eb');
const estPeso = estatisticaDaAmostra(base2026, 'machos', 'peso_entrada');

const APOIO_MELHOR = 'Melhor que pelo menos metade das propriedades da amostra';
const APOIO_PIOR = 'Pior que pelo menos metade das propriedades da amostra';
const APOIO_MAIOR = 'Maior que o valor de pelo menos metade das propriedades da amostra';
const APOIO_MENOR = 'Menor que o valor de pelo menos metade das propriedades da amostra';

function est(parcial: Partial<Estatistica>): Estatistica {
  return { min: 1, media: 2, mediana: 2, max: 3, q1: null, q3: null, n: null, ...parcial };
}

function indicador(direcao: Indicador['direcao'], casas = 1): Indicador {
  return { ...gmd, direcao, casas };
}

describe('relacionar (tolerância de meia unidade da última casa)', () => {
  it('ref 1,6 com 1 casa: 1,55 a 1,649 contam como na referência', () => {
    expect(relacionar(1.549, 1.6, 1)).toBe('abaixo');
    expect(relacionar(1.55, 1.6, 1)).toBe('igual');
    expect(relacionar(1.6, 1.6, 1)).toBe('igual');
    expect(relacionar(1.649, 1.6, 1)).toBe('igual');
  });

  it('o limite superior é exclusivo, mesmo onde 1.65 < 1.6 + 0.05 em ponto flutuante', () => {
    expect(relacionar(1.65, 1.6, 1)).toBe('acima');
    expect(relacionar(1.7, 1.6, 1)).toBe('acima');
    expect(relacionar(1.5, 1.6, 1)).toBe('abaixo');
  });

  it('2 casas, ref 14,30: 14,295 é igual e 14,305 é acima', () => {
    expect(relacionar(14.295, 14.3, 2)).toBe('igual');
    expect(relacionar(14.305, 14.3, 2)).toBe('acima');
    expect(relacionar(14.294, 14.3, 2)).toBe('abaixo');
    expect(relacionar(14.3049, 14.3, 2)).toBe('igual');
  });

  it('1 casa, ref 174,0: 173,95 é igual e 173,949 é abaixo', () => {
    expect(relacionar(173.95, 174.0, 1)).toBe('igual');
    expect(relacionar(173.949, 174.0, 1)).toBe('abaixo');
    expect(relacionar(174.05, 174.0, 1)).toBe('acima');
    expect(relacionar(174.049, 174.0, 1)).toBe('igual');
  });

  it('0 casas: meia unidade é 0,5', () => {
    expect(relacionar(9.5, 10, 0)).toBe('igual');
    expect(relacionar(9.49, 10, 0)).toBe('abaixo');
    expect(relacionar(10.5, 10, 0)).toBe('acima');
    expect(relacionar(10.49, 10, 0)).toBe('igual');
  });
});

describe('compararComAmostra com dados reais', () => {
  it('GMD machos (mediana 1,6, média 1,6): 1,8 é melhor que ambas', () => {
    expect(compararComAmostra(1.8, gmd, estGmd)).toEqual({
      veredito: 'melhor_ambas',
      julgamento: 'favoravel',
      foraDoIntervalo: null,
      titulo: 'Melhor que a mediana e a média',
      apoio: APOIO_MELHOR,
    });
  });

  it('GMD machos: 1,4 é pior que ambas', () => {
    expect(compararComAmostra(1.4, gmd, estGmd)).toEqual({
      veredito: 'pior_ambas',
      julgamento: 'desfavoravel',
      foraDoIntervalo: null,
      titulo: 'Pior que a mediana e a média',
      apoio: APOIO_PIOR,
    });
  });

  it('GMD machos: 1,6 está na mediana, sem frase de apoio', () => {
    expect(compararComAmostra(1.6, gmd, estGmd)).toEqual({
      veredito: 'na_mediana',
      julgamento: 'intermediario',
      foraDoIntervalo: null,
      titulo: 'Na mediana',
      apoio: null,
    });
  });

  it('fora do intervalo é independente do veredito e sem tolerância', () => {
    expect(compararComAmostra(2.5, gmd, estGmd).foraDoIntervalo).toBe('acima_max');
    expect(compararComAmostra(2.5, gmd, estGmd).veredito).toBe('melhor_ambas');
    expect(compararComAmostra(1.3, gmd, estGmd).foraDoIntervalo).toBeNull();
    expect(compararComAmostra(1.2, gmd, estGmd).foraDoIntervalo).toBe('abaixo_min');
    expect(compararComAmostra(2.2, gmd, estGmd).foraDoIntervalo).toBeNull();
    expect(compararComAmostra(2.21, gmd, estGmd).foraDoIntervalo).toBe('acima_max');
  });

  it('EB fêmeas (menor é melhor; média 173,8 < mediana 174,0)', () => {
    expect(compararComAmostra(170, eb, estEb)).toMatchObject({
      veredito: 'melhor_ambas',
      julgamento: 'favoravel',
      apoio: APOIO_MELHOR,
    });
    expect(compararComAmostra(180, eb, estEb)).toMatchObject({
      veredito: 'pior_ambas',
      julgamento: 'desfavoravel',
      apoio: APOIO_PIOR,
    });
    // abaixo da mediana (melhor) e acima da média (pior)
    expect(compararComAmostra(173.9, eb, estEb)).toEqual({
      veredito: 'entre',
      julgamento: 'intermediario',
      foraDoIntervalo: null,
      titulo: 'Entre a mediana e a média',
      apoio: APOIO_MELHOR,
    });
  });

  it('peso de entrada machos (neutro): 400 é acima da mediana e da média, sem julgamento', () => {
    expect(compararComAmostra(400, pesoEntrada, estPeso)).toEqual({
      veredito: 'melhor_ambas',
      julgamento: 'neutro',
      foraDoIntervalo: null,
      titulo: 'Acima da mediana e da média',
      apoio: APOIO_MAIOR,
    });
  });
});

describe('compararComAmostra: sem referência', () => {
  const esperado: Comparacao = {
    veredito: 'sem_referencia',
    julgamento: 'sem_referencia',
    foraDoIntervalo: null,
    titulo: 'Sem referência disponível',
    apoio: null,
  };

  it('estatística nula', () => {
    expect(compararComAmostra(1.6, gmd, null)).toEqual(esperado);
  });

  it('mediana nula', () => {
    expect(compararComAmostra(1.6, gmd, est({ mediana: null }))).toEqual(esperado);
  });

  it('mediana nula ainda informa fora do intervalo quando há mínimo e máximo', () => {
    expect(compararComAmostra(5, gmd, est({ mediana: null }))).toEqual({
      ...esperado,
      foraDoIntervalo: 'acima_max',
    });
  });
});

describe('compararComAmostra: média nula (só a mediana)', () => {
  const e = est({ min: 1, media: null, mediana: 2, max: 3 });

  it('direcional maior', () => {
    expect(compararComAmostra(2.5, indicador('maior'), e)).toMatchObject({
      veredito: 'melhor_ambas',
      julgamento: 'favoravel',
      titulo: 'Melhor que a mediana',
      apoio: APOIO_MELHOR,
    });
    expect(compararComAmostra(1.5, indicador('maior'), e)).toMatchObject({
      veredito: 'pior_ambas',
      julgamento: 'desfavoravel',
      titulo: 'Pior que a mediana',
      apoio: APOIO_PIOR,
    });
    expect(compararComAmostra(2, indicador('maior'), e)).toMatchObject({
      veredito: 'na_mediana',
      julgamento: 'intermediario',
      titulo: 'Na mediana',
      apoio: null,
    });
  });

  it('direcional menor inverte o sentido', () => {
    expect(compararComAmostra(1.5, indicador('menor'), e)).toMatchObject({
      veredito: 'melhor_ambas',
      titulo: 'Melhor que a mediana',
    });
    expect(compararComAmostra(2.5, indicador('menor'), e)).toMatchObject({
      veredito: 'pior_ambas',
      titulo: 'Pior que a mediana',
    });
  });

  it('neutro', () => {
    expect(compararComAmostra(2.5, indicador('neutro'), e)).toMatchObject({
      veredito: 'melhor_ambas',
      julgamento: 'neutro',
      titulo: 'Acima da mediana',
      apoio: APOIO_MAIOR,
    });
    expect(compararComAmostra(1.5, indicador('neutro'), e)).toMatchObject({
      veredito: 'pior_ambas',
      julgamento: 'neutro',
      titulo: 'Abaixo da mediana',
      apoio: APOIO_MENOR,
    });
    expect(compararComAmostra(2, indicador('neutro'), e)).toMatchObject({
      veredito: 'na_mediana',
      julgamento: 'neutro',
      titulo: 'Na mediana',
      apoio: null,
    });
  });
});

describe('compararComAmostra: tabela de direção e ordem de média e mediana', () => {
  // mediana 10, média 11 (média > mediana) ou média 9 (média < mediana); 1 casa => tolerância ±0,05
  // cada linha: [descrição, valor, veredito, julgamento, apoio]
  const comMediaMaior = est({ min: 5, media: 11, mediana: 10, max: 15 });
  const comMediaMenor = est({ min: 5, media: 9, mediana: 10, max: 15 });

  // direcao 'maior', média > mediana
  const maiorMediaMaior: [string, number, string, string, string | null][] = [
    ['acima de ambas', 12, 'melhor_ambas', 'favoravel', APOIO_MELHOR],
    ['acima da mediana e abaixo da média', 10.5, 'entre', 'intermediario', APOIO_MELHOR],
    ['na mediana', 10, 'na_mediana', 'intermediario', null],
    ['abaixo da mediana (e da média)', 8, 'pior_ambas', 'desfavoravel', APOIO_PIOR],
    ['acima da mediana e na média', 11, 'entre', 'intermediario', APOIO_MELHOR],
  ];
  const maiorMediaMenor: [string, number, string, string, string | null][] = [
    ['acima de ambas', 12, 'melhor_ambas', 'favoravel', APOIO_MELHOR],
    ['acima da média e abaixo da mediana', 9.5, 'entre', 'intermediario', APOIO_PIOR],
    ['na mediana', 10, 'na_mediana', 'intermediario', null],
    ['abaixo de ambas', 8, 'pior_ambas', 'desfavoravel', APOIO_PIOR],
    ['abaixo da mediana e na média', 9, 'entre', 'intermediario', APOIO_PIOR],
  ];
  // direcao 'menor': os mesmos valores, mas o lado melhor é o de baixo
  const menorMediaMaior: [string, number, string, string, string | null][] = [
    ['acima de ambas', 12, 'pior_ambas', 'desfavoravel', APOIO_PIOR],
    ['acima da mediana e abaixo da média', 10.5, 'entre', 'intermediario', APOIO_PIOR],
    ['na mediana', 10, 'na_mediana', 'intermediario', null],
    ['abaixo de ambas', 8, 'melhor_ambas', 'favoravel', APOIO_MELHOR],
    ['acima da mediana e na média', 11, 'entre', 'intermediario', APOIO_PIOR],
  ];
  const menorMediaMenor: [string, number, string, string, string | null][] = [
    ['acima de ambas', 12, 'pior_ambas', 'desfavoravel', APOIO_PIOR],
    ['acima da média e abaixo da mediana', 9.5, 'entre', 'intermediario', APOIO_MELHOR],
    ['na mediana', 10, 'na_mediana', 'intermediario', null],
    ['abaixo de ambas', 8, 'melhor_ambas', 'favoravel', APOIO_MELHOR],
    ['abaixo da mediana e na média', 9, 'entre', 'intermediario', APOIO_MELHOR],
  ];

  const grupos = [
    ['maior, média > mediana', 'maior', comMediaMaior, maiorMediaMaior],
    ['maior, média < mediana', 'maior', comMediaMenor, maiorMediaMenor],
    ['menor, média > mediana', 'menor', comMediaMaior, menorMediaMaior],
    ['menor, média < mediana', 'menor', comMediaMenor, menorMediaMenor],
  ] as const;

  for (const [nome, direcao, estatistica, linhas] of grupos) {
    describe(nome, () => {
      it.each(linhas)('%s (valor %s)', (_descricao, valor, veredito, julgamento, apoio) => {
        expect(compararComAmostra(valor, indicador(direcao), estatistica)).toMatchObject({
          veredito,
          julgamento,
          apoio,
        });
      });
    });
  }

  it('títulos de cada veredito direcional', () => {
    const d = indicador('maior');
    expect(compararComAmostra(12, d, comMediaMaior).titulo).toBe('Melhor que a mediana e a média');
    expect(compararComAmostra(8, d, comMediaMaior).titulo).toBe('Pior que a mediana e a média');
    expect(compararComAmostra(10.5, d, comMediaMaior).titulo).toBe('Entre a mediana e a média');
    expect(compararComAmostra(10, d, comMediaMaior).titulo).toBe('Na mediana');
  });
});

describe('compararComAmostra: neutro com média e mediana', () => {
  const n = indicador('neutro');
  const e = est({ min: 5, media: 11, mediana: 10, max: 15 });

  it('títulos e apoios', () => {
    expect(compararComAmostra(12, n, e)).toMatchObject({
      veredito: 'melhor_ambas',
      julgamento: 'neutro',
      titulo: 'Acima da mediana e da média',
      apoio: APOIO_MAIOR,
    });
    expect(compararComAmostra(8, n, e)).toMatchObject({
      veredito: 'pior_ambas',
      julgamento: 'neutro',
      titulo: 'Abaixo da mediana e da média',
      apoio: APOIO_MENOR,
    });
    expect(compararComAmostra(10.5, n, e)).toMatchObject({
      veredito: 'entre',
      julgamento: 'neutro',
      titulo: 'Entre a mediana e a média',
      apoio: APOIO_MAIOR,
    });
    expect(compararComAmostra(10, n, e)).toMatchObject({
      veredito: 'na_mediana',
      julgamento: 'neutro',
      titulo: 'Na mediana',
      apoio: null,
    });
  });
});

describe('compararComAmostra: tolerância usa as casas do indicador', () => {
  it('com 2 casas, 14,295 e 14,305 em torno de 14,30', () => {
    const custo = indicador('menor', 2);
    const e = est({ min: 10, media: 14.3, mediana: 14.3, max: 20 });
    expect(compararComAmostra(14.295, custo, e).veredito).toBe('na_mediana');
    expect(compararComAmostra(14.305, custo, e).veredito).toBe('pior_ambas');
    expect(compararComAmostra(14.294, custo, e).veredito).toBe('melhor_ambas');
  });

  it('não lê a nota do indicador', () => {
    const comNota = { ...gmd, nota: 'Texto de nota' };
    const r = compararComAmostra(1.8, comNota, estGmd);
    expect(JSON.stringify(r)).not.toContain('Texto de nota');
  });
});

describe('nenhuma saída fala em 25%', () => {
  it('varre títulos e apoios de várias combinações', () => {
    const textos: string[] = [];
    for (const direcao of ['maior', 'menor', 'neutro'] as const) {
      for (const e of [estGmd, null, est({ media: null }), est({ media: 2.5, mediana: 2 })]) {
        for (const v of [0.5, 1.2, 1.6, 1.8, 2, 2.2, 2.4, 2.5, 2.7, 4]) {
          const r = compararComAmostra(v, indicador(direcao), e);
          textos.push(r.titulo, r.apoio ?? '');
        }
      }
    }
    expect(textos.length).toBeGreaterThan(100);
    expect(textos.some((t) => t.includes('25%'))).toBe(false);
  });
});

describe('diferencaPercentual e formatarDiferenca (única conta feita sobre o número do produtor)', () => {
  it('diferença contra a média: (valor − média) / média × 100', () => {
    expect(diferencaPercentual(1.7, 1.6)).toBeCloseTo(6.25, 10);
    expect(diferencaPercentual(100, 107.9)).toBeCloseTo(-7.3216, 3);
    expect(diferencaPercentual(1.6, 1.6)).toBe(0);
  });

  it('média zero ou inválida dá NaN (tratado como ausente)', () => {
    expect(diferencaPercentual(5, 0)).toBeNaN();
    expect(diferencaPercentual(5, Number.NaN)).toBeNaN();
    expect(diferencaPercentual(Number.NaN, 5)).toBeNaN();
  });

  it('formata com 0 casas e sinal; negativo usa o sinal de menos U+2212', () => {
    expect(formatarDiferenca(1.7, 1.6, 1)).toBe('+6%');
    expect(formatarDiferenca(100, 107.9, 1)).toBe('\u22127%');
    expect(formatarDiferenca(100, 107.9, 1)).not.toContain('-');
    expect(formatarDiferenca(1.9, 1.6, 1)).toBe('+19%');
    expect(formatarDiferenca(1.3, 1.6, 1)).toBe('\u221219%');
  });

  it('na média pela tolerância (meia unidade da última casa) não mostra percentual', () => {
    expect(formatarDiferenca(1.6, 1.6, 1)).toBeNull();
    expect(formatarDiferenca(1.64, 1.6, 1)).toBeNull();
    expect(formatarDiferenca(1.55, 1.6, 1)).toBeNull();
    expect(formatarDiferenca(1.65, 1.6, 1)).toBe('+3%'); // limite superior exclusivo
    expect(formatarDiferenca(1.549, 1.6, 1)).toBe('\u22123%');
    expect(formatarDiferenca(14.3, 14.3, 2)).toBeNull();
  });

  it('média nula ou zero: sem percentual', () => {
    expect(formatarDiferenca(1.7, null, 1)).toBeNull();
    expect(formatarDiferenca(1.7, 0, 1)).toBeNull();
  });

  it('sem informar as casas, usa as casas da própria média (exemplo do plano)', () => {
    expect(formatarDiferenca(1.7, 1.6)).toBe('+6%');
    expect(formatarDiferenca(100, 107.9)).toBe('\u22127%');
    expect(formatarDiferenca(1.6, 1.6)).toBeNull();
  });

  it('fora de [mín, máx] da amostra continua sendo só uma diferença (sem aviso)', () => {
    expect(formatarDiferenca(3, 1.6, 1)).toBe('+88%');
    expect(formatarDiferenca(1, 1.6, 1)).toBe('\u221238%');
  });

  it('diferença que arredonda para 0% não mostra percentual (nada de +0% nem −0%)', () => {
    expect(formatarDiferenca(174.1, 174.0, 1)).toBeNull();
    expect(formatarDiferenca(173.9, 174.0, 1)).toBeNull();
    // 1 casa: 380 contra a média 379,9 está fora da tolerância (acima), mas a diferença é 0,03%.
    expect(relacionar(380, 379.9, 1)).toBe('acima');
    expect(formatarDiferenca(380, 379.9, 1)).toBeNull();
    expect(relacionar(551, 551.2, 1)).toBe('abaixo');
    expect(formatarDiferenca(551, 551.2, 1)).toBeNull();
    // diferenças de cerca de 0,4%: ainda arredondam para 0
    expect(formatarDiferenca(100.4, 100, 0)).toBeNull();
    expect(formatarDiferenca(99.6, 100, 0)).toBeNull();
  });

  it('a partir de 0,5% o percentual volta (+1% e −1% continuam aparecendo)', () => {
    expect(formatarDiferenca(101, 100, 0)).toBe('+1%');
    expect(formatarDiferenca(99, 100, 0)).toBe('\u22121%');
    expect(formatarDiferenca(100.5, 100, 1)).toBe('+1%'); // 0,5% arredonda para longe do zero
    expect(formatarDiferenca(99.5, 100, 1)).toBe('\u22121%');
    expect(formatarDiferenca(383, 379.9, 1)).toBe('+1%');
  });

  it('meia exata arredonda para longe do zero, sem erro de ponto flutuante (87,5 → +88%, −37,5 → −38%)', () => {
    expect(formatarDiferenca(3, 1.6, 1)).toBe('+88%');
    expect(formatarDiferenca(1, 1.6, 1)).toBe('\u221238%');
    expect(formatarDiferenca(150, 100, 0)).toBe('+50%');
    expect(formatarDiferenca(102.5, 100, 0)).toBe('+3%');
  });
});

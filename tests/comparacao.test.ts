import { describe, expect, it } from 'vitest';
import { base2026, estatisticaDaAmostra } from '../src/data/base';
import { indicadorPorId } from '../src/data/indicadores';
import { compararComAmostra, descreverDiferenca, relacionar } from '../src/lib/comparacao';
import type { Comparacao } from '../src/lib/comparacao';
import type { Estatistica, Indicador } from '../src/data/tipos';

const gmd = indicadorPorId('gmd');
const eb = indicadorPorId('eb');
const pesoEntrada = indicadorPorId('peso_entrada');
const estGmd = estatisticaDaAmostra(base2026, 'machos', 'gmd');
const estEb = estatisticaDaAmostra(base2026, 'femeas', 'eb');
const estPeso = estatisticaDaAmostra(base2026, 'machos', 'peso_entrada');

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

describe('compararComAmostra com dados reais (relação neutra com a mediana)', () => {
  it('GMD machos (mediana 1,6): 1,8 é acima da mediana', () => {
    expect(compararComAmostra(1.8, gmd, estGmd)).toEqual({
      relacaoMediana: 'acima',
      foraDoIntervalo: null,
      titulo: 'Acima da mediana',
      apoio: APOIO_MAIOR,
    });
  });

  it('GMD machos: 1,4 é abaixo da mediana', () => {
    expect(compararComAmostra(1.4, gmd, estGmd)).toEqual({
      relacaoMediana: 'abaixo',
      foraDoIntervalo: null,
      titulo: 'Abaixo da mediana',
      apoio: APOIO_MENOR,
    });
  });

  it('GMD machos: 1,6 está na mediana, sem frase de apoio', () => {
    expect(compararComAmostra(1.6, gmd, estGmd)).toEqual({
      relacaoMediana: 'igual',
      foraDoIntervalo: null,
      titulo: 'Na mediana',
      apoio: null,
    });
  });

  it('fora do intervalo é independente da relação e sem tolerância', () => {
    expect(compararComAmostra(2.5, gmd, estGmd).foraDoIntervalo).toBe('acima_max');
    expect(compararComAmostra(2.5, gmd, estGmd).relacaoMediana).toBe('acima');
    expect(compararComAmostra(1.3, gmd, estGmd).foraDoIntervalo).toBeNull();
    expect(compararComAmostra(1.2, gmd, estGmd).foraDoIntervalo).toBe('abaixo_min');
    expect(compararComAmostra(2.2, gmd, estGmd).foraDoIntervalo).toBeNull();
    expect(compararComAmostra(2.21, gmd, estGmd).foraDoIntervalo).toBe('acima_max');
  });

  it('EB fêmeas (menor é melhor no relatório; média 173,8 < mediana 174,0): a relação é só com a mediana', () => {
    expect(compararComAmostra(170, eb, estEb)).toMatchObject({ relacaoMediana: 'abaixo', titulo: 'Abaixo da mediana', apoio: APOIO_MENOR });
    expect(compararComAmostra(180, eb, estEb)).toMatchObject({ relacaoMediana: 'acima', titulo: 'Acima da mediana', apoio: APOIO_MAIOR });
    // abaixo da mediana, acima da média: a média não entra mais no título
    expect(compararComAmostra(173.9, eb, estEb)).toEqual({
      relacaoMediana: 'abaixo',
      foraDoIntervalo: null,
      titulo: 'Abaixo da mediana',
      apoio: APOIO_MENOR,
    });
    expect(compararComAmostra(173.96, eb, estEb)).toMatchObject({ relacaoMediana: 'igual', titulo: 'Na mediana', apoio: null });
  });

  it('peso de entrada machos (neutro): 400 é acima da mediana', () => {
    expect(compararComAmostra(400, pesoEntrada, estPeso)).toEqual({
      relacaoMediana: 'acima',
      foraDoIntervalo: null,
      titulo: 'Acima da mediana',
      apoio: APOIO_MAIOR,
    });
  });
});

describe('compararComAmostra: sem referência', () => {
  const esperado: Comparacao = {
    relacaoMediana: null,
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

describe('compararComAmostra: a mesma frase para indicador neutro, "maior" e "menor"', () => {
  const e = est({ min: 5, media: 11, mediana: 10, max: 15 });
  const direcoes = ['neutro', 'maior', 'menor'] as const;

  it.each([
    [12, 'Acima da mediana', APOIO_MAIOR],
    [8, 'Abaixo da mediana', APOIO_MENOR],
    [10.5, 'Acima da mediana', APOIO_MAIOR],
    [9.5, 'Abaixo da mediana', APOIO_MENOR],
    [10, 'Na mediana', null],
  ])('valor %s contra mediana 10 e média 11', (valor, titulo, apoio) => {
    for (const direcao of direcoes) {
      expect(compararComAmostra(valor, indicador(direcao), e)).toMatchObject({ titulo, apoio });
    }
  });

  it('média nula: só a mediana, igual para as três direções', () => {
    const semMedia = est({ min: 1, media: null, mediana: 2, max: 3 });
    for (const direcao of direcoes) {
      expect(compararComAmostra(2.5, indicador(direcao), semMedia)).toMatchObject({ titulo: 'Acima da mediana', apoio: APOIO_MAIOR });
      expect(compararComAmostra(1.5, indicador(direcao), semMedia)).toMatchObject({ titulo: 'Abaixo da mediana', apoio: APOIO_MENOR });
      expect(compararComAmostra(2, indicador(direcao), semMedia)).toMatchObject({ titulo: 'Na mediana', apoio: null });
    }
  });
});

describe('compararComAmostra: tolerância usa as casas do indicador', () => {
  it('com 2 casas, 14,295 e 14,305 em torno de 14,30', () => {
    const custo = indicador('menor', 2);
    const e = est({ min: 10, media: 14.3, mediana: 14.3, max: 20 });
    expect(compararComAmostra(14.295, custo, e).relacaoMediana).toBe('igual');
    expect(compararComAmostra(14.305, custo, e).relacaoMediana).toBe('acima');
    expect(compararComAmostra(14.294, custo, e).relacaoMediana).toBe('abaixo');
  });

  it('não lê a nota do indicador', () => {
    const comNota = { ...gmd, nota: 'Texto de nota' };
    const r = compararComAmostra(1.8, comNota, estGmd);
    expect(JSON.stringify(r)).not.toContain('Texto de nota');
  });
});

describe('nenhuma saída fala em 25% nem em julgamento', () => {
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
    expect(textos.some((t) => /melhor|pior|favor|intermedi|julgamento/i.test(t))).toBe(false);
  });
});

describe('descreverDiferenca (única conta feita sobre o número do produtor)', () => {
  it('110 contra 100: "10% acima da média"; 90 contra 100: "10% abaixo da média"', () => {
    expect(descreverDiferenca(110, 100, 1)).toEqual({ texto: '10% acima da média', relacao: 'acima' });
    expect(descreverDiferenca(90, 100, 1)).toEqual({ texto: '10% abaixo da média', relacao: 'abaixo' });
  });

  it('1,7 contra a média 1,6 (1 casa): "6% acima da média" (6,25% arredonda para 6)', () => {
    expect(descreverDiferenca(1.7, 1.6, 1)).toEqual({ texto: '6% acima da média', relacao: 'acima' });
  });

  it('o texto não leva sinal "+" nem "−" nem hífen: a palavra dá o sentido', () => {
    for (const [v, m] of [[1.3, 1.6], [100, 107.9], [1.9, 1.6], [90, 100]] as const) {
      expect(descreverDiferenca(v, m, 1)?.texto).not.toMatch(/[+\u2212-]/);
    }
    expect(descreverDiferenca(100, 107.9, 1)?.texto).toBe('7% abaixo da média');
    expect(descreverDiferenca(1.3, 1.6, 1)?.texto).toBe('19% abaixo da média');
  });

  it('igual à média pela tolerância (meia unidade da última casa): "Igual à média"', () => {
    const igual = { texto: 'Igual à média', relacao: 'igual' };
    expect(descreverDiferenca(1.6, 1.6, 1)).toEqual(igual);
    expect(descreverDiferenca(1.64, 1.6, 1)).toEqual(igual);
    expect(descreverDiferenca(1.55, 1.6, 1)).toEqual(igual);
    expect(descreverDiferenca(14.3, 14.3, 2)).toEqual(igual);
    expect(descreverDiferenca(174.04, 174.0, 1)).toEqual(igual);
  });

  it('limite superior da tolerância é exclusivo; limite inferior é inclusivo', () => {
    expect(descreverDiferenca(1.65, 1.6, 1)).toEqual({ texto: '3% acima da média', relacao: 'acima' });
    expect(descreverDiferenca(1.549, 1.6, 1)).toEqual({ texto: '3% abaixo da média', relacao: 'abaixo' });
  });

  it('média ausente, zero ou não finita: null', () => {
    expect(descreverDiferenca(1.7, null, 1)).toBeNull();
    expect(descreverDiferenca(1.7, 0, 1)).toBeNull();
    expect(descreverDiferenca(1.7, Number.NaN, 1)).toBeNull();
    expect(descreverDiferenca(1.7, Number.POSITIVE_INFINITY, 1)).toBeNull();
  });

  it('fora de [mín, máx] da amostra continua sendo só uma diferença (sem aviso)', () => {
    expect(descreverDiferenca(3, 1.6, 1)?.texto).toBe('88% acima da média');
    expect(descreverDiferenca(1, 1.6, 1)?.texto).toBe('38% abaixo da média');
  });

  it('diferença que arredonda para 0% diz "menos de 1%" (nunca "0%")', () => {
    // 1 casa: 380 contra a média 379,9 está fora da tolerância (acima), mas a diferença é 0,03%.
    expect(relacionar(380, 379.9, 1)).toBe('acima');
    expect(descreverDiferenca(380, 379.9, 1)).toEqual({ texto: 'menos de 1% acima da média', relacao: 'acima' });
    expect(relacionar(551, 551.2, 1)).toBe('abaixo');
    expect(descreverDiferenca(551, 551.2, 1)).toEqual({ texto: 'menos de 1% abaixo da média', relacao: 'abaixo' });
    expect(descreverDiferenca(100.3, 100, 1)?.texto).toBe('menos de 1% acima da média');
    expect(descreverDiferenca(100.4, 100, 1)?.texto).toBe('menos de 1% acima da média');
    expect(descreverDiferenca(99.6, 100, 1)?.texto).toBe('menos de 1% abaixo da média');
    expect(descreverDiferenca(174.1, 174.0, 1)?.texto).toBe('menos de 1% acima da média'); // 0,06%: fora da tolerância
    expect(descreverDiferenca(173.9, 174.0, 1)?.texto).toBe('menos de 1% abaixo da média');
  });

  it('a partir de 0,5% o inteiro volta (1% acima e 1% abaixo)', () => {
    expect(descreverDiferenca(101, 100, 0)?.texto).toBe('1% acima da média');
    expect(descreverDiferenca(99, 100, 0)?.texto).toBe('1% abaixo da média');
    expect(descreverDiferenca(100.5, 100, 1)?.texto).toBe('1% acima da média'); // 0,5% arredonda para longe do zero
    expect(descreverDiferenca(99.5, 100, 1)?.texto).toBe('1% abaixo da média');
    expect(descreverDiferenca(383, 379.9, 1)?.texto).toBe('1% acima da média');
  });

  it('meia exata arredonda para longe do zero, sem erro de ponto flutuante (87,5 → 88, 37,5 → 38)', () => {
    expect(descreverDiferenca(3, 1.6, 1)?.texto).toBe('88% acima da média');
    expect(descreverDiferenca(1, 1.6, 1)?.texto).toBe('38% abaixo da média');
    expect(descreverDiferenca(150, 100, 0)?.texto).toBe('50% acima da média');
    expect(descreverDiferenca(102.5, 100, 0)?.texto).toBe('3% acima da média');
    expect(descreverDiferenca(100.4, 100, 0)?.texto).toBe('Igual à média'); // dentro de ±0,5 com 0 casas
  });
});

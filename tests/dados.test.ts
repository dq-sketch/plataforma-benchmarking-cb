import { describe, expect, it } from 'vitest';
import {
  base2026,
  estatisticaDaAmostra,
  mediaGeralEstados,
  mediasEstaduais,
} from '../src/data/base';
import type { Estatistica } from '../src/data/tipos';

describe('base de referência 2026', () => {
  it('edição 2026', () => {
    expect(base2026.edicao).toBe('2026');
  });

  it('valores exatos do relatório', () => {
    expect(base2026.amostra.machos.gmd).toMatchObject({ min: 1.3, media: 1.6, mediana: 1.6, max: 2.2 });
    expect(base2026.amostra.femeas.eb).toMatchObject({
      min: 141.2,
      media: 173.8,
      mediana: 174.0,
      max: 208.6,
    });
    expect(base2026.amostra.unica.diaria).toMatchObject({
      min: 10.54,
      media: 14.44,
      mediana: 14.3,
      max: 21.0,
    });
    expect(base2026.amostra.unica.custo_arroba?.mediana).toBe(215);
  });

  it('estatisticaDaAmostra: custos leem a amostra única', () => {
    expect(estatisticaDaAmostra(base2026, 'custos', 'diaria')).toEqual(base2026.amostra.unica.diaria);
    expect(estatisticaDaAmostra(base2026, 'machos', 'gmd')).toEqual(base2026.amostra.machos.gmd);
    expect(estatisticaDaAmostra(base2026, 'femeas', 'eb')).toEqual(base2026.amostra.femeas.eb);
  });

  it('estatisticaDaAmostra devolve null quando não há dado', () => {
    expect(estatisticaDaAmostra(base2026, 'machos', 'diaria')).toBeNull();
    expect(estatisticaDaAmostra(base2026, 'custos', 'gmd')).toBeNull();
  });

  it('valores por estado, com `*` e `-`', () => {
    expect(base2026.estados.machos.MT?.eb).toEqual({ valor: 140.8, amostraReduzida: false });
    expect(base2026.estados.femeas.ES?.rc).toEqual({ valor: 51.1, amostraReduzida: true });
    expect(base2026.estados.machos.PR?.cms).toEqual({ valor: null, amostraReduzida: false });
    expect(base2026.estados.machos.PR?.eb).toEqual({ valor: null, amostraReduzida: false });
    expect(base2026.estados.machos.SC?.peso_entrada).toEqual({ valor: null, amostraReduzida: true });
  });

  it('mediasEstaduais omite valor nulo e preserva a marca de amostra reduzida', () => {
    const lista = mediasEstaduais(base2026, 'machos', 'peso_entrada');
    expect(lista.some((e) => e.uf === 'SC')).toBe(false);
    expect(lista).toHaveLength(16);
    expect(lista.find((e) => e.uf === 'MT')).toEqual({ uf: 'MT', valor: 384.7, amostraReduzida: false });
    expect(lista.find((e) => e.uf === 'AC')?.amostraReduzida).toBe(true);
    expect(mediasEstaduais(base2026, 'custos', 'diaria')).toHaveLength(14);
  });

  it('mediasEstaduais devolve vazio para indicador sem dado estadual', () => {
    expect(mediasEstaduais(base2026, 'machos', 'ca')).toEqual([]);
    expect(mediasEstaduais(base2026, 'custos', 'custo_arroba')).toEqual([]);
  });

  it('média geral dos estados: diária 14,67 difere da média da amostra 14,44', () => {
    expect(mediaGeralEstados(base2026, 'custos', 'diaria')).toBe(14.67);
    expect(base2026.amostra.unica.diaria?.media).toBe(14.44);
    expect(mediaGeralEstados(base2026, 'custos', 'custo_nutricional')).toBe(12.5);
    expect(mediaGeralEstados(base2026, 'custos', 'custo_operacional')).toBe(2.17);
    expect(mediaGeralEstados(base2026, 'machos', 'peso_entrada')).toBe(379.9);
    expect(mediaGeralEstados(base2026, 'femeas', 'eb')).toBe(173.8);
    expect(mediaGeralEstados(base2026, 'machos', 'ca')).toBeNull();
  });

  it('depreciação do custo operacional', () => {
    expect(base2026.depreciacao).toEqual({ inclui: 2.35, naoInclui: 1.82 });
  });

  it('invariantes de toda estatística da amostra', () => {
    const grupos = Object.entries(base2026.amostra) as [string, Record<string, Estatistica>][];
    let total = 0;
    for (const [grupo, indicadores] of grupos) {
      for (const [id, e] of Object.entries(indicadores)) {
        total++;
        const rotulo = `${grupo}/${id}`;
        expect(e.min, rotulo).not.toBeNull();
        expect(e.media, rotulo).not.toBeNull();
        expect(e.mediana, rotulo).not.toBeNull();
        expect(e.max, rotulo).not.toBeNull();
        expect(e.min! <= e.mediana!, `${rotulo} min ≤ mediana`).toBe(true);
        expect(e.mediana! <= e.max!, `${rotulo} mediana ≤ max`).toBe(true);
        expect(e.min! <= e.media!, `${rotulo} min ≤ media`).toBe(true);
        expect(e.media! <= e.max!, `${rotulo} media ≤ max`).toBe(true);
        expect(e.q1, rotulo).toBeNull();
        expect(e.q3, rotulo).toBeNull();
        expect(e.n, rotulo).toBeNull();
      }
    }
    // 9 + 9 zootécnicos + 4 custos
    expect(total).toBe(22);
  });

  it('separação de grupos: custos só na amostra única, zootécnicos só em machos/fêmeas', () => {
    const custos = ['custo_nutricional', 'custo_operacional', 'diaria', 'custo_arroba'];
    for (const g of ['machos', 'femeas'] as const) {
      for (const c of custos) expect(base2026.amostra[g], `${g}/${c}`).not.toHaveProperty(c);
    }
    expect(Object.keys(base2026.amostra.unica).sort()).toEqual([...custos].sort());
  });

  it('nenhum estado de custos tem peso de entrada; machos/fêmeas não têm custos nem ca', () => {
    for (const [uf, v] of Object.entries(base2026.estados.custos)) {
      expect(v, uf).not.toHaveProperty('peso_entrada');
      expect(Object.keys(v).sort(), uf).toEqual(['custo_nutricional', 'custo_operacional', 'diaria']);
    }
    for (const g of ['machos', 'femeas'] as const) {
      for (const [uf, v] of Object.entries(base2026.estados[g])) {
        expect(Object.keys(v).sort(), `${g}/${uf}`).toEqual(
          ['cms', 'dias_cocho', 'eb', 'gmc', 'gmd', 'peso_entrada', 'peso_saida', 'rc'],
        );
      }
    }
  });

  it('17 estados em machos e fêmeas; 14 em custos', () => {
    expect(Object.keys(base2026.estados.machos)).toHaveLength(17);
    expect(Object.keys(base2026.estados.femeas)).toHaveLength(17);
    expect(Object.keys(base2026.estados.custos)).toHaveLength(14);
  });
});

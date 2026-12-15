import { describe, expect, it } from 'vitest';
import {
  INDICADORES,
  INDICADORES_CUSTOS,
  INDICADORES_ZOOTECNICOS,
  UFS,
  indicadorPorId,
} from '../src/data/indicadores';
import type { IndicadorId } from '../src/data/tipos';

const IDS: IndicadorId[] = [
  'peso_entrada',
  'peso_saida',
  'dias_cocho',
  'cms',
  'gmd',
  'gmc',
  'rc',
  'ca',
  'eb',
  'custo_nutricional',
  'custo_operacional',
  'diaria',
  'custo_arroba',
];
const CUSTOS: IndicadorId[] = ['custo_nutricional', 'custo_operacional', 'diaria', 'custo_arroba'];

describe('indicadores', () => {
  it('tem 13 indicadores, na ordem esperada', () => {
    expect(INDICADORES.map((i) => i.id)).toEqual(IDS);
  });

  it('busca por id e usa o nome GMC', () => {
    expect(indicadorPorId('gmc').nome).toBe('Ganho de carcaça médio (GMC)');
    for (const id of IDS) expect(indicadorPorId(id).id).toBe(id);
  });

  it('define a direção de cada indicador', () => {
    const direcao = (id: IndicadorId) => indicadorPorId(id).direcao;
    for (const id of ['gmd', 'gmc', 'rc'] as const) expect(direcao(id)).toBe('maior');
    for (const id of ['ca', 'eb', ...CUSTOS] as const) expect(direcao(id)).toBe('menor');
    for (const id of ['peso_entrada', 'peso_saida', 'dias_cocho', 'cms'] as const)
      expect(direcao(id)).toBe('neutro');
  });

  it('usa 2 casas só nos custos e 1 nos demais', () => {
    for (const i of INDICADORES) expect(i.casas).toBe(CUSTOS.includes(i.id) ? 2 : 1);
  });

  it('separa zootécnicos e custos', () => {
    expect(INDICADORES_ZOOTECNICOS.map((i) => i.id)).toEqual(IDS.slice(0, 9));
    expect(INDICADORES_CUSTOS.map((i) => i.id)).toEqual(CUSTOS);
    expect(INDICADORES_ZOOTECNICOS.every((i) => i.grupo === 'zootecnico')).toBe(true);
    expect(INDICADORES_CUSTOS.every((i) => i.grupo === 'custo')).toBe(true);
  });

  it('não tem indicador de idade nem de PCQ', () => {
    for (const i of INDICADORES) {
      expect(i.id).not.toMatch(/idade|pcq/);
    }
  });

  it('tem unidades, ajuda e notas definidas', () => {
    for (const i of INDICADORES) {
      expect(i.unidade.length).toBeGreaterThan(0);
      expect(i.ajuda.length).toBeGreaterThan(0);
    }
    const comNota = INDICADORES.filter((i) => i.nota !== null).map((i) => i.id);
    expect(comNota).toEqual(['dias_cocho', 'eb', 'diaria']);
    expect(indicadorPorId('dias_cocho').nota).toBe('Não é classificado como melhor ou pior.');
    expect(indicadorPorId('eb').nota).toBe(
      'Depende do peso, dos dias de cocho, da categoria e da genética; compare com a sua realidade.',
    );
    expect(indicadorPorId('diaria').nota).toBe(
      'Interprete junto com o desempenho: menor diária nem sempre é melhor.',
    );
  });

  it('usa os textos de ajuda fixados para GMC e eficiência biológica', () => {
    const fim = 'Use o mesmo critério que você usa na gestão da operação.';
    expect(indicadorPorId('gmc').ajuda).toBe(`Quilos de carcaça ganhos por animal por dia. ${fim}`);
    expect(indicadorPorId('eb').ajuda).toBe(
      `Quilos de matéria seca consumidos para produzir uma arroba de carcaça. Menor é melhor. ${fim}`,
    );
  });

  it('a ajuda da conversão alimentar não afirma critério que o relatório não traz', () => {
    expect(indicadorPorId('ca').ajuda).not.toContain('Menor é melhor');
  });

  it('nenhum texto contém "GCM"', () => {
    const textos = INDICADORES.flatMap((i) => [i.id, i.nome, i.unidade, i.ajuda, i.nota ?? '']);
    for (const t of textos) expect(t).not.toMatch(/GCM/i);
    for (const u of UFS) expect(`${u.sigla} ${u.nome}`).not.toMatch(/GCM/i);
  });
});

describe('UFS', () => {
  it('tem 17 entradas únicas', () => {
    expect(UFS).toHaveLength(17);
    expect(new Set(UFS.map((u) => u.sigla)).size).toBe(17);
    expect(new Set(UFS.map((u) => u.nome)).size).toBe(17);
  });

  it('tem as siglas e nomes esperados', () => {
    expect(UFS.map((u) => `${u.sigla} ${u.nome}`)).toEqual([
      'AC Acre',
      'BA Bahia',
      'ES Espírito Santo',
      'GO Goiás',
      'MA Maranhão',
      'MG Minas Gerais',
      'MS Mato Grosso do Sul',
      'MT Mato Grosso',
      'PA Pará',
      'PI Piauí',
      'PR Paraná',
      'RJ Rio de Janeiro',
      'RO Rondônia',
      'RS Rio Grande do Sul',
      'SC Santa Catarina',
      'SP São Paulo',
      'TO Tocantins',
    ]);
  });
});

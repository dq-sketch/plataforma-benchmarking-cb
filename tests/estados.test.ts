import { describe, expect, it } from 'vitest';
import { base2026 } from '../src/data/base';
import { indicadorPorId } from '../src/data/indicadores';
import { indicadoresComDadoEstadual, montarBarras } from '../src/lib/estados';

const eb = indicadorPorId('eb');
const pesoEntrada = indicadorPorId('peso_entrada');
const rc = indicadorPorId('rc');
const gmd = indicadorPorId('gmd');
const diaria = indicadorPorId('diaria');

const chaves = (barras: { chave: string }[]) => barras.map((b) => b.chave);

describe('indicadoresComDadoEstadual', () => {
  it('machos: tem eficiência biológica, mas não conversão alimentar nem custos', () => {
    const ids = indicadoresComDadoEstadual(base2026, 'machos');
    expect(ids).toContain('eb');
    expect(ids).not.toContain('ca');
    expect(ids).not.toContain('custo_arroba');
  });

  it('machos e fêmeas: oito indicadores na ordem da lista de indicadores', () => {
    const esperado = ['peso_entrada', 'peso_saida', 'dias_cocho', 'cms', 'gmd', 'gmc', 'rc', 'eb'];
    expect(indicadoresComDadoEstadual(base2026, 'machos')).toEqual(esperado);
    expect(indicadoresComDadoEstadual(base2026, 'femeas')).toEqual(esperado);
  });

  it('custos: nutricional, operacional e diária', () => {
    expect(indicadoresComDadoEstadual(base2026, 'custos')).toEqual([
      'custo_nutricional',
      'custo_operacional',
      'diaria',
    ]);
  });
});

describe('montarBarras: machos, eficiência biológica (menor é melhor)', () => {
  it('ordena do menor para o maior valor, informa estado sem dado e a média geral', () => {
    const r = montarBarras(base2026, 'machos', eb, null, null);
    expect(r.barras.slice(0, 3).map((b) => [b.chave, b.valor])).toEqual([
      ['PA', 136.9],
      ['RO', 139.6],
      ['MT', 140.8],
    ]);
    expect(r.barras).toHaveLength(16);
    expect(r.ufsSemDado).toEqual(['PR']);
    expect(r.mediaGeral).toBe(147.3);
    expect(r.barras.every((b) => b.tipo === 'estado' && !b.destacada)).toBe(true);
  });

  it('usa o nome do estado como rótulo', () => {
    const r = montarBarras(base2026, 'machos', eb, null, null);
    expect(r.barras[0]).toMatchObject({ chave: 'PA', rotulo: 'PA', amostraReduzida: false });
  });

  it('insere a barra do produtor na posição do valor e destaca só o estado dele', () => {
    const r = montarBarras(base2026, 'machos', eb, 145.9, 'MG');
    const ordem = chaves(r.barras);
    const i = ordem.indexOf('voce');
    expect(ordem[i - 1]).toBe('SC');
    expect(ordem[i + 1]).toBe('MA');
    expect(r.barras[i]).toEqual({
      chave: 'voce',
      rotulo: 'Sua propriedade',
      valor: 145.9,
      tipo: 'voce',
      amostraReduzida: false,
      destacada: false,
    });
    expect(r.barras.filter((b) => b.destacada).map((b) => b.chave)).toEqual(['MG']);
  });

  it('"OUTRO" não destaca nenhum estado', () => {
    const r = montarBarras(base2026, 'machos', eb, 145.9, 'OUTRO');
    expect(r.barras.some((b) => b.destacada)).toBe(false);
    expect(chaves(r.barras)).toContain('voce');
  });

  it('sem UF não destaca nenhum estado', () => {
    const r = montarBarras(base2026, 'machos', eb, 145.9, null);
    expect(r.barras.some((b) => b.destacada)).toBe(false);
  });

  it('UF sem dado para o indicador (PR) não destaca nada e não dá erro', () => {
    const r = montarBarras(base2026, 'machos', eb, 145.9, 'PR');
    expect(r.barras.some((b) => b.destacada)).toBe(false);
    expect(chaves(r.barras)).toContain('voce');
  });

  it('valor do produtor ausente: nenhuma barra "voce"', () => {
    const r = montarBarras(base2026, 'machos', eb, null, 'MG');
    expect(chaves(r.barras)).not.toContain('voce');
    expect(r.barras.filter((b) => b.destacada).map((b) => b.chave)).toEqual(['MG']);
  });

  it('valor do produtor não finito: nenhuma barra "voce"', () => {
    for (const valor of [NaN, Infinity, -Infinity]) {
      const r = montarBarras(base2026, 'machos', eb, valor, 'MG');
      expect(chaves(r.barras)).not.toContain('voce');
    }
  });

  it('produtor com valor melhor que todos fica no topo; pior que todos, no fim', () => {
    expect(chaves(montarBarras(base2026, 'machos', eb, 100, null).barras)[0]).toBe('voce');
    const pior = chaves(montarBarras(base2026, 'machos', eb, 300, null).barras);
    expect(pior[pior.length - 1]).toBe('voce');
  });
});

describe('montarBarras: indicador neutro e estado sem dado', () => {
  it('peso de entrada dos machos: ordem decrescente, SC fora', () => {
    const r = montarBarras(base2026, 'machos', pesoEntrada, null, null);
    expect(r.barras[0]).toMatchObject({ chave: 'TO', valor: 418.6 });
    expect(r.ufsSemDado).toContain('SC');
    expect(r.ufsSemDado).toEqual(['SC']);
    expect(chaves(r.barras)).not.toContain('SC');
    const valores = r.barras.map((b) => b.valor);
    expect(valores).toEqual([...valores].sort((a, b) => b - a));
  });
});

describe('montarBarras: maior é melhor', () => {
  it('ordena do maior para o menor', () => {
    const r = montarBarras(base2026, 'machos', rc, null, null);
    const valores = r.barras.map((b) => b.valor);
    expect(valores).toEqual([...valores].sort((a, b) => b - a));
    expect(r.mediaGeral).toBe(55.8);
  });
});

describe('montarBarras: fêmeas', () => {
  it('rendimento de carcaça: ES é amostra reduzida, BA não', () => {
    const r = montarBarras(base2026, 'femeas', rc, null, null);
    expect(r.barras.find((b) => b.chave === 'ES')?.amostraReduzida).toBe(true);
    expect(r.barras.find((b) => b.chave === 'BA')?.amostraReduzida).toBe(false);
    expect(r.barras[0]).toMatchObject({ chave: 'TO', valor: 54 });
    expect(r.mediaGeral).toBe(52.8);
  });

  it('eficiência biológica: cinco estados sem dado (como no relatório) e média geral 173,8', () => {
    const r = montarBarras(base2026, 'femeas', eb, null, null);
    expect(r.ufsSemDado).toEqual(['AC', 'GO', 'PR', 'SC', 'TO']);
    expect(r.barras.map((b) => [b.chave, b.valor])).toEqual([
      ['RJ', 154.2],
      ['MA', 160],
      ['BA', 161.4],
      ['SP', 162.5],
      ['PA', 165.2],
      ['PI', 165.5],
      ['RO', 170.8],
      ['MG', 176.1],
      ['MT', 181.3],
      ['MS', 181.6],
      ['RS', 192.3],
      ['ES', 194],
    ]);
    expect(r.mediaGeral).toBe(173.8);
  });

  it('não mistura machos e fêmeas', () => {
    const machos = montarBarras(base2026, 'machos', eb, null, null);
    const femeas = montarBarras(base2026, 'femeas', eb, null, null);
    expect(machos.barras.find((b) => b.chave === 'BA')?.valor).toBe(150.5);
    expect(femeas.barras.find((b) => b.chave === 'BA')?.valor).toBe(161.4);
  });
});

describe('montarBarras: custos', () => {
  it('diária: média geral 14,67 e três estados sem dado', () => {
    const r = montarBarras(base2026, 'custos', diaria, null, null);
    expect(r.mediaGeral).toBe(14.67);
    expect(r.ufsSemDado).toEqual(['PI', 'RJ', 'SC']);
    expect(r.barras).toHaveLength(14);
    expect(r.barras[0]).toMatchObject({ chave: 'MT', valor: 13.01 });
    expect(r.barras[r.barras.length - 1]).toMatchObject({ chave: 'MA', valor: 15.96 });
  });
});

describe('montarBarras: empates', () => {
  it('estados empatados ficam na ordem da lista de UFs e a barra do produtor vem depois de todos', () => {
    // GMD das fêmeas (maior é melhor): PI e RJ com 1,6; BA, MA, MS, RO, RS e TO com 1,4; MG com 1,3.
    const r = montarBarras(base2026, 'femeas', gmd, 1.4, null);
    expect(chaves(r.barras).slice(0, 10)).toEqual([
      'PI',
      'RJ',
      'BA',
      'MA',
      'MS',
      'RO',
      'RS',
      'TO',
      'voce',
      'MG',
    ]);
    expect(r.ufsSemDado).toEqual(['AC']);
  });

  it('empate com um único estado (menor é melhor): a barra do produtor vem logo depois', () => {
    // Diária: AC e BA empatadas em 14,65.
    const r = montarBarras(base2026, 'custos', diaria, 14.65, 'BA');
    const ordem = chaves(r.barras);
    const i = ordem.indexOf('voce');
    expect(ordem.slice(i - 2, i + 2)).toEqual(['AC', 'BA', 'voce', 'RO']);
  });

  it('o empate não altera a ordem dos estados quando o produtor não participa', () => {
    const r = montarBarras(base2026, 'custos', diaria, null, null);
    const ordem = chaves(r.barras);
    expect(ordem.indexOf('AC')).toBe(ordem.indexOf('BA') - 1);
  });
});

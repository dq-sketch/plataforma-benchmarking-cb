import { describe, expect, it } from 'vitest';
import {
  ALVOS_CONFERIDOS,
  FORMULAS,
  LIMIAR_RELEVANCIA,
  assinaturaDe,
  conferirConsistencia,
} from '../src/lib/consistencia';
import { lerNumero } from '../src/lib/numero';

/** Monta `valores` (texto digitado) e `efetivos` (número lido do mesmo texto) a partir de textos por chave. */
function entradas(textos: Record<string, string>) {
  const efetivos: Record<string, number | null> = {};
  for (const [k, t] of Object.entries(textos)) efetivos[k] = lerNumero(t);
  return { valores: textos, efetivos };
}
const conferir = (textos: Record<string, string>) => {
  const { valores, efetivos } = entradas(textos);
  return conferirConsistencia(valores, efetivos);
};

describe('constantes e textos', () => {
  it('LIMIAR_RELEVANCIA é 2% (Ruling 9)', () => {
    expect(LIMIAR_RELEVANCIA).toBe(0.02);
  });
  it('FORMULAS em português, com o sinal U+2212 só no texto', () => {
    expect(FORMULAS.R1).toBe('(peso de saída − peso de entrada) ÷ dias de cocho');
    expect(FORMULAS.R5).toBe('consumo de matéria seca ÷ ganho médio diário');
    expect(FORMULAS.R8).toBe('consumo de matéria seca × 15 ÷ ganho de carcaça (arroba = 15 kg de carcaça)');
  });
});

describe('GMD = (PS − PE) / D', () => {
  const base = { 'machos.peso_entrada': '380', 'machos.peso_saida': '540', 'machos.dias_cocho': '108' };
  const calculado = (540 - 380) / 108;

  it('exemplo do cliente: informado 1,60 contra 1,4815 é relevante, +8,0%', () => {
    const r = conferir({ ...base, 'machos.gmd': '1,60' });
    expect(r).toHaveLength(1);
    const d = r[0];
    expect(d.chave).toBe('machos.gmd');
    expect(d.regra).toBe('R1');
    expect(d.sexo).toBe('machos');
    expect(d.nome).toBe('Ganho médio diário (GMD)');
    expect(d.unidade).toBe('kg/cab./dia');
    expect(d.informado).toBe(1.6);
    expect(d.calculado).toBeCloseTo(calculado, 10);
    // a incerteza (±0,016) só sustenta 2 casas: 1,4815 aparece como 1,48
    expect(d.calculadoExibicao).toBe(1.48);
    expect(d.casasExibicao).toBe(2);
    expect(d.diferenca).toBeCloseTo(1.6 / calculado - 1, 10);
    expect(d.diferenca * 100).toBeCloseTo(8.0, 1);
    // incerteza propagada: diferença de pesos ±1 sobre 160, mais dias ±0,5 sobre 108 (relativas somadas)
    expect(d.incerteza).toBeCloseTo(calculado * (1 / 160 + 0.5 / 108), 10);
    expect(d.aproximado).toBe(false); // ±0,016 cabe na meia unidade da casa do relatório (0,05)
    expect(d.gravidade).toBe('relevante');
    expect(d.formula).toBe(FORMULAS.R1);
    expect(d.entradas).toEqual([
      { chave: 'machos.peso_entrada', nome: 'Peso de entrada', valor: 380, unidade: 'kg' },
      { chave: 'machos.peso_saida', nome: 'Peso de saída', valor: 540, unidade: 'kg' },
      { chave: 'machos.dias_cocho', nome: 'Dias de cocho', valor: 108, unidade: 'dias' },
    ]);
  });

  it('informado 1,5 contra 1,4815 cai dentro da tolerância: silêncio (calculado no teste)', () => {
    const d = conferir({ ...base, 'machos.gmd': '1,5' })[0];
    const tol = d.incerteza + 0.5 * 10 ** -1;
    expect(Math.abs(1.5 - calculado)).toBeLessThanOrEqual(tol);
    expect(d.gravidade).toBe('silencio');
  });

  it('arredondamento puro: informado 1,6 contra 1,5866 é silêncio', () => {
    const d = conferir({
      'machos.peso_entrada': '380',
      'machos.peso_saida': '551,2',
      'machos.dias_cocho': '107,9',
      'machos.gmd': '1,6',
    })[0];
    expect(d.calculado).toBeCloseTo(1.5866, 3);
    expect(d.gravidade).toBe('silencio');
  });

  it('entradas precisas e informado fora da tolerância, mas até 2%: discreta', () => {
    const d = conferir({
      'machos.peso_entrada': '380,0',
      'machos.peso_saida': '540,0',
      'machos.dias_cocho': '108,0',
      'machos.gmd': '1,50',
    })[0];
    const tol = d.incerteza + 0.005;
    expect(Math.abs(1.5 - d.calculado)).toBeGreaterThan(tol);
    expect(Math.abs(d.diferenca)).toBeLessThanOrEqual(LIMIAR_RELEVANCIA);
    expect(d.gravidade).toBe('discreta');
  });

  it('diferença abaixo do calculado tem sinal negativo (diferenca = informado/calculado − 1)', () => {
    const d = conferir({ ...base, 'machos.gmd': '1,30' })[0];
    expect(d.diferenca).toBeLessThan(0);
    expect(d.gravidade).toBe('relevante');
  });
});

describe('CA = CMS / GMD', () => {
  it('CA 6,8 com CMS 10,4 e GMD 1,6 (6,5): classificada pela regra e pela incerteza', () => {
    const d = conferir({ 'machos.cms': '10,4', 'machos.gmd': '1,6', 'machos.ca': '6,8' }).find((x) => x.chave === 'machos.ca')!;
    expect(d.regra).toBe('R5');
    expect(d.calculado).toBeCloseTo(6.5, 10);
    expect(d.incerteza).toBeCloseTo(6.5 * (0.05 / 10.4 + 0.05 / 1.6), 10);
    const tol = d.incerteza + 0.05;
    expect(Math.abs(6.8 - 6.5)).toBeGreaterThan(tol);
    expect(d.diferenca).toBeCloseTo(6.8 / 6.5 - 1, 10);
    expect(d.gravidade).toBe('relevante');
    expect(d.formula).toBe(FORMULAS.R5);
    expect(d.entradas.map((e) => e.chave)).toEqual(['machos.cms', 'machos.gmd']);
  });

  it('CA igual ao calculado: silêncio', () => {
    const d = conferir({ 'machos.cms': '10,4', 'machos.gmd': '1,6', 'machos.ca': '6,5' })[0];
    expect(d.gravidade).toBe('silencio');
  });
});

describe('EB = CMS × 15 / GMC', () => {
  it('EB 145 com CMS 10,4 e GMC 1,1 (141,8; incerteza grande): silêncio', () => {
    const d = conferir({ 'machos.cms': '10,4', 'machos.gmc': '1,1', 'machos.eb': '145' })[0];
    expect(d.chave).toBe('machos.eb');
    expect(d.regra).toBe('R8');
    expect(d.calculado).toBeCloseTo((10.4 * 15) / 1.1, 10);
    expect(d.incerteza).toBeCloseTo(d.calculado * (0.05 / 10.4 + 0.05 / 1.1), 10);
    expect(d.gravidade).toBe('silencio');
    expect(d.formula).toBe(FORMULAS.R8);
  });

  it('EB muito diferente do calculado é relevante', () => {
    const d = conferir({ 'machos.cms': '10,4', 'machos.gmc': '1,1', 'machos.eb': '200' })[0];
    expect(d.gravidade).toBe('relevante');
  });
});

describe('só confere com tudo presente e válido', () => {
  const completo = {
    'machos.peso_entrada': '380',
    'machos.peso_saida': '540',
    'machos.dias_cocho': '108',
    'machos.gmd': '1,6',
  };
  it.each(Object.keys(completo).filter((k) => k !== 'machos.gmd'))('sem %s não há divergência', (faltando) => {
    const t: Record<string, string> = { ...completo };
    delete t[faltando];
    expect(conferir(t)).toEqual([]);
  });
  it('sem o alvo não há divergência', () => {
    const { 'machos.gmd': _gmd, ...t } = completo;
    void _gmd;
    expect(conferir(t)).toEqual([]);
  });
  it('entrada vazia, ilegível ou ≤ 0 conta como ausente', () => {
    for (const ruim of ['', '  ', 'abc', '0', '-5']) {
      expect(conferir({ ...completo, 'machos.dias_cocho': ruim })).toEqual([]);
    }
  });
  it('PS ≤ PE não gera divergência (calculado inválido)', () => {
    expect(conferir({ ...completo, 'machos.peso_saida': '370' })).toEqual([]);
  });
  it('efetivo nulo (inválido) tira a entrada da conferência', () => {
    const r = conferirConsistencia(completo, { ...entradas(completo).efetivos, 'machos.dias_cocho': null });
    expect(r).toEqual([]);
  });
  it('entrada sem texto digitado (só efetivo) fica fora da conferência', () => {
    const { 'machos.dias_cocho': _d, ...t } = completo;
    void _d;
    const r = conferirConsistencia(t, { ...entradas(t).efetivos, 'machos.dias_cocho': 108 });
    expect(r).toEqual([]);
  });
  it('usa o efetivo como valor numérico e o texto só para as casas', () => {
    const ef = { ...entradas(completo).efetivos, 'machos.gmd': 1.48 };
    const r = conferirConsistencia(completo, ef);
    expect(r[0].informado).toBe(1.48);
    expect(r[0].gravidade).toBe('silencio');
  });
});

describe('sexos e grupos', () => {
  const m = { 'machos.peso_entrada': '380', 'machos.peso_saida': '540', 'machos.dias_cocho': '108', 'machos.gmd': '1,6' };
  const f = { 'femeas.peso_entrada': '300', 'femeas.peso_saida': '420', 'femeas.dias_cocho': '100', 'femeas.gmd': '1,2' };

  it('machos e fêmeas são conferidos cada um com os seus dados, machos antes', () => {
    const r = conferir({ ...f, ...m });
    expect(r.map((d) => d.chave)).toEqual(['machos.gmd', 'femeas.gmd']);
    expect(r.map((d) => d.sexo)).toEqual(['machos', 'femeas']);
  });
  it('entrada de um sexo nunca completa a conta do outro', () => {
    const misto = { ...m, 'femeas.peso_entrada': '300' };
    const { 'machos.dias_cocho': _d, ...semDias } = misto;
    void _d;
    expect(conferir({ ...semDias, 'femeas.dias_cocho': '108' })).toEqual([]);
  });
  it('ordem GMD, CA, EB dentro do sexo', () => {
    const r = conferir({
      ...m,
      'machos.cms': '10,4',
      'machos.ca': '9,9',
      'machos.gmc': '1,1',
      'machos.eb': '300',
    });
    expect(r.map((d) => d.chave)).toEqual(['machos.gmd', 'machos.ca', 'machos.eb']);
  });
  it('nunca confere custos, rendimento de carcaça ou GMC', () => {
    const r = conferir({
      ...m,
      ...f,
      'machos.cms': '10,4',
      'machos.gmc': '1,1',
      'machos.rc': '55',
      'custos.cpa': '300',
      'custos.cpa2': '200',
    });
    expect(r.every((d) => ['gmd', 'ca', 'eb'].includes(d.chave.split('.')[1]))).toBe(true);
    expect(r.some((d) => d.chave.endsWith('.gmc') || d.chave.endsWith('.rc') || d.chave.startsWith('custos'))).toBe(false);
  });
});

describe('ausência de ciclos (tabela de regras)', () => {
  it('três alvos fixos: GMD (R1), CA (R5), EB (R8)', () => {
    expect(ALVOS_CONFERIDOS.map((a) => [a.regra, a.alvo])).toEqual([
      ['R1', 'gmd'],
      ['R5', 'ca'],
      ['R8', 'eb'],
    ]);
  });
  it('nenhum alvo é entrada de si mesmo', () => {
    for (const a of ALVOS_CONFERIDOS) expect(a.entradas).not.toContain(a.alvo);
  });
  it('o grafo alvo → entradas que também são alvos não tem ciclo', () => {
    const alvos = new Map(ALVOS_CONFERIDOS.map((a) => [a.alvo as string, a.entradas as readonly string[]]));
    const estado = new Map<string, 'visitando' | 'ok'>();
    const visitar = (v: string): boolean => {
      if (estado.get(v) === 'ok') return true;
      if (estado.get(v) === 'visitando') return false; // ciclo
      estado.set(v, 'visitando');
      for (const e of alvos.get(v) ?? []) if (alvos.has(e) && !visitar(e)) return false;
      estado.set(v, 'ok');
      return true;
    };
    for (const v of alvos.keys()) expect(visitar(v)).toBe(true);
  });
  it('as entradas e a fórmula de cada alvo vêm da tabela de regras de derivados', () => {
    expect(ALVOS_CONFERIDOS[0].entradas).toEqual(['pe', 'ps', 'd']);
    expect(ALVOS_CONFERIDOS[1].entradas).toEqual(['cms', 'gmd']);
    expect(ALVOS_CONFERIDOS[2].entradas).toEqual(['cms', 'gmc']);
  });
});

describe('assinatura', () => {
  const t = { 'machos.peso_entrada': '380', 'machos.peso_saida': '540', 'machos.dias_cocho': '108', 'machos.gmd': '1,6' };
  it('assinaturaDe é estável e depende do texto exato de cada chave', () => {
    const chaves = ['machos.gmd', 'machos.peso_entrada'];
    expect(assinaturaDe(t, chaves)).toBe(assinaturaDe({ ...t }, chaves));
    expect(assinaturaDe(t, chaves)).not.toBe(assinaturaDe({ ...t, 'machos.gmd': '1,60' }, chaves));
    expect(assinaturaDe(t, chaves)).not.toBe(assinaturaDe({ ...t, 'machos.peso_entrada': '381' }, chaves));
  });
  it('chave ausente é diferente de chave com "0" e não mistura chaves vizinhas', () => {
    expect(assinaturaDe({}, ['a'])).not.toBe(assinaturaDe({ a: '0' }, ['a']));
    expect(assinaturaDe({ a: 'b', c: '' }, ['a', 'c'])).not.toBe(assinaturaDe({ a: '', c: 'b' }, ['a', 'c']));
  });
  it('alterar qualquer entrada ou o alvo muda a assinatura da divergência', () => {
    const base = conferir(t)[0].assinatura;
    const trocas: Record<string, string> = {
      'machos.peso_entrada': '381',
      'machos.peso_saida': '541',
      'machos.dias_cocho': '109',
      'machos.gmd': '1,61',
    };
    expect(Object.keys(trocas).sort()).toEqual(Object.keys(t).sort());
    for (const [k, novo] of Object.entries(trocas)) {
      const outra = conferir({ ...t, [k]: novo })[0].assinatura;
      expect(outra).not.toBe(base);
    }
  });
  it('a assinatura não muda com texto de campos que não participam', () => {
    const base = conferir(t)[0].assinatura;
    expect(conferir({ ...t, 'machos.cms': '10,4', 'femeas.gmd': '1' })[0].assinatura).toBe(base);
  });
});

describe('assinatura com o valor efetivo (Ruling 13)', () => {
  const valores = { 'machos.cms': '10,4', 'machos.gmd': '1,60', 'machos.ca': '7,2' };
  const ef = (gmd: number) => ({ 'machos.cms': 10.4, 'machos.gmd': gmd, 'machos.ca': 7.2 });
  it('mesmo texto, outro valor efetivo de uma entrada: outra assinatura', () => {
    const a = conferirConsistencia(valores, ef(1.6)).find((d) => d.chave === 'machos.ca')!;
    const b = conferirConsistencia(valores, ef(1.48)).find((d) => d.chave === 'machos.ca')!;
    expect(a.assinatura).not.toBe(b.assinatura);
  });
  it('assinaturaDe sem efetivos continua igual (compatível)', () => {
    expect(assinaturaDe(valores, ['machos.gmd'])).toBe('machos.gmd=1,60');
    expect(assinaturaDe(valores, ['machos.gmd'], { 'machos.gmd': 1.6 })).not.toBe('machos.gmd=1,60');
  });
});

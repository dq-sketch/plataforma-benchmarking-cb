import { describe, expect, it } from 'vitest';
import { ARROBA_KG, DESCRICAO_REGRA, arredondarCalculado, calcularDerivados } from '../src/lib/derivados';

// Casos de UM único lote, com números redondos. As médias da amostra NÃO obedecem exatamente às identidades
// (média de razões ≠ razão de médias), por isso nenhum teste aqui usa médias do relatório.

type Entrada = Record<string, number | null>;
const M = (c: Record<string, number | null>): Entrada =>
  Object.fromEntries(Object.entries(c).map(([k, v]) => [`machos.${k}`, v]));

const PE = 380;
const PS = 551.2;
const D = 107.9;
const GMD = (PS - PE) / D; // ≈ 1,5866

describe('ARROBA_KG', () => {
  it('a arroba de carcaça tem 15 kg', () => {
    expect(ARROBA_KG).toBe(15);
  });
});

describe('R1: GMD = (PS − PE) / D', () => {
  it('PE 380, PS 551,2 e 107,9 dias dão GMD ≈ 1,5866', () => {
    const r = calcularDerivados(M({ peso_entrada: PE, peso_saida: PS, dias_cocho: D }));
    expect(r['machos.gmd'].valor).toBeCloseTo(1.5866, 3);
    expect(r['machos.gmd'].regra).toBe('R1');
    expect(r['machos.gmd'].usou).toEqual(['machos.peso_entrada', 'machos.peso_saida', 'machos.dias_cocho']);
  });

  it('PS ≤ PE não calcula R1 (nem R2)', () => {
    expect(calcularDerivados(M({ peso_entrada: 500, peso_saida: 500, dias_cocho: 100 }))).toEqual({});
    expect(calcularDerivados(M({ peso_entrada: 500, peso_saida: 450, dias_cocho: 100 }))).toEqual({});
    expect(calcularDerivados(M({ peso_entrada: 500, peso_saida: 450, gmd: 1.5 }))).toEqual({});
  });

  it('dias ausentes, nulos ou ≤ 0 não calculam nada', () => {
    expect(calcularDerivados(M({ peso_entrada: PE, peso_saida: PS }))).toEqual({});
    expect(calcularDerivados(M({ peso_entrada: PE, peso_saida: PS, dias_cocho: null }))).toEqual({});
    expect(calcularDerivados(M({ peso_entrada: PE, peso_saida: PS, dias_cocho: 0 }))).toEqual({});
    expect(calcularDerivados(M({ peso_entrada: PE, peso_saida: PS, dias_cocho: -5 }))).toEqual({});
  });
});

describe('R2, R3 e R4: a mesma identidade, isolando cada variável', () => {
  it('R2: dias de cocho = (PS − PE) / GMD', () => {
    const r = calcularDerivados(M({ peso_entrada: PE, peso_saida: PS, gmd: GMD }));
    expect(r['machos.dias_cocho'].valor).toBeCloseTo(D, 6);
    expect(r['machos.dias_cocho'].regra).toBe('R2');
    expect(Object.keys(r)).toEqual(['machos.dias_cocho']);
  });

  it('R3: peso de saída = PE + GMD × D', () => {
    const r = calcularDerivados(M({ peso_entrada: PE, gmd: GMD, dias_cocho: D }));
    expect(r['machos.peso_saida'].valor).toBeCloseTo(PS, 6);
    expect(r['machos.peso_saida'].regra).toBe('R3');
    expect(Object.keys(r)).toEqual(['machos.peso_saida']);
  });

  it('R4: peso de entrada = PS − GMD × D', () => {
    const r = calcularDerivados(M({ peso_saida: PS, gmd: GMD, dias_cocho: D }));
    expect(r['machos.peso_entrada'].valor).toBeCloseTo(PE, 6);
    expect(r['machos.peso_entrada'].regra).toBe('R4');
    expect(Object.keys(r)).toEqual(['machos.peso_entrada']);
  });

  it('R4: resultado ≤ 0 não aparece', () => {
    expect(calcularDerivados(M({ peso_saida: 100, gmd: 2, dias_cocho: 100 }))).toEqual({});
  });
});

describe('R5, R6 e R7: conversão alimentar', () => {
  it('R5: CA = CMS / GMD (10,4 / 1,6 = 6,5)', () => {
    const r = calcularDerivados(M({ cms: 10.4, gmd: 1.6 }));
    expect(r['machos.ca'].valor).toBeCloseTo(6.5, 10);
    expect(r['machos.ca'].regra).toBe('R5');
    expect(Object.keys(r)).toEqual(['machos.ca']);
  });

  it('R6: CMS = CA × GMD', () => {
    const r = calcularDerivados(M({ ca: 6.5, gmd: 1.6 }));
    expect(r['machos.cms'].valor).toBeCloseTo(10.4, 10);
    expect(r['machos.cms'].regra).toBe('R6');
    expect(Object.keys(r)).toEqual(['machos.cms']);
  });

  it('R7: GMD = CMS / CA, só quando R1 não pôde calcular', () => {
    const r = calcularDerivados(M({ cms: 10.4, ca: 6.5 }));
    expect(r['machos.gmd'].valor).toBeCloseTo(1.6, 10);
    expect(r['machos.gmd'].regra).toBe('R7');
    expect(Object.keys(r)).toEqual(['machos.gmd']);
  });

  it('R7 não vale quando R1 já calculou o GMD (pesos e dias têm precedência)', () => {
    const r = calcularDerivados(M({ peso_entrada: PE, peso_saida: PS, dias_cocho: D, cms: 10.4, ca: 6.5 }));
    expect(r['machos.gmd'].regra).toBe('R1');
  });
});

describe('R8, R9 e R10: eficiência biológica (arroba de carcaça = 15 kg)', () => {
  it('R8: EB = CMS × 15 / GMC (CMS 10,4 e GMC 1,06 → 147,17)', () => {
    const r = calcularDerivados(M({ cms: 10.4, gmc: 1.06 }));
    expect(r['machos.eb'].valor).toBeCloseTo(147.17, 2);
    expect(r['machos.eb'].regra).toBe('R8');
    expect(Object.keys(r)).toEqual(['machos.eb']);
  });

  it('R9: GMC = CMS × 15 / EB', () => {
    const r = calcularDerivados(M({ cms: 10.4, eb: 147.17 }));
    expect(r['machos.gmc'].valor).toBeCloseTo(1.06, 3);
    expect(r['machos.gmc'].regra).toBe('R9');
    expect(Object.keys(r)).toEqual(['machos.gmc']);
  });

  it('R10: CMS = EB × GMC / 15, só quando R6 não pôde calcular', () => {
    const r = calcularDerivados(M({ eb: 147.17, gmc: 1.06 }));
    expect(r['machos.cms'].valor).toBeCloseTo(10.4, 3);
    expect(r['machos.cms'].regra).toBe('R10');
    expect(Object.keys(r)).toEqual(['machos.cms']);
  });

  it('R6 tem precedência sobre R10 quando os dois poderiam calcular o CMS', () => {
    const r = calcularDerivados(M({ ca: 6.5, gmd: 1.6, eb: 147.17, gmc: 1.06 }));
    expect(r['machos.cms'].regra).toBe('R6');
  });

  it('evidência da Tabela 24: CMS 10,4 e GMC 1,0 → EB 156,0; EB 156,5 e GMC 1,0 → CMS ≈ 10,43', () => {
    expect(calcularDerivados(M({ cms: 10.4, gmc: 1.0 }))['machos.eb'].valor).toBeCloseTo(156.0, 6);
    expect(calcularDerivados(M({ eb: 156.5, gmc: 1.0 }))['machos.cms'].valor).toBeCloseTo(10.43, 2);
  });
});

describe('o que é digitado nunca é sobrescrito', () => {
  it('GMD digitado 1,7 com PE, PS e D que dariam 1,6: continua 1,7 e não há chave calculada para gmd', () => {
    const entrada = M({ peso_entrada: 380, peso_saida: 548, dias_cocho: 105, gmd: 1.7 }); // (548−380)/105 = 1,6
    const r = calcularDerivados(entrada);
    expect(Object.hasOwn(r, 'machos.gmd')).toBe(false);
    expect(entrada['machos.gmd']).toBe(1.7);
  });

  it('com tudo digitado e coerente ou não, nada é calculado', () => {
    const r = calcularDerivados(
      M({ peso_entrada: 380, peso_saida: 551.2, dias_cocho: 107.9, gmd: 1.2, cms: 10, ca: 9, gmc: 1, eb: 150 }),
    );
    expect(r).toEqual({});
  });

  it('o campo que tem texto digitado (mesmo inválido) fica reservado e não alimenta cadeias', () => {
    const ocupadas = new Set(['machos.gmd']);
    const r = calcularDerivados(M({ peso_entrada: PE, peso_saida: PS, dias_cocho: D, cms: 10.4 }), ocupadas);
    expect(Object.hasOwn(r, 'machos.gmd')).toBe(false);
    expect(Object.hasOwn(r, 'machos.ca')).toBe(false); // sem GMD válido, a CA não tem de onde sair
  });
});

describe('encadeamento e estabilidade', () => {
  it('o GMD calculado alimenta a CA (R1 e depois R5)', () => {
    const r = calcularDerivados(M({ peso_entrada: PE, peso_saida: PS, dias_cocho: D, cms: 10.4 }));
    expect(r['machos.gmd'].regra).toBe('R1');
    expect(r['machos.ca'].regra).toBe('R5');
    expect(r['machos.ca'].valor).toBeCloseTo(10.4 / GMD, 6);
    expect(r['machos.ca'].usou).toEqual(['machos.cms', 'machos.gmd']);
  });

  it('o CMS calculado alimenta a EB (R6 e depois R8)', () => {
    const r = calcularDerivados(M({ ca: 6.5, gmd: 1.6, gmc: 1.06 }));
    expect(r['machos.cms'].regra).toBe('R6');
    expect(r['machos.eb'].regra).toBe('R8');
    expect(r['machos.eb'].valor).toBeCloseTo((6.5 * 1.6 * 15) / 1.06, 6);
  });

  it('chamar de novo com o resultado incluído como entrada não muda nada', () => {
    const entrada = M({ peso_entrada: PE, peso_saida: PS, dias_cocho: D, cms: 10.4, gmc: 1.06 });
    const primeira = calcularDerivados(entrada);
    const completa: Entrada = { ...entrada };
    for (const [k, c] of Object.entries(primeira)) completa[k] = c.valor;
    expect(calcularDerivados(completa)).toEqual({});
    expect(calcularDerivados(entrada)).toEqual(primeira);
  });
});

describe('machos e fêmeas nunca se misturam', () => {
  it('o CMS dos machos não alimenta a EB das fêmeas', () => {
    const r = calcularDerivados({ 'machos.cms': 10.4, 'femeas.gmc': 1.0 });
    expect(r).toEqual({});
  });

  it('cada sexo calcula só com os seus campos', () => {
    const r = calcularDerivados({
      'machos.cms': 10.4,
      'machos.gmc': 1.0,
      'femeas.cms': 9,
      'femeas.gmc': 0.9,
    });
    expect(r['machos.eb'].valor).toBeCloseTo(156, 6);
    expect(r['femeas.eb'].valor).toBeCloseTo(150, 6);
    expect(r['femeas.eb'].usou).toEqual(['femeas.cms', 'femeas.gmc']);
  });

  it('as fêmeas calculam sozinhas, sem nada dos machos', () => {
    const r = calcularDerivados({ 'femeas.peso_entrada': 300, 'femeas.peso_saida': 420, 'femeas.dias_cocho': 100 });
    expect(r['femeas.gmd'].valor).toBeCloseTo(1.2, 10);
    expect(Object.keys(r).every((k) => k.startsWith('femeas.'))).toBe(true);
  });
});

describe('o que nunca é calculado', () => {
  it('rendimento de carcaça e custos nunca aparecem, mesmo com tudo informado', () => {
    const r = calcularDerivados({
      ...M({ peso_entrada: PE, peso_saida: PS, dias_cocho: D, cms: 10.4, gmc: 1.06, rc: 55.8 }),
      'custos.custo_nutricional': 1500,
      'custos.custo_operacional': 300,
      'custos.diaria': 12,
      'extras.capacidade': 5000,
    });
    for (const chave of Object.keys(r)) {
      expect(chave).toMatch(/^(machos|femeas)\./);
      expect(chave).not.toMatch(/\.rc$/);
    }
    expect(Object.keys(r).sort()).toEqual(['machos.ca', 'machos.eb', 'machos.gmd']);
  });

  it('o GMC não sai de pesos e dias', () => {
    const r = calcularDerivados(M({ peso_entrada: PE, peso_saida: PS, dias_cocho: D }));
    expect(Object.hasOwn(r, 'machos.gmc')).toBe(false);
    expect(Object.hasOwn(r, 'machos.rc')).toBe(false);
  });

  it('resultado ≤ 0 ou não finito é descartado; entradas inválidas não entram', () => {
    expect(calcularDerivados(M({ cms: 10, gmd: 0 }))).toEqual({});
    expect(calcularDerivados(M({ cms: 10, gmd: Number.NaN }))).toEqual({});
    expect(calcularDerivados(M({ cms: Number.POSITIVE_INFINITY, gmd: 1.6 }))).toEqual({});
    expect(calcularDerivados(M({ cms: -10, gmd: 1.6 }))).toEqual({});
  });

  it('sem dados, nada', () => {
    expect(calcularDerivados({})).toEqual({});
    expect(calcularDerivados(M({ cms: null, gmd: null }))).toEqual({});
  });
});

describe('DESCRICAO_REGRA', () => {
  it('tem as 10 regras, cada uma com um texto em português', () => {
    expect(Object.keys(DESCRICAO_REGRA).sort()).toEqual(
      ['R1', 'R10', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9'].sort(),
    );
    for (const texto of Object.values(DESCRICAO_REGRA)) expect(texto.length).toBeGreaterThan(10);
  });

  it('a descrição da R1 é a do exemplo da tela', () => {
    expect(DESCRICAO_REGRA.R1).toBe('peso de saída − peso de entrada, dividido pelos dias de cocho');
  });

  it('usa GMC (nunca "GCM")', () => {
    for (const texto of Object.values(DESCRICAO_REGRA)) expect(texto).not.toMatch(/GCM/);
  });
});

describe('arredondarCalculado: uma casa a mais que a do indicador (Ruling 6)', () => {
  it('1 casa no indicador → 2 casas no calculado; 0 casas → 1', () => {
    expect(arredondarCalculado(1.586654, 1)).toBe(1.59);
    expect(arredondarCalculado(147.1698, 1)).toBe(147.17);
    expect(arredondarCalculado(107.93, 0)).toBe(107.9);
  });

  it('meio exato arredonda para longe do zero, sem erro de ponto flutuante', () => {
    // 0,145 × 100 = 14,499999999999998 em ponto flutuante: com 1 casa no indicador (2 no calculado) tem de dar 0,15
    expect(0.145 * 100).toBeLessThan(14.5);
    expect(arredondarCalculado(0.145, 1)).toBe(0.15);
    expect(arredondarCalculado(1.45, 0)).toBe(1.5);
    // 1,005 × 100 = 100,49999999999999
    expect(1.005 * 100).toBeLessThan(100.5);
    expect(arredondarCalculado(1.005, 1)).toBe(1.01);
    expect(arredondarCalculado(2.675, 1)).toBe(2.68);
    expect(arredondarCalculado(2.675, 0)).toBe(2.7);
  });

  it('descarta o que arredonda para zero ou não é finito', () => {
    expect(arredondarCalculado(0.004, 1)).toBeNull();
    expect(arredondarCalculado(0, 1)).toBeNull();
    expect(arredondarCalculado(-1, 1)).toBeNull();
    expect(arredondarCalculado(Number.NaN, 1)).toBeNull();
    expect(arredondarCalculado(Number.POSITIVE_INFINITY, 1)).toBeNull();
  });
});

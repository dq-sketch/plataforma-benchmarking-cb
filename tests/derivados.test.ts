import { describe, expect, it } from 'vitest';
import {
  ARROBA_KG,
  DESCRICAO_REGRA,
  arredondarCalculado,
  calcularDerivados,
  casasDeExibicao,
  casasDigitadas,
} from '../src/lib/derivados';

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

describe('arredondarCalculado: arredonda às casas de exibição (Ruling 6 revisto na Tarefa 5)', () => {
  it('arredonda às casas pedidas (a função não decide quantas)', () => {
    expect(arredondarCalculado(1.586654, 2)).toBe(1.59);
    expect(arredondarCalculado(147.1698, 2)).toBe(147.17);
    expect(arredondarCalculado(147.1698, 0)).toBe(147);
    expect(arredondarCalculado(107.93, 1)).toBe(107.9);
  });

  it('meio exato arredonda para longe do zero, sem erro de ponto flutuante', () => {
    // 0,145 × 100 = 14,499999999999998 em ponto flutuante: com 2 casas tem de dar 0,15
    expect(0.145 * 100).toBeLessThan(14.5);
    expect(arredondarCalculado(0.145, 2)).toBe(0.15);
    expect(arredondarCalculado(1.45, 1)).toBe(1.5);
    // 1,005 × 100 = 100,49999999999999
    expect(1.005 * 100).toBeLessThan(100.5);
    expect(arredondarCalculado(1.005, 2)).toBe(1.01);
    expect(arredondarCalculado(2.675, 2)).toBe(2.68);
    expect(arredondarCalculado(2.675, 1)).toBe(2.7);
  });

  it('descarta o que arredonda para zero ou não é finito', () => {
    expect(arredondarCalculado(0.004, 2)).toBeNull();
    expect(arredondarCalculado(0.4, 0)).toBeNull();
    expect(arredondarCalculado(0, 2)).toBeNull();
    expect(arredondarCalculado(-1, 2)).toBeNull();
    expect(arredondarCalculado(Number.NaN, 2)).toBeNull();
    expect(arredondarCalculado(Number.POSITIVE_INFINITY, 2)).toBeNull();
  });
});

describe('casasDigitadas: casas decimais do texto digitado', () => {
  it('inteiro = 0; vírgula ou ponto decimal contam as casas escritas (zero final conta)', () => {
    expect(casasDigitadas('380')).toBe(0);
    expect(casasDigitadas('1,6')).toBe(1);
    expect(casasDigitadas('1.6')).toBe(1);
    expect(casasDigitadas('1,16')).toBe(2);
    expect(casasDigitadas('1,50')).toBe(2);
    expect(casasDigitadas('551,2')).toBe(1);
    expect(casasDigitadas('  10,43 ')).toBe(2);
  });

  it('milhar e decimal juntos, como o resto do projeto lê (lerNumero)', () => {
    expect(casasDigitadas('1.234,5')).toBe(1);
    expect(casasDigitadas('1,234.5')).toBe(1);
    expect(casasDigitadas('1.250')).toBe(3); // um só separador = decimal (1,25), como `lerNumero`
  });

  it('texto ilegível não tem casas (0)', () => {
    expect(casasDigitadas('abc')).toBe(0);
    expect(casasDigitadas('')).toBe(0);
  });
});

describe('casasDeExibicao: min(casas do indicador + 1, max(0, ceil(−log10(2 × incerteza))))', () => {
  it('incerteza pequena: no máximo uma casa a mais que a do indicador', () => {
    expect(casasDeExibicao(1.5866, 0.0058, 1)).toBe(2);
    expect(casasDeExibicao(1.5866, 0.000001, 1)).toBe(2);
  });

  it('incerteza grande: menos casas, nunca negativas', () => {
    expect(casasDeExibicao(6.5, 0.2344, 1)).toBe(1);
    expect(casasDeExibicao(141.8, 7.13, 1)).toBe(0);
    expect(casasDeExibicao(1000, 400, 1)).toBe(0);
  });

  it('incerteza zero (ou não finita) não passa do teto de casas+1', () => {
    expect(casasDeExibicao(10, 0, 2)).toBe(3);
    expect(casasDeExibicao(10, Number.NaN, 2)).toBe(0);
  });
});

describe('incerteza propagada e "aproximado" (Tarefa 5)', () => {
  const gmd = (pe: string, ps: string, d: string) =>
    calcularDerivados({ 'machos.peso_entrada': pe, 'machos.peso_saida': ps, 'machos.dias_cocho': d })['machos.gmd'];

  it('GMD de PE 380, PS 551,2 e 108 dias: incerteza pequena, 2 casas, não aproximado', () => {
    const c = gmd('380', '551,2', '108');
    // soma/diferença somam incertezas absolutas (0,5 + 0,05); produto/quociente somam relativas (0,55/171,2 + 0,5/108)
    const esperado = ((0.55 / 171.2 + 0.5 / 108) * 171.2) / 108;
    expect(c.valor).toBeCloseTo(171.2 / 108, 10);
    expect(c.incerteza).toBeCloseTo(esperado, 10);
    expect(c.aproximado).toBe(false); // 0,0124 ≤ 0,05 (meia unidade da casa do relatório)
    expect(c.casasExibicao).toBe(2);
    expect(arredondarCalculado(c.valor, c.casasExibicao)).toBe(1.59);
  });

  it('EB de CMS 10,4 e GMC 1,1: incerteza relativa 0,48% + 4,5%, mostra 0 casas e é aproximado', () => {
    const c = calcularDerivados({ 'machos.cms': '10,4', 'machos.gmc': '1,1' })['machos.eb'];
    const relativa = 0.05 / 10.4 + 0.05 / 1.1;
    expect(c.valor).toBeCloseTo((10.4 * 15) / 1.1, 8);
    expect(c.incerteza).toBeCloseTo(((10.4 * 15) / 1.1) * relativa, 8); // ≈ 7,13 (a arroba de 15 kg é exata)
    expect(c.aproximado).toBe(true);
    expect(c.casasExibicao).toBe(0);
    expect(arredondarCalculado(c.valor, c.casasExibicao)).toBe(142);
  });

  it('EB de CMS 10,4 e GMC 1,06: a mesma regra, 0 casas, 147', () => {
    const c = calcularDerivados({ 'machos.cms': '10,4', 'machos.gmc': '1,06' })['machos.eb'];
    expect(c.incerteza).toBeCloseTo(((10.4 * 15) / 1.06) * (0.05 / 10.4 + 0.005 / 1.06), 8); // CMS 1 casa, GMC 2 casas
    expect(c.aproximado).toBe(true);
    expect(c.casasExibicao).toBe(0);
    expect(arredondarCalculado(c.valor, c.casasExibicao)).toBe(147);
  });

  it('EB de CMS 10,43 e GMC 1,06 (duas casas): incerteza menor, mas ainda aproximado', () => {
    const c = calcularDerivados({ 'machos.cms': '10,43', 'machos.gmc': '1,06' })['machos.eb'];
    const relativa = 0.005 / 10.43 + 0.005 / 1.06;
    expect(c.incerteza).toBeCloseTo(((10.43 * 15) / 1.06) * relativa, 8);
    expect(c.incerteza).toBeLessThan(1);
    expect(c.aproximado).toBe(true);
    expect(c.casasExibicao).toBe(0); // ceil(−log10(2 × 0,77)) = 0: a regra não dá casa decimal a este valor
  });

  it('CA de CMS 10,4 e GMD 1,6: 6,5 com uma casa, aproximado', () => {
    const c = calcularDerivados({ 'machos.cms': '10,4', 'machos.gmd': '1,6' })['machos.ca'];
    expect(c.incerteza).toBeCloseTo(6.5 * (0.05 / 10.4 + 0.05 / 1.6), 8);
    expect(c.aproximado).toBe(true);
    expect(c.casasExibicao).toBe(1);
    expect(arredondarCalculado(c.valor, c.casasExibicao)).toBe(6.5);
  });

  it('aproximado só quando a incerteza passa de meia unidade da casa do relatório', () => {
    // GMC calculado (R9) com CMS 10,4 e EB 134,48: incerteza ≈ 0,0056 ≤ 0,05 (1 casa no relatório)
    const c = calcularDerivados({ 'machos.cms': '10,4', 'machos.eb': '134,48' })['machos.gmc'];
    expect(c.incerteza).toBeCloseTo(((10.4 * 15) / 134.48) * (0.05 / 10.4 + 0.005 / 134.48), 8);
    expect(c.aproximado).toBe(false);
    expect(c.casasExibicao).toBe(2);
  });

  it('arroba de 15 kg é constante exata: não soma incerteza (R10: EB × GMC / 15)', () => {
    const c = calcularDerivados({ 'machos.eb': '150', 'machos.gmc': '1,0' })['machos.cms'];
    expect(c.valor).toBeCloseTo(10, 10);
    expect(c.incerteza).toBeCloseTo(10 * (0.5 / 150 + 0.05 / 1.0), 8);
  });

  it('o calculado que alimenta outro carrega a incerteza adiante (R1 e depois R5)', () => {
    const r = calcularDerivados({
      'machos.peso_entrada': '380',
      'machos.peso_saida': '551,2',
      'machos.dias_cocho': '108',
      'machos.cms': '10,4',
    });
    const g = r['machos.gmd'];
    const ca = r['machos.ca'];
    expect(ca.valor).toBeCloseTo(10.4 / g.valor, 10);
    expect(ca.incerteza).toBeCloseTo(ca.valor * (0.05 / 10.4 + g.incerteza / g.valor), 10);
  });

  it('entrada numérica (sem texto) usa as casas do próprio número', () => {
    const c = calcularDerivados({ 'machos.cms': 10.4, 'machos.gmd': 1.6 })['machos.ca'];
    expect(c.incerteza).toBeCloseTo(6.5 * (0.05 / 10.4 + 0.05 / 1.6), 8);
  });

  it('texto inválido ou ≤ 0 não alimenta a conta', () => {
    expect(calcularDerivados({ 'machos.cms': 'abc', 'machos.gmd': '1,6' })).toEqual({});
    expect(calcularDerivados({ 'machos.cms': '0', 'machos.gmd': '1,6' })).toEqual({});
  });
});

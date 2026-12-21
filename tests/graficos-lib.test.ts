import { describe, expect, it } from 'vitest';
import {
  absolutoValido,
  arcosRosca,
  caminhoSuave,
  comFolgaDoEixo,
  maximoDoEixo,
  descricaoDaLinha,
  ehDestaque,
  escalaLinha,
  formaDaSerie,
  pesoSegmento,
  posicaoRotuloPonto,
  rotuloAcessivel,
  rotuloCabe,
  textoDoRotulo,
  totalDaLinha,
  trechosLinha,
  ufDoRotulo,
  ufsSemDado,
  valorSegmentoValido,
} from '../src/lib/graficos';

describe('textoDoRotulo (rótulos do figuras.json trazem HTML)', () => {
  it('troca <br> por quebra de linha e tira as tags, como na figura do HTML do cliente', () => {
    expect(textoDoRotulo('EB melhor · 133,6<br><small style="color:var(--mut)">dieta R$ 12,80/dia</small>')).toBe(
      'EB melhor · 133,6\ndieta R$ 12,80/dia',
    );
    expect(textoDoRotulo('GMC alto · 1,2<br><small style="color:var(--mut)">dieta R$ 12,40/dia</small>', ' ')).toBe(
      'GMC alto · 1,2 dieta R$ 12,40/dia',
    );
  });

  it('aceita <br/>, <BR /> e várias tags, e não deixa sobrar espaços nas pontas das linhas', () => {
    expect(textoDoRotulo('A <br/> B<BR />C')).toBe('A\nB\nC');
    expect(textoDoRotulo('<b>Em</b> <i>negrito</i>')).toBe('Em negrito');
    expect(textoDoRotulo('  x  ')).toBe('x');
  });

  it('decodifica as entidades comuns, inclusive numéricas, e o resultado não é HTML', () => {
    expect(textoDoRotulo('Terra &amp; gado')).toBe('Terra & gado');
    expect(textoDoRotulo('1&nbsp;000 &lt; 2&#46;000 &gt; &quot;x&quot; &#x41; &#39;')).toBe('1 000 < 2.000 > "x" A \'');
    // entidade que parece tag depois de decodificada continua sendo texto (nunca vira marcação)
    expect(textoDoRotulo('&lt;b&gt;texto&lt;/b&gt;')).toBe('<b>texto</b>');
  });

  it('texto puro, vazio e sem tags volta igual (vazio vira vazio)', () => {
    expect(textoDoRotulo('RO*')).toBe('RO*');
    expect(textoDoRotulo('')).toBe('');
    expect(textoDoRotulo('<br>')).toBe('');
  });

  it('rotuloAcessivel junta as linhas num texto só para o aria-label', () => {
    expect(rotuloAcessivel('EB melhor · 133,6\ndieta R$ 12,80/dia')).toBe('EB melhor · 133,6 dieta R$ 12,80/dia');
    expect(rotuloAcessivel('  a   b ')).toBe('a b');
  });
});

describe('comparação de estados normalizada', () => {
  it('ehDestaque ignora maiúsculas/minúsculas, espaços e asterisco, dos dois lados', () => {
    expect(ehDestaque('go', ['GO'])).toBe(true);
    expect(ehDestaque('GO', ['go'])).toBe(true);
    expect(ehDestaque(' ro* ', ['RO'])).toBe(true);
    expect(ehDestaque('RO', ['ro*'])).toBe(true);
    expect(ehDestaque('SP', ['go'])).toBe(false);
    expect(ehDestaque('', ['GO'])).toBe(false);
  });

  it('ufDoRotulo e ufsSemDado seguem a mesma normalização', () => {
    expect(ufDoRotulo('ro*')).toBe('RO');
    expect(ufsSemDado([{ uf: 'go' }, { uf: 'RO*' }], ['GO', 'ro', 'AC'])).toEqual(['AC']);
  });
});

describe('empilhado: apoio', () => {
  it('só valor finito e maior que zero vira segmento', () => {
    expect(valorSegmentoValido(0.1)).toBe(true);
    for (const v of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, null, undefined]) expect(valorSegmentoValido(v)).toBe(false);
  });

  it('totalDaLinha soma só os valores válidos', () => {
    expect(totalDaLinha([40, 0, Number.NaN, -3, 10.5])).toBeCloseTo(50.5, 10);
    expect(totalDaLinha([])).toBe(0);
  });

  it('pesoSegmento é o próprio valor (flex: valor); total abaixo de 1 é reescalado para a barra continuar cheia', () => {
    expect(pesoSegmento(46.7, 100)).toBe(46.7);
    expect(pesoSegmento(0.25, 0.5)).toBe(0.5);
    expect(pesoSegmento(0.2, 0.2)).toBe(1);
  });

  it('absolutoValido: só número finito maior que zero', () => {
    expect(absolutoValido(16.2)).toBe(true);
    for (const a of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, undefined]) expect(absolutoValido(a)).toBe(false);
  });

  it('rotuloCabe compara com o mínimo em % da barra (ou do valor absoluto)', () => {
    expect(rotuloCabe(13, 13)).toBe(true);
    expect(rotuloCabe(12.9, 13)).toBe(false);
    expect(rotuloCabe(2.69, 15, 16.2)).toBe(true); // 16,6% do absoluto
    expect(rotuloCabe(1.7, 15, 16.2)).toBe(false); // 10,5%
    expect(rotuloCabe(5, 13, 0)).toBe(false); // absoluto inválido é ignorado: 5 < 13
  });
});

describe('linha: geometria', () => {
  const base = { largura: 400, altura: 230, n: 7, min: 1.44, max: 1.64 };

  it('x espalha os pontos com o recuo do HTML e y vai do máximo (topo) ao mínimo (base)', () => {
    const e = escalaLinha({ ...base, valores: [1.5] });
    expect(e.x(0)).toBe(8 + 16);
    expect(e.x(6)).toBe(400 - 14 - 16);
    expect(e.y(1.64)).toBe(26);
    expect(e.y(1.44)).toBe(230 - 28);
    expect(e.y(1.54)).toBeCloseTo((26 + 202) / 2, 10);
  });

  it('um único ponto fica no centro e não divide por zero', () => {
    const e = escalaLinha({ ...base, n: 1, valores: [1.5] });
    expect(Number.isFinite(e.x(0))).toBe(true);
    expect(e.x(0)).toBeCloseTo((8 + 400 - 14) / 2, 10);
  });

  it('o domínio se estica para caber valores fora de [min, max], sem sair da área do gráfico', () => {
    const e = escalaLinha({ ...base, valores: [1.2, 1.9] });
    expect(e.y(1.2)).toBeLessThanOrEqual(230 - 28 + 1e-9);
    expect(e.y(1.9)).toBeGreaterThanOrEqual(26 - 1e-9);
    expect(e.min).toBe(1.2);
    expect(e.max).toBe(1.9);
  });

  it('min = max, min > max ou valores não finitos nunca geram NaN', () => {
    for (const [min, max] of [[5, 5], [6, 2], [Number.NaN, 3]]) {
      const e = escalaLinha({ ...base, min, max, valores: [5, 5] });
      expect(Number.isFinite(e.y(5))).toBe(true);
      expect(Number.isFinite(e.x(3))).toBe(true);
    }
    const sem = escalaLinha({ ...base, valores: [] });
    expect(Number.isFinite(sem.y(1.5))).toBe(true);
  });

  it('largura minúscula ou inválida não gera x inválido', () => {
    const e = escalaLinha({ ...base, largura: 0, valores: [1.5] });
    expect(Number.isFinite(e.x(0))).toBe(true);
    expect(Number.isFinite(e.x(6))).toBe(true);
  });

  it('trechosLinha separa a série onde falta valor e descarta valor não finito', () => {
    const e = escalaLinha({ ...base, valores: [1.5, 1.6] });
    const t = trechosLinha([1.5, 1.6, Number.NaN, 1.55], e);
    expect(t.map((x) => x.length)).toEqual([2, 1]);
    expect(t[1][0].x).toBe(e.x(3));
  });

  it('caminhoSuave usa curvas com controles na altura dos extremos (não ultrapassa os valores)', () => {
    expect(caminhoSuave([{ x: 0, y: 10 }, { x: 10, y: 20 }])).toBe('M0.00,10.00 C5.00,10.00 5.00,20.00 10.00,20.00');
    expect(caminhoSuave([{ x: 3, y: 4 }])).toBe('');
    expect(caminhoSuave([])).toBe('');
  });

  it('posicaoRotuloPonto: acima = y−10; abaixo = y+20, mas inverte se bateria no eixo', () => {
    expect(posicaoRotuloPonto(100, false, 230)).toBe(90);
    expect(posicaoRotuloPonto(100, true, 230)).toBe(120);
    expect(posicaoRotuloPonto(202, true, 230)).toBe(192);
  });

  it('formaDaSerie varia com a posição e recomeça depois de cinco', () => {
    const formas = [0, 1, 2, 3, 4].map(formaDaSerie);
    expect(new Set(formas).size).toBe(5);
    expect(formaDaSerie(5)).toBe(formaDaSerie(0));
    expect(formaDaSerie(-1)).toBe(formaDaSerie(0));
  });

  it('descricaoDaLinha lista todos os pontos de cada série, com vírgula e unidade', () => {
    expect(
      descricaoDaLinha(['2022', '2023'], [{ nome: 'Boi gordo', valores: [37.5, 44.4] }, { nome: 'Grãos', valores: [34, Number.NaN] }], 1, '%'),
    ).toBe('Boi gordo: 2022 37,5%; 2023 44,4%. Grãos: 2022 34,0%.');
  });
});

describe('rosca: arcos', () => {
  it('82,5 e 17,5: percentuais da própria lista e arcos proporcionais com a folga entre fatias', () => {
    const { arcos, total } = arcosRosca([
      { rotulo: 'A', valor: 82.5, classe: 0 },
      { rotulo: 'B', valor: 17.5, classe: 1 },
    ]);
    expect(total).toBe(100);
    expect(arcos.map((a) => a.percentual)).toEqual([82.5, 17.5]);
    const c = 2 * Math.PI * 44;
    expect(arcos[0].comprimento).toBeCloseTo(0.825 * c - 1.2, 6);
    expect(arcos[1].comprimento).toBeCloseTo(0.175 * c - 1.2, 6);
    expect(arcos[0].deslocamento).toBe(0);
    expect(arcos[1].deslocamento).toBeCloseTo(-0.825 * c, 6);
  });

  it('valores que não somam 100 usam o total: a lista soma 100%', () => {
    const { arcos } = arcosRosca([
      { rotulo: 'A', valor: 30, classe: 0 },
      { rotulo: 'B', valor: 10, classe: 1 },
    ]);
    expect(arcos.map((a) => a.percentual)).toEqual([75, 25]);
  });

  it('soma em torno de 100 (arredondamento da fonte) mostra os valores como estão', () => {
    const { arcos } = arcosRosca([
      { rotulo: 'A', valor: 33.3, classe: 0 },
      { rotulo: 'B', valor: 33.3, classe: 1 },
      { rotulo: 'C', valor: 33.3, classe: 2 },
    ]);
    expect(arcos.map((a) => a.percentual)).toEqual([33.3, 33.3, 33.3]);
  });

  it('uma fatia só (100%) fecha o círculo sem folga; zero fica na lista sem arco; inválidos saem', () => {
    const c = 2 * Math.PI * 44;
    const um = arcosRosca([{ rotulo: 'A', valor: 100, classe: 0 }]).arcos;
    expect(um[0].comprimento).toBeCloseTo(c, 6);
    const com0 = arcosRosca([
      { rotulo: 'A', valor: 100, classe: 0 },
      { rotulo: 'B', valor: 0, classe: 1 },
      { rotulo: 'C', valor: Number.NaN, classe: 2 },
      { rotulo: 'D', valor: -5, classe: 3 },
    ]).arcos;
    expect(com0.map((a) => a.rotulo)).toEqual(['A', 'B']);
    expect(com0[0].comprimento).toBeCloseTo(c, 6);
    expect(com0[1].comprimento).toBe(0);
    expect(com0[1].percentual).toBe(0);
  });

  it('total zero ou lista vazia: nenhum NaN', () => {
    expect(arcosRosca([]).arcos).toEqual([]);
    const z = arcosRosca([{ rotulo: 'A', valor: 0, classe: 0 }]);
    expect(z.total).toBe(0);
    expect(z.arcos[0].percentual).toBe(0);
    expect(Number.isFinite(z.arcos[0].comprimento)).toBe(true);
  });
});

describe('maximoDoEixo e comFolgaDoEixo', () => {
  it('comFolgaDoEixo aplica 4% de folga', () => {
    expect(comFolgaDoEixo(10)).toBeCloseTo(10.4, 10);
  });
  it('sem valor do produtor, mantém o máximo', () => {
    expect(maximoDoEixo(8)).toBe(8);
    expect(maximoDoEixo(8, null)).toBe(8);
  });
  it('valor abaixo do máximo (já com a folga) não estica o eixo', () => {
    expect(maximoDoEixo(8, 5)).toBe(8);
    expect(maximoDoEixo(8, 7.6)).toBe(8);
  });
  it('valor igual ao máximo estica o eixo pela folga (comportamento atual)', () => {
    expect(maximoDoEixo(8, 8)).toBeCloseTo(8.32, 10);
  });
  it('valor acima do máximo estica o eixo com a folga', () => {
    expect(maximoDoEixo(8, 10)).toBeCloseTo(10.4, 10);
    expect(maximoDoEixo(8, 8.5)).toBeCloseTo(8.84, 10);
  });
  it('valor inválido (≤ 0, NaN, infinito) não mexe no máximo', () => {
    for (const v of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) expect(maximoDoEixo(8, v)).toBe(8);
  });
  it('sem máximo informado, devolve undefined', () => {
    expect(maximoDoEixo(undefined, 10)).toBeUndefined();
    expect(maximoDoEixo(undefined)).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import { base2026, estatisticaDaAmostra } from '../src/data/base';
import type { Estatistica } from '../src/data/tipos';
import { geometriaFaixas, LARGURA_CARACTERE, montarRegua, type RotuloRegua } from '../src/lib/regua';

const estGmd = estatisticaDaAmostra(base2026, 'machos', 'gmd')!;
const estEb = estatisticaDaAmostra(base2026, 'femeas', 'eb')!;
const estPeso = estatisticaDaAmostra(base2026, 'machos', 'peso_entrada')!;

const rotulo = (g: ReturnType<typeof montarRegua>, chave: RotuloRegua['chave']) =>
  g.rotulos.find((r) => r.chave === chave);

/** Largura estimada de um rótulo e intervalo ocupado (mesma regra de alinhamento da geometria). */
function intervalo(r: RotuloRegua): [number, number] {
  const w = r.texto.length * LARGURA_CARACTERE;
  if (r.alinhar === 'inicio') return [r.pos, r.pos + w];
  if (r.alinhar === 'fim') return [r.pos - w, r.pos];
  return [r.pos - w / 2, r.pos + w / 2];
}

function semSobreposicao(g: ReturnType<typeof montarRegua>) {
  for (const a of g.rotulos) {
    for (const b of g.rotulos) {
      if (a === b || a.linha !== b.linha) continue;
      const [a1, a2] = intervalo(a);
      const [b1, b2] = intervalo(b);
      expect(a2 <= b1 || b2 <= a1, `${a.chave} x ${b.chave} na linha ${a.linha}`).toBe(true);
    }
  }
}

describe('dados reais conferidos (brief x base)', () => {
  it('GMD machos 1,3 / 1,6 / 1,6 / 2,2 e EB fêmeas média 173,8 < mediana 174,0', () => {
    expect([estGmd.min, estGmd.mediana, estGmd.media, estGmd.max]).toEqual([1.3, 1.6, 1.6, 2.2]);
    expect([estEb.min, estEb.media, estEb.mediana, estEb.max]).toEqual([141.2, 173.8, 174, 208.6]);
  });
});

describe('montarRegua: eixo', () => {
  it('é [mín, máx] com 4% de folga de cada lado', () => {
    const g = montarRegua(estGmd, 1, null);
    expect(g.eixoMin).toBeCloseTo(1.3 - 0.9 * 0.04, 10);
    expect(g.eixoMax).toBeCloseTo(2.2 + 0.9 * 0.04, 10);
    expect(g.pos(g.eixoMin)).toBeCloseTo(0, 8);
    expect(g.pos(g.eixoMax)).toBeCloseTo(100, 8);
    expect(g.pos(1.75)).toBeCloseTo(50, 8);
  });

  it('estica até o valor acima do máximo, sem perder as posições dentro da faixa', () => {
    const g = montarRegua(estGmd, 1, 3.0);
    expect(g.eixoMax).toBeGreaterThanOrEqual(3.0);
    expect(g.eixoMin).toBeLessThanOrEqual(1.3);
    expect(g.pos(3.0)).toBeLessThan(100);
    expect(g.pos(3.0)).toBeGreaterThan(90);
    expect(g.pos(2.2)).toBeLessThan(g.pos(3.0));
  });

  it('estica até o valor abaixo do mínimo', () => {
    const g = montarRegua(estGmd, 1, 1.0);
    expect(g.eixoMin).toBeLessThanOrEqual(1.0);
    expect(g.pos(1.0)).toBeGreaterThan(0);
    expect(g.pos(1.0)).toBeLessThan(10);
  });

  it('valor dentro da amostra não muda o eixo', () => {
    const sem = montarRegua(estGmd, 1, null);
    const com = montarRegua(estGmd, 1, 1.7);
    expect(com.eixoMin).toBe(sem.eixoMin);
    expect(com.eixoMax).toBe(sem.eixoMax);
  });
});

describe('montarRegua: rótulos', () => {
  it('sem valor do produtor não há rótulo "você"', () => {
    expect(rotulo(montarRegua(estGmd, 1, null), 'voce')).toBeUndefined();
  });

  it('valor inválido (0, negativo, NaN) conta como ausente', () => {
    for (const v of [0, -1, Number.NaN]) expect(rotulo(montarRegua(estGmd, 1, v), 'voce')).toBeUndefined();
  });

  // Com a Montserrat (mais larga que a Barlow) "mín. 1,3" (até ~21% da régua) e "mediana 1,6" (de ~20% a ~50%) se tocariam na linha 1:
  // a mediana desce para a linha 2 e, como a média é quase igual a ela, para a 3 (LARGURA_CARACTERE 2,4, medida na Montserrat).
  it('GMD machos (média = mediana): mín. e máx. na linha 1, mediana na linha 2 e média na linha 3', () => {
    const g = montarRegua(estGmd, 1, null);
    expect(rotulo(g, 'min')).toMatchObject({ linha: 1, texto: 'mín. 1,3' });
    expect(rotulo(g, 'mediana')).toMatchObject({ linha: 2, texto: 'mediana 1,6' });
    expect(rotulo(g, 'max')).toMatchObject({ linha: 1, texto: 'máx. 2,2' });
    expect(rotulo(g, 'media')).toMatchObject({ linha: 3, texto: 'média 1,6' });
    semSobreposicao(g);
  });

  it('EB fêmeas (média 173,8 < mediana 174,0): média na linha 2 e nada se sobrepõe', () => {
    const g = montarRegua(estEb, 1, null);
    expect(rotulo(g, 'mediana')).toMatchObject({ linha: 1, texto: 'mediana 174,0' });
    expect(rotulo(g, 'media')).toMatchObject({ linha: 2, texto: 'média 173,8' });
    semSobreposicao(g);
  });

  it('média longe da mediana (> 14% da largura) com espaço fica na linha 1 quando não colide', () => {
    const g = montarRegua({ ...estGmd, media: 1.35, mediana: 1.85 }, 1, null);
    const dist = Math.abs(g.pos(1.35) - g.pos(1.85));
    expect(dist).toBeGreaterThan(14);
    semSobreposicao(g);
  });

  it('média nula: sem rótulo de média', () => {
    const g = montarRegua({ ...estGmd, media: null }, 1, 1.7);
    expect(rotulo(g, 'media')).toBeUndefined();
    expect(rotulo(g, 'mediana')).toBeDefined();
  });

  it('você acima do máximo (3,0): rótulo presente, pos ≤ 94, contorno só no máx.', () => {
    const g = montarRegua(estGmd, 1, 3.0);
    const v = rotulo(g, 'voce')!;
    expect(v.texto).toBe('você 3,0');
    expect(v.pos).toBeLessThanOrEqual(94);
    expect(v.pos).toBeGreaterThanOrEqual(6);
    expect(rotulo(g, 'max')!.contorno).toBe(true);
    expect(rotulo(g, 'min')!.contorno).toBe(false);
    expect(rotulo(g, 'max')!.texto).toBe('máx. 2,2');
    semSobreposicao(g);
  });

  it('você abaixo do mínimo (1,0): contorno só no mín.', () => {
    const g = montarRegua(estGmd, 1, 1.0);
    expect(rotulo(g, 'voce')).toMatchObject({ texto: 'você 1,0' });
    expect(rotulo(g, 'min')!.contorno).toBe(true);
    expect(rotulo(g, 'max')!.contorno).toBe(false);
    semSobreposicao(g);
  });

  it('você dentro da faixa: nenhum contorno', () => {
    const g = montarRegua(estGmd, 1, 1.7);
    expect(g.rotulos.some((r) => r.contorno)).toBe(false);
  });

  it('você exatamente no mínimo ou no máximo não conta como "fora"', () => {
    expect(montarRegua(estGmd, 1, 2.2).rotulos.some((r) => r.contorno)).toBe(false);
    expect(montarRegua(estGmd, 1, 1.3).rotulos.some((r) => r.contorno)).toBe(false);
  });

  it('opção destaqueFora=false desliga o contorno', () => {
    expect(montarRegua(estGmd, 1, 3, false).rotulos.some((r) => r.contorno)).toBe(false);
  });

  it('você colide com a mediana: vai para outra linha, e nunca se sobrepõe a nada', () => {
    const g = montarRegua(estGmd, 1, 1.6);
    const v = rotulo(g, 'voce')!;
    expect(v.linha).toBeGreaterThanOrEqual(2);
    semSobreposicao(g);
  });

  it('você longe de todos os rótulos fica na linha 1 ou 2 sem sobreposição', () => {
    const g = montarRegua(estGmd, 1, 1.95);
    semSobreposicao(g);
  });

  it('nenhum rótulo passa das bordas, em qualquer posição do produtor', () => {
    const casos = [null, 0.5, 1.0, 1.3, 1.5, 1.6, 1.7, 2.0, 2.2, 2.3, 3.0, 9.9];
    for (const est of [estGmd, estEb, estPeso]) {
      for (const v of casos) {
        const g = montarRegua(est, 1, v === null ? null : v * (est === estGmd ? 1 : est.mediana! / 1.6));
        for (const r of g.rotulos) {
          expect(r.pos).toBeGreaterThanOrEqual(6);
          expect(r.pos).toBeLessThanOrEqual(94);
          const [a, b] = intervalo(r);
          expect(a).toBeGreaterThanOrEqual(0);
          expect(b).toBeLessThanOrEqual(100);
        }
        semSobreposicao(g);
      }
    }
  });

  it('cada rótulo traz a posição real do marcador (0 a 100) além da posição do texto', () => {
    const g = montarRegua(estGmd, 1, 1.7);
    expect(rotulo(g, 'voce')!.marco).toBeCloseTo(g.pos(1.7), 8);
    expect(rotulo(g, 'min')!.marco).toBeCloseTo(g.pos(1.3), 8);
  });

  it('usa as casas do indicador e mantém mais casas se o produtor digitou mais', () => {
    expect(rotulo(montarRegua(estGmd, 1, 1.75), 'voce')!.texto).toBe('você 1,75');
    expect(rotulo(montarRegua(estGmd, 2, null), 'min')!.texto).toBe('mín. 1,30');
  });
});

describe('montarRegua: estatística incompleta', () => {
  it('sem mínimo e máximo, ainda monta algo útil (ou nada) sem quebrar', () => {
    const vazia: Estatistica = { min: null, media: null, mediana: null, max: null, q1: null, q3: null, n: null };
    const g = montarRegua(vazia, 1, 1.5);
    expect(g.rotulos.map((r) => r.chave)).toEqual(['voce']);
    expect(Number.isFinite(g.eixoMin) && Number.isFinite(g.eixoMax)).toBe(true);
    expect(g.eixoMax).toBeGreaterThan(g.eixoMin);
    expect(montarRegua(vazia, 1, null).rotulos).toEqual([]);
  });

  it('mín. igual a máx. não gera divisão por zero', () => {
    const g = montarRegua({ min: 2, media: 2, mediana: 2, max: 2, q1: null, q3: null, n: null }, 1, null);
    expect(g.eixoMax).toBeGreaterThan(g.eixoMin);
    expect(Number.isFinite(g.pos(2))).toBe(true);
  });
});

describe('geometriaFaixas: eixo de 0 até o maior valor (como o spans() do HTML)', () => {
  const linhas = [
    { rotulo: 'MT', min: 0.07, media: 0.5, max: 1.3 },
    { rotulo: 'GO', min: 0.1, media: 0.4, max: 0.9 },
  ];

  it('sem produtor: eixo até 1,3 × 1,03', () => {
    const g = geometriaFaixas(linhas, null);
    expect(g.eixoMax).toBeCloseTo(1.3 * 1.03, 10);
    expect(g.pos(1.3)).toBeCloseTo(100 / 1.03, 6);
    expect(g.pos(0)).toBe(0);
    expect(g.voce).toBeNull();
  });

  it('produtor acima do maior máximo estica o eixo e fica a 1 ÷ 1,03 da borda', () => {
    const g = geometriaFaixas(linhas, 2.6);
    expect(g.eixoMax).toBeCloseTo(2.6 * 1.03, 10);
    expect(g.voce).toBeCloseTo(100 / 1.03, 6);
    expect(g.pos(1.3)).toBeCloseTo((1.3 / (2.6 * 1.03)) * 100, 6);
  });

  it('produtor no meio da escala fica na posição proporcional', () => {
    const g = geometriaFaixas(linhas, 0.65);
    expect(g.voce).toBeCloseTo((0.65 / (1.3 * 1.03)) * 100, 6);
  });

  it('produtor inválido não vira marca; valores só de zero não quebram', () => {
    expect(geometriaFaixas(linhas, 0).voce).toBeNull();
    expect(geometriaFaixas(linhas, Number.NaN).voce).toBeNull();
    const z = geometriaFaixas([{ rotulo: 'X', min: 0, media: 0, max: 0 }], null);
    expect(z.eixoMax).toBeGreaterThan(0);
    expect(Number.isFinite(z.pos(0))).toBe(true);
  });
});

describe('montarRegua: letra do aparelho maior (largura do caractere em % cresce)', () => {
  const intervaloCom = (r: RotuloRegua, largura: number): [number, number] => {
    const w = r.texto.length * largura;
    return r.alinhar === 'inicio' ? [r.pos, r.pos + w] : r.alinhar === 'fim' ? [r.pos - w, r.pos] : [r.pos - w / 2, r.pos + w / 2];
  };

  it('com caractere 1,7x mais largo (letra em 150%), os rótulos descem de linha em vez de se sobrepor', () => {
    const larg = LARGURA_CARACTERE * 1.7;
    for (const v of [null, 1.75]) {
      const g = montarRegua(estGmd, 1, v, true, larg);
      for (const a of g.rotulos) {
        for (const b of g.rotulos) {
          if (a === b || a.linha !== b.linha) continue;
          const [a1, a2] = intervaloCom(a, larg);
          const [b1, b2] = intervaloCom(b, larg);
          expect(a2 <= b1 || b2 <= a1, `${a.chave} x ${b.chave} na linha ${a.linha}`).toBe(true);
        }
      }
    }
    const normal = montarRegua(estPeso, 1, null);
    const grande = montarRegua(estPeso, 1, null, true, larg);
    expect(Math.max(...grande.rotulos.map((r) => r.linha))).toBeGreaterThan(Math.max(...normal.rotulos.map((r) => r.linha)));
  });

  it('sem o parâmetro nada muda (letra normal)', () => {
    expect(montarRegua(estPeso, 1, 400).rotulos).toEqual(montarRegua(estPeso, 1, 400, true, LARGURA_CARACTERE).rotulos);
  });
});

describe('montarRegua: marcas extras (médias dos grupos do IEP)', () => {
  const estEbMachos = estatisticaDaAmostra(base2026, 'machos', 'eb')!;
  const grupos = [
    { chave: 'grupo-baixa', rotulo: 'grupo baixa', descricao: 'Média do grupo de eficiência baixa', valor: 156.5 },
    { chave: 'grupo-media', rotulo: 'grupo média', descricao: 'Média do grupo de eficiência média', valor: 143.0 },
    { chave: 'grupo-alta', rotulo: 'grupo alta', descricao: 'Média do grupo de eficiência alta', valor: 136.2 },
  ] as const;

  it('cada marca vira um rótulo "<rótulo> <valor>" na posição do valor, sem mudar o eixo', () => {
    const sem = montarRegua(estEbMachos, 1, null);
    const g = montarRegua(estEbMachos, 1, null, true, LARGURA_CARACTERE, false, grupos);
    expect(g.eixoMin).toBe(sem.eixoMin);
    expect(g.eixoMax).toBe(sem.eixoMax);
    expect(g.rotulos.map((r) => r.texto)).toEqual(
      expect.arrayContaining(['grupo baixa 156,5', 'grupo média 143,0', 'grupo alta 136,2']),
    );
    expect(rotulo(g, 'grupo-media')!.marco).toBeCloseTo(g.pos(143.0), 8);
  });

  it('com marcas extras os rótulos nunca se sobrepõem (cada um desce até uma linha livre) e o "você" vem por último', () => {
    for (const voce of [null, 143.0, 120, 190, 150]) {
      const g = montarRegua(estEbMachos, 1, voce, true, LARGURA_CARACTERE, false, grupos);
      semSobreposicao(g);
      expect(g.rotulos.length).toBe(voce === null ? 7 : 8);
    }
  });

  it('sem marcas extras nada muda: no máximo 5 linhas, como antes', () => {
    const g = montarRegua(estEbMachos, 1, 143, true, LARGURA_CARACTERE, false, []);
    expect(Math.max(...g.rotulos.map((r) => r.linha))).toBeLessThanOrEqual(5);
  });
});

describe('montarRegua: rótulo mais largo que a régua (letra do aparelho muito grande) quebra em duas linhas, sem sair da régua', () => {
  const largo = LARGURA_CARACTERE * 3.6; // 200% de letra numa tela de 360 px: a régua fica com ~164 px
  const est = estatisticaDaAmostra(base2026, 'machos', 'eb')!;

  it('"você (calculado) 143,0" passa de 94% da largura: quebra, vai para uma linha só dele e reserva a linha de baixo', () => {
    const g = montarRegua(est, 1, 143, true, largo, true);
    const voce = rotulo(g, 'voce')!;
    expect(voce.quebra).toBe(true);
    const outras = g.rotulos.filter((r) => r.chave !== 'voce');
    expect(voce.linha).toBeGreaterThan(Math.max(...outras.map((r) => r.linha)));
  });

  it('nenhum rótulo largo divide linha com outro (nem com a segunda linha de um que quebra)', () => {
    for (const v of [null, 120, 143, 190]) {
      const g = montarRegua(est, 1, v, true, largo, true);
      const ocupadas = new Map<number, string[]>();
      for (const r of g.rotulos) {
        for (const l of r.quebra ? [r.linha, r.linha + 1] : [r.linha]) ocupadas.set(l, [...(ocupadas.get(l) ?? []), r.chave]);
      }
      for (const [l, chaves] of ocupadas) {
        if (chaves.some((c) => rotulo(g, c as RotuloRegua['chave'])!.quebra)) expect(chaves, `linha ${l}`).toHaveLength(1);
      }
    }
  });

  it('"você (calculado, aproximado) ≈ 6,6" (negrito, em etiqueta) é largo: com a marca longe das pontas passaria da borda da régua e por isso quebra; o "(calculado)" curto não', () => {
    const estCa = estatisticaDaAmostra(base2026, 'machos', 'ca')!;
    for (const largura of [LARGURA_CARACTERE, (LARGURA_CARACTERE * 296) / 260]) {
      const longo = montarRegua(estCa, 1, 6.6, true, largura, true, [], true, 1);
      expect(rotulo(longo, 'voce')!.texto).toBe('você (calculado, aproximado) ≈ 6,6');
      expect(rotulo(longo, 'voce')!.quebra, `largura ${largura}`).toBe(true);
    }
    const curto = montarRegua(estCa, 1, 6.6, true, LARGURA_CARACTERE, true, [], false, 1);
    expect(rotulo(curto, 'voce')!.texto).toBe('você (calculado) 6,6');
    expect(rotulo(curto, 'voce')!.quebra).toBe(false);
  });

  it('com letra normal nenhum rótulo quebra', () => {
    const g = montarRegua(est, 1, 143, true, LARGURA_CARACTERE, true);
    expect(g.rotulos.some((r) => r.quebra)).toBe(false);
  });
});

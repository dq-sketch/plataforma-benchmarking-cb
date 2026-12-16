import { describe, expect, it } from 'vitest';
import { faixaDePorte, LIMITES_DE_PORTE_5, LIMITES_DE_PORTE_6 } from '../src/lib/porte';

describe('faixaDePorte (capCls do HTML)', () => {
  it.each([
    [1, 0], [2000, 0], [2001, 1], [5000, 1], [5001, 2], [10000, 2], [10001, 3], [20000, 3], [20001, 4], [1e6, 4],
  ])('5 faixas: %d cabeças → faixa %d', (cap, faixa) => {
    expect(faixaDePorte(cap, LIMITES_DE_PORTE_5)).toBe(faixa);
  });

  it.each([[1500, 0], [1501, 1], [3000, 1], [5000, 2], [10000, 3], [20000, 4], [20001, 5]])('6 faixas: %d → %d', (cap, faixa) => {
    expect(faixaDePorte(cap, LIMITES_DE_PORTE_6)).toBe(faixa);
  });

  it.each([null, undefined, 0, -1, Number.NaN, Number.POSITIVE_INFINITY])('capacidade %s não tem faixa (-1)', (cap) => {
    expect(faixaDePorte(cap, LIMITES_DE_PORTE_5)).toBe(-1);
  });
});

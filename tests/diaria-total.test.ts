import { describe, expect, it } from 'vitest';
import { diariaTotalSugerida } from '../src/lib/diariaTotal';

describe('diariaTotalSugerida', () => {
  it('soma os dois custos digitados', () => {
    expect(diariaTotalSugerida('12,50', '2,17')).toBe(14.67);
  });

  it('soma exata, sem erro de ponto flutuante (0,1 + 0,2 = 0,3, não 0,30000000000000004)', () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(diariaTotalSugerida('0,1', '0,2')).toBe(0.3);
    expect(diariaTotalSugerida('0,10', '0,20')).toBe(0.3);
    expect(diariaTotalSugerida('4,35', '8,15')).toBe(12.5);
    expect(diariaTotalSugerida('1,005', '2,01')).toBe(3.015);
  });

  it('aceita vírgula, ponto e milhar como o resto da página', () => {
    expect(diariaTotalSugerida('12.5', '2,17')).toBe(14.67);
    expect(diariaTotalSugerida('1.012,50', '2,17')).toBe(1014.67);
    expect(diariaTotalSugerida(' 12,5 ', '2')).toBe(14.5);
  });

  it('só vale com os DOIS valores válidos: ausente (vazio) em qualquer um, nada de soma parcial', () => {
    expect(diariaTotalSugerida('', '2,17')).toBeNull();
    expect(diariaTotalSugerida('12,50', '')).toBeNull();
    expect(diariaTotalSugerida('', '')).toBeNull();
    expect(diariaTotalSugerida('   ', '2,17')).toBeNull();
  });

  it('inválido (não numérico, zero, negativo, com unidade) em qualquer um também não soma', () => {
    for (const ruim of ['abc', '0', '0,00', '-3', 'R$ 12', '12 reais', '1,6,2', '1,']) {
      expect(diariaTotalSugerida(ruim, '2,17'), ruim).toBeNull();
      expect(diariaTotalSugerida('12,50', ruim), ruim).toBeNull();
    }
  });
});

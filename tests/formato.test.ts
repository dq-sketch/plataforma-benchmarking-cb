import { describe, expect, it, vi } from 'vitest';
import { casasParaExibir, comUnidade, formatarNumero } from '../src/lib/formato';

describe('formatarNumero (valor, casas)', () => {
  it('usa vírgula decimal e fixa as casas', () => {
    expect(formatarNumero(1.6, 1)).toBe('1,6');
    expect(formatarNumero(14.3, 2)).toBe('14,30');
  });

  it('separa o milhar com ponto', () => {
    expect(formatarNumero(1234.5, 1)).toBe('1.234,5');
    expect(formatarNumero(1234567.891, 3)).toBe('1.234.567,891');
  });

  it('com 0 casas não mostra vírgula', () => {
    expect(formatarNumero(380, 0)).toBe('380');
    expect(formatarNumero(380.6, 0)).toBe('381');
  });

  it('nunca produz "-0"', () => {
    expect(formatarNumero(-0, 1)).toBe('0,0');
    expect(formatarNumero(-0.001, 1)).toBe('0,0');
    expect(formatarNumero(-1.5, 1)).toBe('-1,5');
  });

  it('não quebra com valores não finitos: devolve "—"', () => {
    expect(formatarNumero(NaN, 1)).toBe('—');
    expect(formatarNumero(Infinity, 2)).toBe('—');
    expect(formatarNumero(-Infinity, 2)).toBe('—');
  });
});

describe('casasParaExibir (nunca arredonda o que o produtor digitou)', () => {
  it('usa as casas do indicador quando o valor tem menos', () => {
    expect(casasParaExibir(1.8, 2)).toBe(2);
    expect(casasParaExibir(380, 1)).toBe(1);
  });

  it('usa as casas do valor quando ele tem mais, até 6', () => {
    expect(casasParaExibir(1.837, 1)).toBe(3);
    expect(casasParaExibir(0.1234567, 1)).toBe(6);
  });

  it('valores muito pequenos (notação científica) ficam em 6', () => {
    expect(casasParaExibir(1e-7, 1)).toBe(6);
  });
});

describe('comUnidade', () => {
  it('% cola no número; outras unidades vão depois de um espaço; sem unidade, só o número', () => {
    expect(comUnidade('57,0', '%')).toBe('57,0%');
    expect(comUnidade('1,7', 'kg/cab./dia')).toBe('1,7 kg/cab./dia');
    expect(comUnidade('1,7', ' m²')).toBe('1,7 m²');
    expect(comUnidade('1,7', '')).toBe('1,7');
  });
});

describe('formatador em cache', () => {
  it('cria um Intl.NumberFormat por quantidade de casas, não um por número formatado, e o resultado não muda', () => {
    const criar = vi.spyOn(Intl, 'NumberFormat');
    try {
      const saidas = [1.25, 2.5, 3.75, 1234.5, 0.5].map((v) => formatarNumero(v, 7));
      expect(saidas).toEqual(['1,2500000', '2,5000000', '3,7500000', '1.234,5000000', '0,5000000']);
      expect(criar).toHaveBeenCalledTimes(1);
      formatarNumero(9, 8);
      formatarNumero(9, 8);
      expect(criar).toHaveBeenCalledTimes(2);
    } finally {
      criar.mockRestore();
    }
  });
});

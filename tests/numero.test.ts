import { describe, expect, it } from 'vitest';
import { formatarNumero, lerNumero } from '../src/lib/numero';

describe('lerNumero', () => {
  it.each([
    ['1,6', 1.6],
    ['1.6', 1.6],
    ['14,44', 14.44],
    ['1.234,5', 1234.5],
    ['1,234.5', 1234.5],
    ['  380 ', 380],
    ['0', 0],
    ['-3', -3],
    ['1.234', 1.234],
    ['1.234.567,8', 1234567.8],
  ])('lê %j como %d', (texto, esperado) => {
    expect(lerNumero(texto)).toBe(esperado);
  });

  it.each([
    [''],
    ['   '],
    ['abc'],
    ['1e3'],
    ['1,6,2'],
    ['1.234.567'],
    ['1,234,567'],
    ['1.234,5,6'],
    ['1,234.5.6'],
    ['1.2345,6'],
    ['1,'],
    [',5'],
    ['.'],
    ['-'],
    ['--3'],
    ['+3'],
    ['1 6'],
    ['R$ 14,44'],
    ['14 kg'],
    ['Infinity'],
    ['NaN'],
    ['9'.repeat(400)],
  ])('devolve null para %j', (texto) => {
    expect(lerNumero(texto)).toBeNull();
  });
});

describe('formatarNumero', () => {
  it.each([
    [14.44, '14,44'],
    [1.25, '1,25'],
    [1234.5, '1234,5'],
    [380, '380'],
    [0.1 + 0.2, '0,3'],
    [1.0000004, '1'],
  ])('formata %s como "%s" (vírgula decimal, sem milhar)', (n, texto) => {
    expect(formatarNumero(n)).toBe(texto);
  });
});

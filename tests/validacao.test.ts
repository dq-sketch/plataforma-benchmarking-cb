import { describe, expect, it } from 'vitest';
import { entradaEmAndamento, validarEntrada } from '../src/lib/validacao';

// O segundo argumento é o id do campo: só "rc" (rendimento de carcaça) tem teto, os demais só precisam ser > 0.
describe('validarEntrada', () => {
  it('vazio e só espaços são "vazio", nunca zero', () => {
    expect(validarEntrada('', 'gmd')).toEqual({ estado: 'vazio' });
    expect(validarEntrada('   ', 'gmd')).toEqual({ estado: 'vazio' });
  });

  it.each(['0', '-3', '0,0', '-0'])('%j não é maior que zero', (texto) => {
    expect(validarEntrada(texto, 'gmd')).toEqual({
      estado: 'invalido',
      motivo: 'O valor precisa ser maior que zero.',
    });
  });

  it.each(['R$ 14,44', 'R$14,44', 'r$ 5', '14 kg', '85%', '1,6 kg/cab./dia'])(
    '%j pede só o número',
    (texto) => {
      expect(validarEntrada(texto, 'gmd')).toEqual({
        estado: 'invalido',
        motivo: 'Digite só o número, sem R$ ou unidade.',
      });
    },
  );

  it.each(['abc', '1e3', '1,6,2', '1.234.567', '1,', ',5', 'um'])('%j não é um número', (texto) => {
    expect(validarEntrada(texto, 'gmd')).toEqual({
      estado: 'invalido',
      motivo: 'Digite um número.',
    });
  });

  it('rendimento: 100 passa, acima de 100 bloqueia', () => {
    expect(validarEntrada('100', 'rc')).toEqual({ estado: 'ok', valor: 100 });
    expect(validarEntrada('100,1', 'rc')).toEqual({
      estado: 'invalido',
      motivo: 'O rendimento não pode passar de 100%.',
    });
  });

  it('o teto de 100 vale só para o rendimento', () => {
    expect(validarEntrada('150', 'peso_saida')).toEqual({ estado: 'ok', valor: 150 });
    expect(validarEntrada('150', 'capacidade')).toEqual({ estado: 'ok', valor: 150 });
  });

  it('valor fora do que a amostra observou é aceito, sem aviso nenhum', () => {
    expect(validarEntrada('2,5', 'gmd')).toEqual({ estado: 'ok', valor: 2.5 });
    expect(validarEntrada('99999', 'gmd')).toEqual({ estado: 'ok', valor: 99999 });
    expect(validarEntrada('0,01', 'gmd')).toEqual({ estado: 'ok', valor: 0.01 });
  });

  it('aceita vírgula ou ponto decimal e o formato brasileiro com milhar', () => {
    expect(validarEntrada('1,8', 'gmd')).toEqual({ estado: 'ok', valor: 1.8 });
    expect(validarEntrada('1.8', 'gmd')).toEqual({ estado: 'ok', valor: 1.8 });
    expect(validarEntrada('1.234,5', 'peso_saida')).toEqual({ estado: 'ok', valor: 1234.5 });
  });

  it('o texto nunca menciona "Confira"', () => {
    for (const texto of ['abc', '0', 'R$ 5', '2,5']) {
      expect(JSON.stringify(validarEntrada(texto, 'gmd'))).not.toMatch(/confira/i);
    }
  });
});

describe('entradaEmAndamento (o campo fica em silêncio enquanto o número ainda pode ficar válido)', () => {
  it.each(['-', '1,', '1.', '12,', '1.234,', '1,234.', '0', '00', '0,', '0,0', '0,00', '0.'])('%j ainda pode virar número', (texto) => {
    expect(entradaEmAndamento(texto)).toBe(true);
  });

  it.each(['', '1', '1,6', 'abc', '-3', '-0', ',', ',5', '1,6,2', '1e3', '1,,', '--', 'R$', '14 kg', '101', '0,5x'])(
    '%j não está "em andamento"',
    (texto) => {
      expect(entradaEmAndamento(texto)).toBe(false);
    },
  );

  it('só serve para silenciar: tudo que está em andamento continua inválido para quem valida', () => {
    for (const texto of ['-', '1,', '0', '0,0', '1.234,']) {
      expect(validarEntrada(texto, 'gmd').estado).toBe('invalido');
    }
  });
});

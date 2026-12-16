import { describe, expect, it } from 'vitest';
import { base2026, estatisticaDaAmostra } from '../src/data/base';
import { indicadorPorId } from '../src/data/indicadores';
import { validarEntrada } from '../src/lib/validacao';
import type { Estatistica } from '../src/data/tipos';

const gmd = indicadorPorId('gmd');
const rc = indicadorPorId('rc');
const estGmd = estatisticaDaAmostra(base2026, 'machos', 'gmd');
const AVISO = 'Confira o valor: ele está fora do que o Confina Brasil observou.';

describe('validarEntrada', () => {
  it('a amostra de GMD dos machos tem os limites esperados', () => {
    expect(estGmd).toMatchObject({ min: 1.3, max: 2.2 });
  });

  it('vazio e só espaços são "vazio", nunca zero', () => {
    expect(validarEntrada('', gmd, estGmd)).toEqual({ estado: 'vazio' });
    expect(validarEntrada('   ', gmd, estGmd)).toEqual({ estado: 'vazio' });
  });

  it.each(['0', '-3', '0,0', '-0'])('%j não é maior que zero', (texto) => {
    expect(validarEntrada(texto, gmd, estGmd)).toEqual({
      estado: 'invalido',
      motivo: 'O valor precisa ser maior que zero.',
    });
  });

  it.each(['R$ 14,44', 'R$14,44', 'r$ 5', '14 kg', '85%', '1,6 kg/cab./dia'])(
    '%j pede só o número',
    (texto) => {
      expect(validarEntrada(texto, gmd, estGmd)).toEqual({
        estado: 'invalido',
        motivo: 'Digite só o número, sem R$ ou unidade.',
      });
    },
  );

  it.each(['abc', '1e3', '1,6,2', '1.234.567', '1,', ',5', 'um'])('%j não é um número', (texto) => {
    expect(validarEntrada(texto, gmd, estGmd)).toEqual({
      estado: 'invalido',
      motivo: 'Digite um número.',
    });
  });

  it('rendimento: 100 passa, acima de 100 bloqueia', () => {
    expect(validarEntrada('100', rc, null)).toEqual({ estado: 'ok', valor: 100, aviso: null });
    expect(validarEntrada('100,1', rc, null)).toEqual({
      estado: 'invalido',
      motivo: 'O rendimento não pode passar de 100%.',
    });
  });

  it('o teto de 100 vale só para o rendimento', () => {
    expect(validarEntrada('150', indicadorPorId('peso_saida'), null)).toEqual({
      estado: 'ok',
      valor: 150,
      aviso: null,
    });
  });

  it('dentro da amostra: ok sem aviso, com vírgula ou ponto', () => {
    expect(validarEntrada('1,8', gmd, estGmd)).toEqual({ estado: 'ok', valor: 1.8, aviso: null });
    expect(validarEntrada('1.8', gmd, estGmd)).toEqual({ estado: 'ok', valor: 1.8, aviso: null });
  });

  it('fora da amostra: ok com aviso, sem bloquear', () => {
    expect(validarEntrada('2,5', gmd, estGmd)).toEqual({ estado: 'ok', valor: 2.5, aviso: AVISO });
    expect(validarEntrada('1,2', gmd, estGmd)).toEqual({ estado: 'ok', valor: 1.2, aviso: AVISO });
  });

  it('exatamente o mínimo ou o máximo não avisa', () => {
    expect(validarEntrada('1,3', gmd, estGmd)).toEqual({ estado: 'ok', valor: 1.3, aviso: null });
    expect(validarEntrada('2,2', gmd, estGmd)).toEqual({ estado: 'ok', valor: 2.2, aviso: null });
  });

  it('sem estatística (null) nunca avisa', () => {
    expect(validarEntrada('2,5', gmd, null)).toEqual({ estado: 'ok', valor: 2.5, aviso: null });
    expect(validarEntrada('0,01', gmd, null)).toEqual({ estado: 'ok', valor: 0.01, aviso: null });
  });

  it('estatística sem mínimo ou sem máximo nunca avisa', () => {
    const semMin: Estatistica = { ...(estGmd as Estatistica), min: null };
    const semMax: Estatistica = { ...(estGmd as Estatistica), max: null };
    expect(validarEntrada('9', gmd, semMin)).toMatchObject({ estado: 'ok', aviso: null });
    expect(validarEntrada('0,1', gmd, semMax)).toMatchObject({ estado: 'ok', aviso: null });
  });

  it('aceita o formato brasileiro com milhar', () => {
    expect(validarEntrada('1.234,5', indicadorPorId('peso_saida'), null)).toEqual({
      estado: 'ok',
      valor: 1234.5,
      aviso: null,
    });
  });
});

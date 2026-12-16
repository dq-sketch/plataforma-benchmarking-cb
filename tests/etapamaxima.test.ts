import { describe, expect, it } from 'vitest';
import { etapaMaximaDe } from '../src/lib/etapaMaxima';
import { ESTADO_INICIAL, type EstadoFormulario } from '../src/state/formulario';

function estado(parcial: Partial<EstadoFormulario>): EstadoFormulario {
  return { ...ESTADO_INICIAL, ...parcial };
}

describe('etapaMaximaDe', () => {
  it('sem categoria marcada só libera a etapa 1', () => {
    expect(etapaMaximaDe(ESTADO_INICIAL)).toBe(1);
  });

  it('com categoria e nenhum indicador preenchido libera até a etapa 2', () => {
    expect(etapaMaximaDe(estado({ categorias: { machos: true, femeas: false } }))).toBe(2);
  });

  it('com pelo menos um indicador válido libera todas as etapas', () => {
    const e = estado({
      categorias: { machos: true, femeas: false },
      valores: { machos: { gmd: '1,6' }, femeas: {}, custos: {} },
    });
    expect(etapaMaximaDe(e)).toBe(5);
  });

  it('um custo preenchido também conta', () => {
    const e = estado({
      categorias: { machos: false, femeas: true },
      valores: { machos: {}, femeas: {}, custos: { diaria: '14,44' } },
    });
    expect(etapaMaximaDe(e)).toBe(5);
  });

  it('valor inválido não conta como preenchido', () => {
    const e = estado({
      categorias: { machos: true, femeas: false },
      valores: { machos: { gmd: 'abc' }, femeas: {}, custos: {} },
    });
    expect(etapaMaximaDe(e)).toBe(2);
  });

  it('valores digitados numa categoria desmarcada não contam', () => {
    const e = estado({
      categorias: { machos: true, femeas: false },
      valores: { machos: {}, femeas: { gmd: '1,4' }, custos: {} },
    });
    expect(etapaMaximaDe(e)).toBe(2);
  });
});

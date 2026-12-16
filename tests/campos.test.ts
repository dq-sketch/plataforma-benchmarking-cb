import { describe, expect, it } from 'vitest';
import { CAMPOS, campoPorChave } from '../src/data/campos';
import {
  INDICADORES_CUSTOS,
  INDICADORES_ZOOTECNICOS,
  indicadorPorId,
} from '../src/data/indicadores';

describe('definição dos campos do produtor', () => {
  it('tem 29 campos com chaves únicas "grupo.id"', () => {
    expect(CAMPOS).toHaveLength(29);
    expect(new Set(CAMPOS.map((c) => c.chave)).size).toBe(29);
    for (const c of CAMPOS) expect(c.chave).toBe(`${c.grupo}.${c.id}`);
  });

  it('segue a ordem: 9 de machos, 9 de fêmeas, 4 custos e 7 extras', () => {
    const zoo = INDICADORES_ZOOTECNICOS.map((i) => i.id);
    const custos = INDICADORES_CUSTOS.map((i) => i.id);
    expect(custos).toEqual(['custo_nutricional', 'custo_operacional', 'diaria', 'custo_arroba']);
    expect(CAMPOS.slice(0, 9).map((c) => c.chave)).toEqual(zoo.map((id) => `machos.${id}`));
    expect(CAMPOS.slice(9, 18).map((c) => c.chave)).toEqual(zoo.map((id) => `femeas.${id}`));
    expect(CAMPOS.slice(18, 22).map((c) => c.chave)).toEqual(custos.map((id) => `custos.${id}`));
    expect(CAMPOS.slice(22).map((c) => c.chave)).toEqual([
      'extras.capacidade',
      'extras.giros',
      'extras.raio',
      'extras.colaboradores',
      'extras.tratos',
      'extras.volumoso',
      'extras.mortalidade',
    ]);
  });

  it('usa nome e unidade do indicador', () => {
    const gmd = indicadorPorId('gmd');
    expect(campoPorChave('femeas.gmd')).toMatchObject({
      grupo: 'femeas',
      id: 'gmd',
      nome: gmd.nome,
      unidade: gmd.unidade,
    });
  });

  it('machos e fêmeas têm as mesmas casas decimais do indicador; custos também', () => {
    for (const c of CAMPOS.filter((x) => x.grupo !== 'extras')) {
      expect(c.casas).toBe(indicadorPorId(c.id as never).casas);
    }
  });

  it('extras têm unidade e casas definidas', () => {
    const casas = Object.fromEntries(
      CAMPOS.filter((c) => c.grupo === 'extras').map((c) => [c.id, [c.unidade, c.casas]]),
    );
    expect(casas).toEqual({
      capacidade: ['cab.', 0],
      giros: ['giros/ano', 1],
      raio: ['km', 0],
      colaboradores: ['pessoas', 0],
      tratos: ['por dia', 0],
      volumoso: ['%', 1],
      mortalidade: ['%', 2],
    });
    expect(campoPorChave('extras.mortalidade')?.casas).toBe(2);
  });

  it('as idades de entrada e de saída não são campos da ferramenta', () => {
    expect(campoPorChave('extras.idade_entrada')).toBeUndefined();
    expect(campoPorChave('extras.idade_saida')).toBeUndefined();
    expect(CAMPOS.some((c) => /\bidade_/.test(c.id))).toBe(false);
  });

  it('campoPorChave devolve undefined para chave desconhecida ou de protótipo', () => {
    expect(campoPorChave('machos.xyz')).toBeUndefined();
    expect(campoPorChave('__proto__')).toBeUndefined();
    expect(campoPorChave('constructor')).toBeUndefined();
  });
});

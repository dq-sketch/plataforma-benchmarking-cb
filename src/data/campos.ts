import type { IndicadorId } from './tipos';
import { INDICADORES_CUSTOS, INDICADORES_ZOOTECNICOS, indicadorPorId } from './indicadores';

export type GrupoCampo = 'machos' | 'femeas' | 'custos' | 'extras';

export interface CampoDef {
  /** "grupo.id", por exemplo "machos.gmd". */
  chave: string;
  grupo: GrupoCampo;
  id: string;
  nome: string;
  unidade: string;
  casas: number;
  ajuda?: string;
  placeholder?: string;
}

function doIndicador(grupo: 'machos' | 'femeas' | 'custos', id: IndicadorId): CampoDef {
  const i = indicadorPorId(id);
  return {
    chave: `${grupo}.${id}`,
    grupo,
    id,
    nome: i.nome,
    unidade: i.unidade,
    casas: i.casas,
    ajuda: i.ajuda,
  };
}

function extra(id: string, nome: string, unidade: string, casas: number): CampoDef {
  return { chave: `extras.${id}`, grupo: 'extras', id, nome, unidade, casas };
}

// Nomes e unidades dos extras: rótulos do HTML do cliente (FIELDS).
const EXTRAS: CampoDef[] = [
  extra('capacidade', 'Capacidade estática', 'cab.', 0),
  extra('giros', 'Giros por ano', 'giros/ano', 1),
  extra('raio', 'Raio de reposição', 'km', 0),
  extra('colaboradores', 'Colaboradores no confinamento', 'pessoas', 0),
  extra('tratos', 'Tratos por dia', 'por dia', 0),
  extra('idade_entrada', 'Idade de entrada', 'meses', 1),
  extra('idade_saida', 'Idade de saída', 'meses', 1),
  extra('volumoso', 'Volumoso na dieta', '%', 1),
  extra('mortalidade', 'Mortalidade anual', '%', 2),
];

export const CAMPOS: CampoDef[] = [
  ...INDICADORES_ZOOTECNICOS.map((i) => doIndicador('machos', i.id)),
  ...INDICADORES_ZOOTECNICOS.map((i) => doIndicador('femeas', i.id)),
  ...INDICADORES_CUSTOS.map((i) => doIndicador('custos', i.id)),
  ...EXTRAS,
];

const POR_CHAVE: ReadonlyMap<string, CampoDef> = new Map(CAMPOS.map((c) => [c.chave, c]));

export function campoPorChave(chave: string): CampoDef | undefined {
  return POR_CHAVE.get(chave);
}

import type { FiguraDef } from '../../lib/selecao';
import { FIGURAS_CUSTOS } from './custos';
import { FIGURAS_INDICES } from './indices';
import { FIGURAS_MANEJO } from './manejo';
import { FIGURAS_REPOSICAO } from './reposicao';
import { FIGURAS_VENDA } from './venda';

/** Figuras já portadas do HTML do cliente, por capítulo. As Tasks 11 e 12 acrescentam os outros capítulos aqui. */
const REGISTRO: Readonly<Record<string, readonly FiguraDef[]>> = {
  indices: FIGURAS_INDICES,
  custos: FIGURAS_CUSTOS,
  manejo: FIGURAS_MANEJO,
  reposicao: FIGURAS_REPOSICAO,
  venda: FIGURAS_VENDA,
};

/** Figuras de um capítulo, na ordem do HTML; capítulo sem figuras registradas (ou inexistente) devolve lista vazia. */
export function figurasDoCapitulo(id: string): FiguraDef[] {
  return Object.hasOwn(REGISTRO, id) ? [...REGISTRO[id]] : [];
}

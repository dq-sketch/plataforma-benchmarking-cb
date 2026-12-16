import type { FiguraDef } from '../../lib/selecao';
import { FIGURAS_CUSTOS } from './custos';
import { FIGURAS_INDICES } from './indices';
import { FIGURAS_MANEJO } from './manejo';

/** Figuras já portadas do HTML do cliente, por capítulo. As Tasks 9 a 12 acrescentam os outros capítulos aqui. */
const REGISTRO: Readonly<Record<string, readonly FiguraDef[]>> = {
  indices: FIGURAS_INDICES,
  custos: FIGURAS_CUSTOS,
  manejo: FIGURAS_MANEJO,
};

/** Figuras de um capítulo, na ordem do HTML; capítulo sem figuras registradas (ou inexistente) devolve lista vazia. */
export function figurasDoCapitulo(id: string): FiguraDef[] {
  return Object.hasOwn(REGISTRO, id) ? [...REGISTRO[id]] : [];
}

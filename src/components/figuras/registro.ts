import type { FiguraDef } from '../../lib/selecao';
import { FIGURAS_MANEJO } from './manejo';

/** Figuras já portadas do HTML do cliente, por capítulo. As Tasks 8 a 12 acrescentam os outros capítulos aqui. */
const REGISTRO: Readonly<Record<string, readonly FiguraDef[]>> = {
  manejo: FIGURAS_MANEJO,
};

/** Figuras de um capítulo, na ordem do HTML; capítulo sem figuras registradas (ou inexistente) devolve lista vazia. */
export function figurasDoCapitulo(id: string): FiguraDef[] {
  return Object.hasOwn(REGISTRO, id) ? [...REGISTRO[id]] : [];
}

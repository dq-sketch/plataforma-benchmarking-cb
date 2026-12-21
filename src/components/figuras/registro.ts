import type { FiguraDef } from '../../lib/selecao';
import { FIGURAS_CUSTOS } from './custos';
import { FIGURAS_GESTAO } from './gestao';
import { FIGURAS_IEP } from './iep';
import { FIGURAS_INDICES } from './indices';
import { FIGURAS_INFRA } from './infra';
import { FIGURAS_MANEJO } from './manejo';
import { FIGURAS_NUTRICAO } from './nutricao';
import { FIGURAS_PESSOAS } from './pessoas';
import { FIGURAS_REPOSICAO } from './reposicao';
import { FIGURAS_SANIDADE } from './sanidade';
import { FIGURAS_VENDA } from './venda';

/** Figuras já portadas do HTML do cliente, por capítulo. A Task 12 acrescenta os outros capítulos aqui. */
const REGISTRO: Readonly<Record<string, readonly FiguraDef[]>> = {
  indices: FIGURAS_INDICES,
  custos: FIGURAS_CUSTOS,
  manejo: FIGURAS_MANEJO,
  reposicao: FIGURAS_REPOSICAO,
  venda: FIGURAS_VENDA,
  gestao: FIGURAS_GESTAO,
  nutricao: FIGURAS_NUTRICAO,
  sanidade: FIGURAS_SANIDADE,
  infra: FIGURAS_INFRA,
  pessoas: FIGURAS_PESSOAS,
  iep: FIGURAS_IEP,
};

/** Figuras de um capítulo, na ordem do HTML; capítulo sem figuras registradas (ou inexistente) devolve lista vazia. */
export function figurasDoCapitulo(id: string): FiguraDef[] {
  return Object.hasOwn(REGISTRO, id) ? [...REGISTRO[id]] : [];
}

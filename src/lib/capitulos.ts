import { DADOS } from '../data/relatorio/dados';

export interface CapituloInfo {
  id: string;
  titulo: string;
  abertura: string;
}

/** Os 11 capítulos, na ordem do HTML do cliente. Títulos e aberturas vêm do `figuras.json` (nada digitado à mão). */
export const CAPITULOS: CapituloInfo[] = DADOS.capitulos.map((c) => ({
  id: c.id,
  titulo: c.titulo,
  abertura: c.abertura,
}));

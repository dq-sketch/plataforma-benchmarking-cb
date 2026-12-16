import figurasJson from '../data/relatorio/figuras.json';
import type { DadosBrutos } from '../data/relatorio/tipos';

export interface CapituloInfo {
  id: string;
  titulo: string;
  abertura: string;
}

/** Os 11 capítulos, na ordem do HTML do cliente. Títulos e aberturas vêm do `figuras.json` (nada digitado à mão). */
export const CAPITULOS: CapituloInfo[] = (figurasJson as unknown as DadosBrutos).capitulos.map((c) => ({
  id: c.id,
  titulo: c.titulo,
  abertura: c.abertura,
}));

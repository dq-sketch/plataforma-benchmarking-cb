import { CAPITULOS } from './capitulos';

export interface TemaInfo {
  id: string;
  titulo: string;
  /** Título curto, só para o chip da barra fixa (no celular a barra é estreita); o nome completo é o `titulo`. */
  curto: string;
  descricao: string;
  /** Ids dos capítulos do tema, na ordem de `CAPITULOS`. */
  capitulos: readonly string[];
}

/** Agrupamento dos 11 capítulos nos cinco grandes temas (decisão do cliente, 2026-12-21). */
const DEFINICAO: ReadonlyArray<Omit<TemaInfo, 'capitulos'> & { capitulos: readonly string[] }> = [
  {
    id: 'perfil',
    titulo: 'Perfil e operação',
    curto: 'Perfil',
    descricao: 'Como os confinadores montam os lotes, quando vendem e quantas vezes giram os currais no ano.',
    capitulos: ['manejo'],
  },
  {
    id: 'desempenho',
    titulo: 'Desempenho e custos',
    curto: 'Desempenho e custos',
    descricao: 'Índices técnicos, Índice de Eficiência Produtiva e quanto custa a diária e a arroba produzida.',
    capitulos: ['indices', 'iep', 'custos'],
  },
  {
    id: 'cadeia',
    titulo: 'Reposição, venda e proteção de preços',
    curto: 'Reposição e venda',
    descricao: 'De onde vem o boi que entra no cocho, para quantos frigoríficos se vende, que bonificações existem e quem já protege preço.',
    capitulos: ['reposicao', 'venda'],
  },
  {
    id: 'manejo-nutricao',
    titulo: 'Nutrição, sanidade e infraestrutura',
    curto: 'Nutrição e sanidade',
    descricao: 'O que vai no cocho, os protocolos sanitários e o que adoece e mata, e como são o espaço, o piso e os dejetos.',
    capitulos: ['nutricao', 'sanidade', 'infra'],
  },
  {
    id: 'gestao-pessoas',
    titulo: 'Gestão, pessoas e perspectivas',
    curto: 'Gestão e pessoas',
    descricao: 'Softwares, ferramentas e consultorias, a equipe por porte de confinamento e o que tira o sono do pecuarista.',
    capitulos: ['gestao', 'pessoas'],
  },
];

/** Ordena os capítulos de cada tema pela ordem de `CAPITULOS`, para que a ordem não dependa da digitação. */
const ordem = (id: string): number => CAPITULOS.findIndex((c) => c.id === id);

export const TEMAS: readonly TemaInfo[] = DEFINICAO.map((t) => ({
  ...t,
  capitulos: [...t.capitulos].sort((a, b) => ordem(a) - ordem(b)),
}));

export function temaDoCapitulo(capituloId: string): TemaInfo | null {
  return TEMAS.find((t) => t.capitulos.includes(capituloId)) ?? null;
}

const ANCORA_FIGURA = /^fig-(.+)-([1-9]\d*)$/;

/** Aceita id de tema, de capítulo ou âncora `fig-<capitulo>-<n>` (n ≥ 1, capítulo existente). Outros alvos → null. */
export function temaDoAlvo(alvoId: string): TemaInfo | null {
  const tema = TEMAS.find((t) => t.id === alvoId);
  if (tema) return tema;
  const capitulo = temaDoCapitulo(alvoId);
  if (capitulo) return capitulo;
  const m = ANCORA_FIGURA.exec(alvoId);
  return m ? temaDoCapitulo(m[1]) : null;
}

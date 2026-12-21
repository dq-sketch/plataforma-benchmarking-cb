import type { ReactNode } from 'react';
import type { DadosBrutos } from '../data/relatorio/tipos';
import { valorNumerico, type Depreciacao, type EstadoPagina } from '../state/pagina';
import { ufDoRotulo } from './graficos';

/** Tudo que uma figura precisa saber da página: estados em destaque, números do produtor e as tabelas `D.*` do HTML. */
export interface ContextoFigura {
  /** Siglas dos estados em destaque (sem asterisco). */
  ufs: string[];
  /** Número do produtor para uma chave do HTML (`giros`, `raio`, `eb`...): só se válido, senão `null` (nunca zero). */
  valor: (chave: string) => number | null;
  /** Resposta do produtor sobre incluir depreciação no custo operacional (`null` = não respondeu). */
  depreciacao: Depreciacao | null;
  D: DadosBrutos['D'];
}

/** Uma figura do relatório: título, nota, texto de conclusão e gráfico, ambos dependentes do contexto. */
export interface FiguraDef {
  capitulo: string;
  fig: string;
  titulo: string;
  nota?: string;
  conclusao: (c: ContextoFigura) => ReactNode;
  grafico: (c: ContextoFigura) => ReactNode;
  /** A figura monta o próprio gráfico (em vez do mapeador genérico de `desenhar.tsx`); `definirFigura` preenche. */
  graficoProprio?: boolean;
}

/**
 * Chaves de `FIELDS` do HTML do cliente (as de `meKey`/`meKeys` em `figuras.json`) para as chaves dos campos da
 * página. O HTML só tem machos nos campos de desempenho, então todas apontam para machos, custos ou extras. As idades do HTML (`ie`, `is`) saíram da ferramenta: não têm chave.
 */
export const CHAVE_DO_HTML: Readonly<Record<string, string>> = {
  cap: 'extras.capacidade',
  giros: 'extras.giros',
  raio: 'extras.raio',
  colab: 'extras.colaboradores',
  tratos: 'extras.tratos',
  pe: 'machos.peso_entrada',
  ps: 'machos.peso_saida',
  dias: 'machos.dias_cocho',
  cms: 'machos.cms',
  gmd: 'machos.gmd',
  gmc: 'machos.gmc',
  ca: 'machos.ca',
  eb: 'machos.eb',
  rc: 'machos.rc',
  vol: 'extras.volumoso',
  nutr: 'custos.custo_nutricional',
  oper: 'custos.custo_operacional',
  diaria: 'custos.diaria',
  arroba: 'custos.custo_arroba',
  mort: 'extras.mortalidade',
};

/** Contexto das figuras a partir do estado da página: `valor` só devolve número que o produtor digitou e é válido. */
export function criarContexto(estado: EstadoPagina, D: DadosBrutos['D']): ContextoFigura {
  return {
    ufs: [...estado.ufs],
    valor: (chave) => valorNumerico(estado, Object.hasOwn(CHAVE_DO_HTML, chave) ? CHAVE_DO_HTML[chave] : chave),
    depreciacao: estado.depreciacao,
    D,
  };
}

/** Linha da tabela de um estado (a sigla da linha pode vir com asterisco: "RO*"), como `byUF` do HTML. */
export function linhaDoEstado<T extends readonly [string, ...unknown[]]>(
  tabela: readonly T[],
  uf: string,
): T | undefined {
  return tabela.find((r) => ufDoRotulo(r[0]) === ufDoRotulo(uf));
}

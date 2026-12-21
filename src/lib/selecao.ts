import type { ReactNode } from 'react';
import type { DadosBrutos } from '../data/relatorio/tipos';
import { derivadosDoEstado, valorNumerico, type Depreciacao, type EstadoPagina } from '../state/pagina';
import { resolverConferencia, valorEfetivo } from './decisoes';
import { ufDoRotulo } from './graficos';

export interface DetalheValor {
  origem: 'digitado' | 'calculado' | 'aceito';
  aproximado: boolean;
  incerteza: number;
  casasExibicao: number | null;
}

/** Tudo que uma figura precisa saber da página: estados em destaque, números do produtor e as tabelas `D.*` do HTML. */
export interface ContextoFigura {
  /** Siglas dos estados em destaque (sem asterisco). */
  ufs: string[];
  /** Número do produtor para uma chave do HTML (`giros`, `raio`, `eb`...): só se válido, senão `null` (nunca zero). */
  valor: (chave: string) => number | null;
  /**
   * De onde veio o número de `valor(chave)`: digitado pelo produtor, calculado pela plataforma (só com a caixa de cálculo
   * automático marcada e o campo vazio), `aceito` (o produtor escolheu usar o calculado no lugar do digitado, que continua
   * guardado) ou `null` (sem valor). Serve só para marcar "(calculado)" em texto.
   */
  origem: (chave: string) => 'digitado' | 'calculado' | 'aceito' | null;
  /**
   * Origem e precisão do número de `valor(chave)`: `incerteza`/`casasExibicao` só existem para o calculado (o digitado vale
   * como foi digitado: `incerteza` 0 e `casasExibicao` null). `aproximado`: a incerteza do calculado passa de meia unidade
   * da casa do relatório (a tela marca "≈" e "aproximado" em texto). `null` = sem valor.
   */
  detalhe: (chave: string) => DetalheValor | null;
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

/**
 * Contexto das figuras a partir do estado da página: `valor` devolve o número que o produtor digitou, se válido; sem ele,
 * e só com a caixa de cálculo automático marcada, o que a plataforma consegue calcular com os outros números digitados
 * (`derivadosDoEstado`). É o único caminho pelo qual as figuras leem números do produtor. O texto dos campos nunca recebe
 * o calculado.
 */
export function criarContexto(estado: EstadoPagina, D: DadosBrutos['D']): ContextoFigura {
  const derivados = derivadosDoEstado(estado);
  const chaveDoCampo = (chave: string) => (Object.hasOwn(CHAVE_DO_HTML, chave) ? CHAVE_DO_HTML[chave] : chave);
  const calculado = (campo: string) => (Object.hasOwn(derivados, campo) ? derivados[campo] : null);
  // A conferência (cadeia GMD → CA → EB) só pesa quando há decisão de "usar o calculado" guardada.
  const temAceite = Object.values(estado.decisoes).some((d) => d.decisao === 'usar_calculado');
  const aceitos = temAceite ? resolverConferencia(estado) : null;
  const aceito = (campo: string) => (aceitos !== null && Object.hasOwn(aceitos.aceitos, campo) ? aceitos.aceitos[campo] : null);
  const detalhe = (chave: string): DetalheValor | null => {
    const campo = chaveDoCampo(chave);
    const a = aceito(campo);
    if (a !== null && valorNumerico(estado, campo) !== null) {
      const { aproximado, incerteza, casasExibicao } = a.divergencia;
      return { origem: 'aceito', aproximado, incerteza, casasExibicao };
    }
    if (valorNumerico(estado, campo) !== null) return { origem: 'digitado', aproximado: false, incerteza: 0, casasExibicao: null };
    const c = calculado(campo);
    return c === null ? null : { origem: 'calculado', aproximado: c.aproximado, incerteza: c.incerteza, casasExibicao: c.casasExibicao };
  };
  return {
    ufs: [...estado.ufs],
    valor: (chave) => {
      const campo = chaveDoCampo(chave);
      const efetivo = aceitos === null ? null : valorEfetivo(estado, campo, aceitos);
      return efetivo?.valor ?? valorNumerico(estado, campo) ?? calculado(campo)?.valor ?? null;
    },
    origem: (chave) => detalhe(chave)?.origem ?? null,
    detalhe,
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

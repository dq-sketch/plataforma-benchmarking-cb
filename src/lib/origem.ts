import { casasParaExibir, formatarNumero } from './formato';
import type { ContextoFigura } from './selecao';

/** De onde veio o número do "Você": digitado pelo produtor ou calculado pela plataforma (cálculo opcional). */
export type Origem = 'digitado' | 'calculado' | null;

/** O que as figuras precisam saber do número do "Você" além do valor: origem, se é aproximado e com quantas casas mostrar. */
export interface ProcedenciaVoce {
  origem: Origem;
  /** Só vale com origem `calculado`: a incerteza do cálculo passa de meia unidade da casa do relatório. */
  aproximado: boolean;
  /** Casas do calculado (`casasExibicao`); `undefined` para o digitado, que aparece como foi digitado. */
  casasVoce: number | undefined;
}

/** Origem, aproximação e casas do número do "Você" da chave (vazia ou sem valor = nada). */
export function procedenciaDoVoce(ctx: ContextoFigura, chave: string | undefined): ProcedenciaVoce {
  const d = chave ? ctx.detalhe(chave) : null;
  if (d === null) return { origem: null, aproximado: false, casasVoce: undefined };
  if (d.origem === 'digitado') return { origem: 'digitado', aproximado: false, casasVoce: undefined };
  return { origem: 'calculado', aproximado: d.aproximado, casasVoce: d.casasExibicao ?? undefined };
}

/** Marca de origem no rótulo do "Você": "" (digitado), " (calculado)" ou " (calculado, aproximado)": em texto, nunca só cor. */
export function sufixoDeOrigem(origem: Origem | undefined, aproximado: boolean | undefined): string {
  if (origem !== 'calculado') return '';
  return aproximado ? ' (calculado, aproximado)' : ' (calculado)';
}

/** "≈ " antes do número ou percentual de um resultado aproximado; "" nos demais. */
export function marcaDeAproximado(origem: Origem | undefined, aproximado: boolean | undefined): string {
  return origem === 'calculado' && aproximado ? '≈ ' : '';
}

/**
 * O número do "Você" como a tela o escreve: o digitado nunca perde casas (`casasParaExibir`); o calculado usa as casas que a
 * incerteza sustenta (`casasVoce`); com resultado aproximado, "≈ " antes do número.
 */
export function numeroDoVoce(valor: number, casasIndicador: number, p: { origem?: Origem; aproximado?: boolean; casasVoce?: number }): string {
  const casas = p.origem === 'calculado' && p.casasVoce !== undefined ? p.casasVoce : casasParaExibir(valor, casasIndicador);
  return `${marcaDeAproximado(p.origem, p.aproximado)}${formatarNumero(valor, casas)}`;
}

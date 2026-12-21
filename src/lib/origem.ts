import { casasParaExibir, formatarNumero } from './formato';
import type { ContextoFigura } from './selecao';

/**
 * De onde veio o número do "Você": digitado pelo produtor, calculado pela plataforma (cálculo opcional, em campo vazio) ou
 * `aceito` (o produtor escolheu usar o calculado no lugar do que digitou; o digitado continua guardado).
 */
export type Origem = 'digitado' | 'calculado' | 'aceito' | null;

/** O número veio de uma conta da plataforma (automática ou aceita pelo produtor), não só do que foi digitado. */
export function ehCalculado(origem: Origem | undefined): boolean {
  return origem === 'calculado' || origem === 'aceito';
}

/** O que as figuras precisam saber do número do "Você" além do valor: origem, se é aproximado e com quantas casas mostrar. */
export interface ProcedenciaVoce {
  origem: Origem;
  /** Só vale com origem calculada ou aceita: a incerteza do cálculo passa de meia unidade da casa do relatório. */
  aproximado: boolean;
  /** Casas do calculado (`casasExibicao`); `undefined` para o digitado, que aparece como foi digitado. */
  casasVoce: number | undefined;
}

/** Origem, aproximação e casas do número do "Você" da chave (vazia ou sem valor = nada). */
export function procedenciaDoVoce(ctx: ContextoFigura, chave: string | undefined): ProcedenciaVoce {
  const d = chave ? ctx.detalhe(chave) : null;
  if (d === null) return { origem: null, aproximado: false, casasVoce: undefined };
  if (d.origem === 'digitado') return { origem: 'digitado', aproximado: false, casasVoce: undefined };
  return { origem: d.origem, aproximado: d.aproximado, casasVoce: d.casasExibicao ?? undefined };
}

/** Como o texto chama o valor que o produtor aceitou no lugar do digitado. */
export const ROTULO_ACEITO = 'calculado, aceito por você';

/**
 * Marca de origem no rótulo do "Você": "" (digitado), " (calculado)", " (calculado, aproximado)", " (calculado, aceito por
 * você)" ou " (calculado, aproximado, aceito por você)": em texto, nunca só cor.
 */
export function sufixoDeOrigem(origem: Origem | undefined, aproximado: boolean | undefined): string {
  if (origem === 'aceito') return aproximado ? ' (calculado, aproximado, aceito por você)' : ` (${ROTULO_ACEITO})`;
  if (origem !== 'calculado') return '';
  return aproximado ? ' (calculado, aproximado)' : ' (calculado)';
}

/** "≈ " antes do número ou percentual de um resultado aproximado; "" nos demais. */
export function marcaDeAproximado(origem: Origem | undefined, aproximado: boolean | undefined): string {
  return ehCalculado(origem) && aproximado ? '≈ ' : '';
}

/**
 * O número do "Você" como a tela o escreve: o digitado nunca perde casas (`casasParaExibir`); o calculado usa as casas que a
 * incerteza sustenta (`casasVoce`); com resultado aproximado, "≈ " antes do número.
 */
export function numeroDoVoce(valor: number, casasIndicador: number, p: { origem?: Origem; aproximado?: boolean; casasVoce?: number }): string {
  const casas = ehCalculado(p.origem) && p.casasVoce !== undefined ? p.casasVoce : casasParaExibir(valor, casasIndicador);
  return `${marcaDeAproximado(p.origem, p.aproximado)}${formatarNumero(valor, casas)}`;
}

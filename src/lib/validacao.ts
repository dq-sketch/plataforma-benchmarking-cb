import type { Estatistica, Indicador } from '../data/tipos';
import { lerNumero } from './numero';

export type ResultadoEntrada =
  | { estado: 'vazio' }
  | { estado: 'invalido'; motivo: string }
  | { estado: 'ok'; valor: number; aviso: string | null };

const MSG_NUMERO = 'Digite um número.';
const MSG_UNIDADE = 'Digite só o número, sem R$ ou unidade.';
const MSG_ZERO = 'O valor precisa ser maior que zero.';
const MSG_RC = 'O rendimento não pode passar de 100%.';
export const MSG_AVISO = 'Confira o valor: ele está fora do que o Confina Brasil observou.';

// "R$" em qualquer posição, ou um número seguido de unidade ("14 kg", "85%", "1,6 kg/cab./dia").
// "1e3" não casa (há dígito depois da letra) e cai em "Digite um número.".
const COM_UNIDADE = /R\$|^-?\d[\d.,]*\s*(?:%|[a-zà-ú][a-zà-ú/. ]*)$/i;

function invalido(motivo: string): ResultadoEntrada {
  return { estado: 'invalido', motivo };
}

export function validarEntrada(
  texto: string,
  ind: Indicador,
  est: Estatistica | null,
): ResultadoEntrada {
  const t = texto.trim();
  if (t === '') return { estado: 'vazio' };

  const valor = lerNumero(t);
  if (valor === null) return invalido(COM_UNIDADE.test(t) ? MSG_UNIDADE : MSG_NUMERO);
  if (valor <= 0) return invalido(MSG_ZERO);
  if (ind.id === 'rc' && valor > 100) return invalido(MSG_RC);

  const fora =
    est !== null &&
    est.min !== null &&
    est.max !== null &&
    (valor < est.min || valor > est.max);
  return { estado: 'ok', valor, aviso: fora ? MSG_AVISO : null };
}

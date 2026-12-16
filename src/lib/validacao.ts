import { lerNumero } from './numero';

export type ResultadoEntrada =
  | { estado: 'vazio' }
  | { estado: 'invalido'; motivo: string }
  | { estado: 'ok'; valor: number };

const MSG_NUMERO = 'Digite um número.';
const MSG_UNIDADE = 'Digite só o número, sem R$ ou unidade.';
const MSG_ZERO = 'O valor precisa ser maior que zero.';
const MSG_RC = 'O rendimento não pode passar de 100%.';

// "R$" em qualquer posição, ou um número seguido de unidade ("14 kg", "85%", "1,6 kg/cab./dia").
// "1e3" não casa (há dígito depois da letra) e cai em "Digite um número.".
const COM_UNIDADE = /R\$|^-?\d[\d.,]*\s*(?:%|[a-zà-ú][a-zà-ú/. ]*)$/i;

function invalido(motivo: string): ResultadoEntrada {
  return { estado: 'invalido', motivo };
}

/**
 * Lê o que o produtor digitou num campo (`id` = id do campo, como "gmd" ou "capacidade").
 * Só bloqueia o que não é número, o que não é maior que zero e rendimento de carcaça acima de 100%.
 * Valor fora do que a amostra observou é aceito sem aviso nenhum: a régua mostra a posição.
 */
export function validarEntrada(texto: string, id: string): ResultadoEntrada {
  const t = texto.trim();
  if (t === '') return { estado: 'vazio' };

  const valor = lerNumero(t);
  if (valor === null) return invalido(COM_UNIDADE.test(t) ? MSG_UNIDADE : MSG_NUMERO);
  if (valor <= 0) return invalido(MSG_ZERO);
  if (id === 'rc' && valor > 100) return invalido(MSG_RC);

  return { estado: 'ok', valor };
}

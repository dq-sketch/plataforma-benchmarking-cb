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

// Textos que ainda não são número, mas podem virar um com mais teclas: só o sinal, separador no fim ("1,", "1.234,") ou
// zero em andamento ("0", "0,", "0,0"), que vira positivo em "0,5". Já "abc", "-3" ou "1,6,2" nunca ficam válidos.
const EM_ANDAMENTO = [/^-$/, /^\d+[.,]$/, /^\d{1,3}(?:\.\d{3})+,$/, /^\d{1,3}(?:,\d{3})+\.$/, /^0+(?:[.,]0*)?$/];

/**
 * O que está digitado ainda pode ficar válido digitando mais? Serve só para o campo ficar em silêncio enquanto o
 * produtor digita ("1," a caminho de "1,6"); as regras de bloqueio de `validarEntrada` não mudam.
 */
export function entradaEmAndamento(texto: string): boolean {
  const t = texto.trim();
  return EM_ANDAMENTO.some((r) => r.test(t));
}

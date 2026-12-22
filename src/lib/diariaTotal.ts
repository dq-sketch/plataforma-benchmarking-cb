import { casasDecimais } from './numero';
import { validarEntrada } from './validacao';

/**
 * Diária total sugerida = custo nutricional + custo operacional, ambos em R$/cab./dia, como o produtor digitou.
 * Só existe com os DOIS valores válidos (> 0): com um ausente ou inválido devolve `null`, nunca uma soma parcial.
 * A soma é feita em inteiros (centavos, ou a menor casa digitada, se houver mais de duas), para que 0,1 + 0,2 dê 0,3 exato.
 */
export function diariaTotalSugerida(nutricional: string, operacional: string): number | null {
  const a = validarEntrada(nutricional, 'custo_nutricional');
  const b = validarEntrada(operacional, 'custo_operacional');
  if (a.estado !== 'ok' || b.estado !== 'ok') return null;
  const escala = 10 ** Math.max(2, casasDecimais(nutricional), casasDecimais(operacional));
  return (Math.round(a.valor * escala) + Math.round(b.valor * escala)) / escala;
}

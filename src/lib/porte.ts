/**
 * Faixas de porte por capacidade estática (cabeças), como `C5` e `C6` do HTML do cliente. O limite de cima pertence à
 * faixa de baixo: 2.000 cabeças ainda é "Até 2 mil".
 */
export const LIMITES_DE_PORTE_5 = [2000, 5000, 10000, 20000] as const;
export const LIMITES_DE_PORTE_6 = [1500, 3000, 5000, 10000, 20000] as const;

/** Índice da faixa (0 a `limites.length`) em que a capacidade cai, ou -1 se não há capacidade válida (`capCls` do HTML). */
export function faixaDePorte(capacidade: number | null | undefined, limites: readonly number[]): number {
  if (capacidade == null || !Number.isFinite(capacidade) || capacidade <= 0) return -1;
  const i = limites.findIndex((limite) => capacidade <= limite);
  return i === -1 ? limites.length : i;
}

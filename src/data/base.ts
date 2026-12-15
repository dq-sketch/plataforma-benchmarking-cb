import dados from './benchmarking-2026.json';
import type { BaseReferencia, Estatistica, Grupo, IndicadorId } from './tipos';

/** Dados de referência do Benchmarking Confina Brasil 2026 (conferidos contra o relatório por `npm run conferir-dados`). */
export const base2026: BaseReferencia = dados;

/** Estatística da amostra. Custos usam a amostra única, válida para todos os animais. */
export function estatisticaDaAmostra(
  base: BaseReferencia,
  grupo: Grupo,
  id: IndicadorId,
): Estatistica | null {
  const origem = grupo === 'custos' ? base.amostra.unica : base.amostra[grupo];
  return origem[id] ?? null;
}

/** Média de cada estado para o indicador; estados sem valor (`-` no relatório) ficam de fora. */
export function mediasEstaduais(
  base: BaseReferencia,
  grupo: Grupo,
  id: IndicadorId,
): { uf: string; valor: number; amostraReduzida: boolean }[] {
  const lista: { uf: string; valor: number; amostraReduzida: boolean }[] = [];
  for (const [uf, indicadores] of Object.entries(base.estados[grupo])) {
    const celula = indicadores[id];
    if (celula && celula.valor !== null) {
      lista.push({ uf, valor: celula.valor, amostraReduzida: celula.amostraReduzida });
    }
  }
  return lista;
}

/** Linha "Geral" das tabelas estaduais (para custos, a da Figura 60). */
export function mediaGeralEstados(
  base: BaseReferencia,
  grupo: Grupo,
  id: IndicadorId,
): number | null {
  return base.mediaGeralEstados[grupo][id] ?? null;
}

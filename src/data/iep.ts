/**
 * Médias dos três grupos de eficiência produtiva (IEP) dos machos: Tabela 24 do relatório oficial (tópico 3.6.1.3).
 * Cada número é a média do indicador entre as propriedades do grupo. O relatório NÃO publica os valores de corte dos grupos
 * (os terços do índice composto), nem quartis, nem o número de propriedades: por isso nada aqui permite dizer a que grupo um
 * número pertence. Conferido, linha a linha, contra `docs/fonte/topico-3.6-…md` por `tests/posicao-iep.test.ts`.
 */
export type IdGrupoIep = 'baixa' | 'media' | 'alta';

export interface GrupoIep {
  id: IdGrupoIep;
  /** Como o relatório chama o grupo, em minúsculas ("eficiência média"). */
  nome: string;
  /** GMC, kg de carcaça/cab./dia (1 casa no relatório). */
  gmc: number;
  /** Eficiência biológica, kg de MS por @ (1 casa). */
  eb: number;
  /** Custo por @ produzida, R$ (2 casas). */
  custo: number;
}

/** Na ordem do relatório: baixa, média, alta. */
export const GRUPOS_IEP: readonly GrupoIep[] = [
  { id: 'baixa', nome: 'eficiência baixa', gmc: 1.0, eb: 156.5, custo: 234.86 },
  { id: 'media', nome: 'eficiência média', gmc: 1.1, eb: 143.0, custo: 203.68 },
  { id: 'alta', nome: 'eficiência alta', gmc: 1.2, eb: 136.2, custo: 183.39 },
];

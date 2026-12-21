/**
 * Classes compartilhadas pelos gráficos de barras (Barras, Grupos, Empilhado): a linha é "rótulo | barra" e, num gráfico
 * estreito (`@max-estreito`, medido em rem: acontece com a letra do aparelho em 150% ou 200%), o rótulo passa para cima
 * da barra e fica à esquerda. Em 360 px com a letra normal nada muda.
 */
export const GRAFICO_COM_LARGURA = '@container';
export const LINHA_ROTULADA = 'grid grid-cols-[var(--lw)_minmax(0,1fr)] @max-estreito:grid-cols-1';
export const ROTULO_DA_LINHA = 'min-w-0 text-right @max-estreito:text-left text-sm leading-tight break-words whitespace-pre-line';

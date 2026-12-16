/**
 * Lógica pura dos gráficos de barras (sem React), no mesmo desenho dos motores `bars` e `groups` do HTML do
 * cliente (`docs/fonte/confina-brasil-2026-em-graficos.html`).
 */

export interface ItemBarra {
  rotulo: string;
  valor: number;
  /** Sigla do estado, com ou sem asterisco ("RO*"). Sem `uf`, a barra nunca é destacada por estado. */
  uf?: string;
  /** Cor da série (0 a 4); padrão 0. */
  serie?: number;
  /** Barra do produtor. Quem monta a lista não precisa usar: `Barras` insere a dele a partir de `valorProdutor`. */
  voce?: boolean;
  /** Destaque forçado, além do destaque por estado. */
  destaque?: boolean;
}

export interface ItemGrupo {
  rotulo: string;
  uf?: string;
  /** Um valor por série; `null` = série sem dado neste item (não desenha barra). */
  valores: (number | null)[];
  destaque?: boolean;
}

export const NOTA_AMOSTRA_REDUZIDA = '* Estados com amostra reduzida: leia como indicativo.';

export const ROTULO_PRODUTOR_PADRAO = 'Sua propriedade';

/** Folga do eixo acima do maior valor (igual ao HTML do cliente: 4%). */
const FOLGA_EIXO = 1.04;

/** Tira o asterisco de amostra reduzida: "RO*" → "RO". */
export function ufDoRotulo(r: string): string {
  return r.replace(/\*/g, '');
}

/** O estado está entre os selecionados? `uf` pode vir com asterisco; ausente nunca é destaque. */
export function ehDestaque(uf: string | undefined, ufs: readonly string[]): boolean {
  return !!uf && ufs.includes(ufDoRotulo(uf));
}

/** Número do produtor que vale como valor: finito e maior que zero (vazio, zero e negativo não são valor). */
export function valorProdutorValido(v: number | null | undefined): v is number {
  return v != null && Number.isFinite(v) && v > 0;
}

/** Fração (0 a 1) do comprimento da barra: valor inválido, negativo ou `max` inválido dão 0; acima do máximo, 1. */
export function larguraBarra(v: number, max: number): number {
  if (!Number.isFinite(max) || max <= 0 || Number.isNaN(v)) return 0;
  return Math.max(0, Math.min(1, v / max));
}

/** Fração como texto estável para o CSS (`--frac`), com 4 casas como no HTML do cliente. */
export function fracaoCss(v: number, max: number): string {
  return larguraBarra(v, max).toFixed(4);
}

/** Estados selecionados que não aparecem entre os itens (para a figura avisar "não aparece neste recorte"). */
export function ufsSemDado(itens: readonly { uf?: string }[], ufsDestaque: readonly string[]): string[] {
  const presentes = new Set(itens.map((i) => (i.uf ? ufDoRotulo(i.uf) : '')));
  return ufsDestaque.filter((u) => !presentes.has(u));
}

export interface LinhaBarra {
  rotulo: string;
  valor: number;
  serie: number;
  voce: boolean;
  destaque: boolean;
}

export interface OpcoesPreparo {
  valorProdutor?: number | null;
  rotuloProdutor?: string;
  ufsDestaque?: readonly string[];
  /** 1 = maior primeiro; -1 = menor primeiro; ausente = ordem recebida. */
  ordenar?: 1 | -1;
  media?: { valor: number; rotulo: string };
  max?: number;
}

/**
 * Monta as linhas na ordem final e o máximo do eixo. A barra do produtor entra no fim da lista antes de
 * ordenar; a ordenação é estável, então ela fica depois dos valores iguais ao dele (como no HTML).
 * Máximo: o informado ou o maior valor (inclusive média e produtor) com 4% de folga.
 */
export function prepararBarras(
  itens: readonly ItemBarra[],
  op: OpcoesPreparo,
): { linhas: LinhaBarra[]; max: number } {
  const ufs = op.ufsDestaque ?? [];
  const linhas: LinhaBarra[] = itens.map((i) => ({
    rotulo: i.rotulo,
    valor: i.valor,
    serie: i.serie ?? 0,
    voce: !!i.voce,
    destaque: !i.voce && (!!i.destaque || ehDestaque(i.uf, ufs)),
  }));
  const p = op.valorProdutor;
  if (valorProdutorValido(p)) {
    linhas.push({ rotulo: op.rotuloProdutor ?? ROTULO_PRODUTOR_PADRAO, valor: p, serie: 0, voce: true, destaque: false });
  }
  if (op.ordenar) {
    const sinal = op.ordenar;
    linhas.sort((a, b) => sinal * (b.valor - a.valor));
  }
  const maior = Math.max(...linhas.map((l) => l.valor), op.media?.valor ?? 0);
  const max = op.max ?? (Number.isFinite(maior) && maior > 0 ? maior * FOLGA_EIXO : 1);
  return { linhas, max };
}

/** Máximo do eixo dos grupos: o informado ou o maior valor não nulo com 4% de folga. */
export function maximoGrupos(itens: readonly ItemGrupo[], max?: number): number {
  if (max !== undefined) return max;
  const maior = Math.max(...itens.flatMap((i) => i.valores.filter((v): v is number => v != null && Number.isFinite(v))));
  return Number.isFinite(maior) && maior > 0 ? maior * FOLGA_EIXO : 1;
}

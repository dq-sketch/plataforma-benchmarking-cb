import { formatarNumero } from './formato';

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
  /** Texto do valor no lugar do padrão (por exemplo, o número que o produtor digitou, com as casas dele). */
  valorTexto?: string;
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

/** Maior valor com a folga do eixo (4%): é o máximo do eixo quando ele não é informado. */
export function comFolgaDoEixo(maior: number): number {
  return maior * FOLGA_EIXO;
}

/**
 * Máximo do eixo quando há valor do produtor: o máximo informado, esticado até o valor do produtor (com a folga)
 * se ele passar. Valor ausente ou inválido (≤ 0, NaN, infinito) não mexe no máximo; sem máximo, devolve `undefined`.
 */
export function maximoDoEixo(maximo: number | undefined, valorDoProdutor?: number | null): number | undefined {
  if (maximo === undefined || !valorProdutorValido(valorDoProdutor)) return maximo;
  return Math.max(maximo, comFolgaDoEixo(valorDoProdutor));
}

/** Sigla normalizada: sem asterisco de amostra reduzida, sem espaços, em maiúsculas ("ro* " → "RO"). */
export function ufDoRotulo(r: string): string {
  return r.replace(/\*/g, '').trim().toUpperCase();
}

/** O estado está entre os selecionados? Compara sem asterisco nem diferença de maiúsculas; ausente nunca é destaque. */
export function ehDestaque(uf: string | undefined, ufs: readonly string[]): boolean {
  if (!uf) return false;
  const sigla = ufDoRotulo(uf);
  return sigla !== '' && ufs.some((u) => ufDoRotulo(u) === sigla);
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
  return ufsDestaque.filter((u) => !presentes.has(ufDoRotulo(u)));
}

export interface LinhaBarra {
  rotulo: string;
  valor: number;
  valorTexto?: string;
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
    valorTexto: i.valorTexto,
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
  const max = op.max ?? (Number.isFinite(maior) && maior > 0 ? comFolgaDoEixo(maior) : 1);
  return { linhas, max };
}

/** Máximo do eixo dos grupos: o informado ou o maior valor não nulo com 4% de folga. */
export function maximoGrupos(itens: readonly ItemGrupo[], max?: number): number {
  if (max !== undefined) return max;
  const maior = Math.max(...itens.flatMap((i) => i.valores.filter((v): v is number => v != null && Number.isFinite(v))));
  return Number.isFinite(maior) && maior > 0 ? comFolgaDoEixo(maior) : 1;
}

// ---------------------------------------------------------------------------------------------------------------
// Rótulos vindos do HTML do cliente
// ---------------------------------------------------------------------------------------------------------------

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodificarEntidades(t: string): string {
  return t.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (todo, dec?: string, hex?: string, nome?: string) => {
    if (nome) return ENTIDADES[nome.toLowerCase()] ?? todo;
    const codigo = dec !== undefined ? Number(dec) : parseInt(hex ?? '', 16);
    return Number.isInteger(codigo) && codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : todo;
  });
}

/**
 * Rótulo do `figuras.json` (pode trazer `<br>`, `<small style=...>`) como texto puro, sem usar HTML: `<br>` vira
 * `separador` (padrão: quebra de linha, que os gráficos mostram com `whitespace-pre-line`), as demais tags somem e as
 * entidades (`&amp;`, `&#46;`...) são decodificadas. O resultado é só texto: nunca é interpretado como marcação.
 */
export function textoDoRotulo(html: string, separador = '\n'): string {
  const linhas = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .split('\n')
    .map((l) => decodificarEntidades(l).replace(/[ \t]+/g, ' ').trim())
    .filter((l) => l !== '');
  return linhas.join(separador);
}

/** Rótulo em uma linha só (para `aria-label`): quebras e espaços repetidos viram um espaço. */
export function rotuloAcessivel(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim();
}

// ---------------------------------------------------------------------------------------------------------------
// Barras empilhadas (motor `stack` do HTML)
// ---------------------------------------------------------------------------------------------------------------

export interface LinhaEmpilhada {
  rotulo: string;
  /** Sigla do estado, com ou sem asterisco. Sem `uf`, a linha nunca é destacada por estado. */
  uf?: string;
  /** Um valor por série, na ordem de `series`. Zero, negativo e não finito não desenham segmento. */
  valores: number[];
  /** Destaque forçado, além do destaque por estado. */
  destaque?: boolean;
  /** Linha do produtor: losango, anel próprio e detalhe sempre visível. Sem nenhum valor válido, não aparece. */
  voce?: boolean;
}

/** Segmento só existe para valor finito e maior que zero. */
export function valorSegmentoValido(v: number | null | undefined): v is number {
  return v != null && Number.isFinite(v) && v > 0;
}

/** Soma dos valores que viram segmento. */
export function totalDaLinha(valores: readonly number[]): number {
  return valores.reduce((a, v) => (valorSegmentoValido(v) ? a + v : a), 0);
}

/**
 * Peso (`flex-grow`) do segmento: o próprio valor, como no HTML (`flex: valor`). Se a linha toda soma menos de 1,
 * o flex deixaria a barra incompleta; então reescala pelo total.
 */
export function pesoSegmento(v: number, total: number): number {
  return total > 0 && total < 1 ? v / total : v;
}

/** `absoluto` (valor que corresponde à barra inteira) só vale se for finito e maior que zero. */
export function absolutoValido(a: number | null | undefined): a is number {
  return a != null && Number.isFinite(a) && a > 0;
}

/** O rótulo cabe no segmento? Compara com o mínimo em % da barra (ou do `absoluto`, quando informado). */
export function rotuloCabe(v: number, minimo: number, absoluto?: number): boolean {
  const pct = absolutoValido(absoluto) ? (v / absoluto) * 100 : v;
  return pct >= minimo;
}

// ---------------------------------------------------------------------------------------------------------------
// Gráfico de linha (motor `line` do HTML)
// ---------------------------------------------------------------------------------------------------------------

/** Margens do HTML do cliente: esquerda 8, direita 14, topo 26 (rótulos acima), base 28 (eixo), recuo lateral 16. */
const MARGEM = { esq: 8, dir: 14, topo: 26, base: 28, recuo: 16 } as const;
export const GRADE_LINHAS = 5;

export interface PontoXY {
  x: number;
  y: number;
}

export interface EscalaLinha {
  x: (i: number) => number;
  y: (v: number) => number;
  /** Domínio efetivo: o pedido, esticado para caber os valores que passam dele. */
  min: number;
  max: number;
  /** y da linha de grade mais alta e da base (eixo). */
  topo: number;
  base: number;
}

/**
 * Escala do gráfico de linha. x: `n` pontos espalhados entre as margens (um ponto só fica no meio); y: `max` no topo,
 * `min` na base. O domínio se estica se algum valor ficar fora de [min, max] (a linha nunca sai da área) e min = max
 * ou entradas inválidas nunca geram NaN.
 */
export function escalaLinha(o: {
  largura: number;
  altura: number;
  n: number;
  min: number;
  max: number;
  valores: readonly number[];
}): EscalaLinha {
  const largura = Number.isFinite(o.largura) && o.largura > 0 ? o.largura : 0;
  const altura = Number.isFinite(o.altura) && o.altura > 0 ? o.altura : 1;
  const finitos = o.valores.filter((v) => Number.isFinite(v));
  let min = Number.isFinite(o.min) ? o.min : finitos.length ? Math.min(...finitos) : 0;
  let max = Number.isFinite(o.max) ? o.max : finitos.length ? Math.max(...finitos) : 1;
  if (finitos.length) {
    min = Math.min(min, ...finitos);
    max = Math.max(max, ...finitos);
  }
  if (!(max > min)) {
    // faixa vazia (ou invertida): abre espaço em volta do valor para o ponto ficar no meio
    const meio = Number.isFinite(min) && Number.isFinite(max) ? (min + max) / 2 : 0;
    const meia = Math.abs(meio) * 0.05 || 0.5;
    min = meio - meia;
    max = meio + meia;
  }
  const x0 = MARGEM.esq + MARGEM.recuo;
  const x1 = largura - MARGEM.dir - MARGEM.recuo;
  const passo = o.n > 1 ? (x1 - x0) / (o.n - 1) : 0;
  const topo = MARGEM.topo;
  const base = altura - MARGEM.base;
  return {
    x: (i) => (o.n > 1 ? x0 + i * passo : (MARGEM.esq + (largura - MARGEM.dir)) / 2),
    y: (v) => topo + ((max - v) / (max - min)) * (base - topo),
    min,
    max,
    topo,
    base,
  };
}

/** Trechos contínuos da série (um valor sem número quebra o traço; não finito nunca vira ponto). */
export function trechosLinha(valores: readonly number[], escala: EscalaLinha): PontoXY[][] {
  const trechos: PontoXY[][] = [];
  let atual: PontoXY[] = [];
  valores.forEach((v, i) => {
    if (Number.isFinite(v)) {
      atual.push({ x: escala.x(i), y: escala.y(v) });
    } else if (atual.length) {
      trechos.push(atual);
      atual = [];
    }
  });
  if (atual.length) trechos.push(atual);
  return trechos;
}

const n2 = (v: number) => v.toFixed(2);

/** Curva suave entre os pontos, com os controles na altura dos extremos (como o HTML): nunca passa dos valores. */
export function caminhoSuave(pts: readonly PontoXY[]): string {
  if (pts.length < 2) return '';
  let d = `M${n2(pts[0].x)},${n2(pts[0].y)}`;
  for (let i = 1; i < pts.length; i++) {
    const { x: x0, y: y0 } = pts[i - 1];
    const { x: x1, y: y1 } = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${n2(cx)},${n2(y0)} ${n2(cx)},${n2(y1)} ${n2(x1)},${n2(y1)}`;
  }
  return d;
}

/** y do texto do valor: 10 acima do ponto ou 20 abaixo; abaixo inverte para acima se encostaria nos rótulos do eixo. */
export function posicaoRotuloPonto(y: number, abaixo: boolean, altura: number): number {
  if (!abaixo) return y - 10;
  const embaixo = y + 20;
  return embaixo > altura - MARGEM.base + 6 ? y - 10 : embaixo;
}

export type FormaMarcador = 'circulo' | 'quadrado' | 'triangulo' | 'triangulo-invertido' | 'losango';
const FORMAS: readonly FormaMarcador[] = ['circulo', 'quadrado', 'triangulo', 'triangulo-invertido', 'losango'];

/** Forma do marcador de cada série pela posição (não pela cor), para a série não depender só da cor. */
export function formaDaSerie(posicao: number): FormaMarcador {
  return FORMAS[Number.isInteger(posicao) && posicao >= 0 ? posicao % FORMAS.length : 0];
}

/** Texto alternativo com todos os pontos: "Boi gordo: 2022 37,5%; 2023 44,4%. Grãos: ...". */
export function descricaoDaLinha(
  eixoX: readonly string[],
  series: readonly { nome: string; valores: readonly number[] }[],
  casas: number,
  unidade = '',
): string {
  return series
    .map((s) => {
      const pontos = s.valores
        .map((v, i) => (Number.isFinite(v) ? `${eixoX[i] ?? i + 1} ${formatarNumero(v, casas)}${unidade}` : null))
        .filter((p): p is string => p !== null);
      return `${s.nome}: ${pontos.join('; ')}.`;
    })
    .join(' ');
}

// ---------------------------------------------------------------------------------------------------------------
// Rosca (motor `donut` do HTML)
// ---------------------------------------------------------------------------------------------------------------

export interface ParteRosca {
  rotulo: string;
  valor: number;
  /** Cor da série (0 a 4). */
  classe: number;
}

export interface ArcoRosca {
  rotulo: string;
  valor: number;
  classe: number;
  /** Percentual mostrado na lista. */
  percentual: number;
  /** Comprimento do traço do arco (para `stroke-dasharray`) e deslocamento (`stroke-dashoffset`), círculo de raio 44. */
  comprimento: number;
  deslocamento: number;
}

export const RAIO_ROSCA = 44;
const CIRCUNFERENCIA = 2 * Math.PI * RAIO_ROSCA;
const FOLGA_ROSCA = 1.2;

/**
 * Arcos da rosca. Os arcos usam sempre o total das partes (a rosca fecha mesmo se os valores não somam 100). Na lista,
 * se os valores já somam 100 (± 0,5, arredondamento da fonte) aparece o valor como está, igual ao HTML; senão o
 * percentual do total, para a lista somar 100%. Parte com valor não finito ou negativo é ignorada; zero fica na lista, sem arco.
 */
export function arcosRosca(partes: readonly ParteRosca[]): { arcos: ArcoRosca[]; total: number } {
  const validas = partes.filter((p) => Number.isFinite(p.valor) && p.valor >= 0);
  const total = validas.reduce((a, p) => a + p.valor, 0);
  const comArco = validas.filter((p) => p.valor > 0).length;
  const folga = comArco > 1 ? FOLGA_ROSCA : 0;
  const somaEh100 = Math.abs(total - 100) <= 0.5;
  let acumulado = 0;
  const arcos = validas.map((p) => {
    const parte = total > 0 ? p.valor / total : 0;
    const comprimento = p.valor > 0 ? Math.max(0, parte * CIRCUNFERENCIA - folga) : 0;
    const arco: ArcoRosca = {
      rotulo: p.rotulo,
      valor: p.valor,
      classe: p.classe,
      percentual: total > 0 ? (somaEh100 ? p.valor : parte * 100) : 0,
      comprimento,
      deslocamento: acumulado === 0 ? 0 : -acumulado,
    };
    acumulado += parte * CIRCUNFERENCIA;
    return arco;
  });
  return { arcos, total };
}

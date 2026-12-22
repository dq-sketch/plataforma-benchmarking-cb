import type { Estatistica } from '../data/tipos';
import { formatarNumero } from './formato';
import { valorProdutorValido } from './graficos';
import { numeroDoVoce, sufixoDeOrigem, type Origem } from './origem';

/**
 * Geometria pura das réguas (sem React), no desenho do motor `ranges()` do HTML do cliente
 * (`docs/fonte/confina-brasil-2026-em-graficos.html`): faixa mín–máx com mediana, média e "Você".
 * Aqui não há julgamento algum: só posições e rótulos. O valor do produtor nunca gera aviso; o eixo
 * simplesmente estica até ele.
 */

export type ChaveRotulo = 'min' | 'mediana' | 'max' | 'media' | 'voce' | `grupo-${string}`;

/** Marca a mais na régua (as médias dos grupos do IEP): `chave` começa por "grupo-"; o texto vira "<rótulo> <valor>". */
export interface MarcaExtra {
  chave: `grupo-${string}`;
  /** Texto curto do rótulo visível ("grupo média"). */
  rotulo: string;
  /** Nome completo, para o leitor de tela ("Média do grupo de eficiência média"). */
  descricao: string;
  valor: number;
}

export interface RotuloRegua {
  chave: ChaveRotulo;
  texto: string;
  /** Posição do texto, em % da largura (6 a 94: nenhum rótulo passa das bordas). */
  pos: number;
  /** 1 = logo abaixo da régua; 2 em diante = linhas seguintes, só quando os textos se encostariam (no máximo uma por rótulo; 5 linhas sem marcas extras). */
  linha: number;
  /** Como o texto se prende a `pos`: começa nela, fica centrado nela ou termina nela. */
  alinhar: 'inicio' | 'centro' | 'fim';
  /** Posição real do marcador (0 a 100), que não é limitada como `pos`. */
  marco: number;
  /** Contorno (bandeira) no "mín."/"máx." do lado em que o produtor saiu da amostra. */
  contorno: boolean;
  /**
   * O texto, na letra do aparelho, é mais largo que a régua: ele quebra em duas linhas, começa na borda esquerda, ocupa
   * `linha` e `linha + 1` sozinho e nunca passa da régua (sem rolagem horizontal).
   */
  quebra: boolean;
}

export interface GeometriaRegua {
  eixoMin: number;
  eixoMax: number;
  /** Posição de um valor no eixo, em % (0 a 100 para valores dentro do eixo). */
  pos: (x: number) => number;
  rotulos: RotuloRegua[];
}

/** Folga do eixo em cada ponta, como fração da amplitude (igual ao HTML do cliente: 4%). */
const FOLGA = 0.04;
/** Distância mínima (em % da largura) entre as posições de média e mediana para dividirem a linha 1. */
export const DISTANCIA_MEDIA_MEDIANA = 14;
const POS_MIN = 6;
const POS_MAX = 94;
/**
 * Largura estimada de cada caractere do rótulo, em % da largura da régua (calibrada para 360 px de tela). Era 2 com a Barlow; a Montserrat ocupa ~15%
 * a mais (medido a 14 px: média de 2,5% da régua de 296 px por caractere, contra 2,1% da Barlow), por isso 2,4: com 2, "mín.", "mediana" e "máx."
 * ficavam na mesma linha e se tocavam.
 */
export const LARGURA_CARACTERE = 2.4;
/** Respiro mínimo entre dois rótulos da mesma linha. */
const RESPIRO = 1;
/** A partir desta largura estimada (% da régua) o rótulo não cabe numa linha e quebra em duas. */
const LARGURA_PARA_QUEBRAR = 94;
/** Última linha de rótulos sem marcas extras (são no máximo cinco rótulos); com marcas extras, uma linha por rótulo, no pior caso. */
const ULTIMA_LINHA = 5;

const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const finito = (x: number | null | undefined): x is number => typeof x === 'number' && Number.isFinite(x);

function eixoDe(valores: number[]): { eixoMin: number; eixoMax: number } {
  if (valores.length === 0) return { eixoMin: 0, eixoMax: 1 };
  const lo = Math.min(...valores);
  const hi = Math.max(...valores);
  const folga = (hi - lo) * FOLGA || Math.abs(hi) * FOLGA || 1;
  return { eixoMin: lo - folga, eixoMax: hi + folga };
}

type Candidato = { chave: ChaveRotulo; texto: string; marco: number; contorno: boolean };

/**
 * Comprimento estimado do rótulo, em caracteres. O "você" é em negrito e vem numa etiqueta com contorno e respiro: ocupa
 * cerca de 10% mais que o texto normal, mais o equivalente a três caracteres (o rótulo "(calculado, aproximado)" é longo
 * e, subestimado, sai da régua).
 */
function comprimentoEstimado(chave: ChaveRotulo, texto: string): number {
  return chave === 'voce' ? texto.length * 1.1 + 3 : texto.length;
}

function ocupacao(pos: number, comprimento: number, larguraCaractere: number): { alinhar: RotuloRegua['alinhar']; de: number; ate: number } {
  const largura = comprimento * larguraCaractere;
  if (pos - largura / 2 < 0) return { alinhar: 'inicio', de: pos, ate: pos + largura };
  if (pos + largura / 2 > 100) return { alinhar: 'fim', de: pos - largura, ate: pos };
  return { alinhar: 'centro', de: pos - largura / 2, ate: pos + largura / 2 };
}

/**
 * Monta o eixo e os rótulos de uma régua. O eixo é [mín, máx] da amostra com 4% de folga e se estica
 * para incluir `voce` (acima do máximo ou abaixo do mínimo), sem mensagem de erro; o "mín."/"máx." do
 * lado em que o produtor saiu recebe contorno (`destaqueFora`). Média e mediana ausentes não geram rótulo.
 *
 * Linhas dos rótulos: "mín.", "mediana" e "máx." ficam na 1; a "média" vai para a 2 quando está a menos de
 * 14% da largura da mediana (cobre média = mediana e média < mediana); o "você" desce se colidir com
 * qualquer rótulo já colocado. Em caso de choque (ex.: produtor muito além do máximo, que espreme a amostra
 * num canto), cada rótulo desce para a primeira linha livre; com 5 rótulos nunca passa da 5.
 * `voceCalculado` põe "(calculado)" no rótulo do produtor (número vindo do cálculo opcional; `'aceito'` = "(calculado, aceito por você)"); `voceAproximado` troca por
 * "(calculado, aproximado)" e põe "≈" antes do número, que usa `casasVoce` casas (as que a incerteza sustenta).
 * `larguraCaractere` (% da régua por caractere) cresce quando a letra do aparelho está maior que a régua comporta.
 * `extras` acrescenta marcas (as médias dos grupos do IEP) entre a média e o "você" na ordem de prioridade; elas não
 * mudam o eixo (ficam dentro de [mín, máx]) e, com elas, o número de linhas pode passar de 5.
 */
export function montarRegua(
  est: Estatistica,
  casas: number,
  voce: number | null,
  destaqueFora = true,
  larguraCaractere = LARGURA_CARACTERE,
  voceCalculado: boolean | 'aceito' = false,
  extras: readonly MarcaExtra[] = [],
  voceAproximado = false,
  casasVoce?: number,
): GeometriaRegua {
  const v = valorProdutorValido(voce) ? voce : null;
  const { min, mediana, media, max } = est;
  const valores = [min, mediana, media, max, v].filter(finito);
  // O eixo é a faixa da amostra (mín–máx) esticada até o produtor; mediana e média entram só se faltarem os extremos.
  const extremos = [min, max, v].filter(finito);
  const { eixoMin, eixoMax } = eixoDe(extremos.length > 0 ? extremos : valores);
  const amplitude = eixoMax - eixoMin;
  const pos = (x: number) => ((x - eixoMin) / amplitude) * 100;

  const abaixo = v !== null && finito(min) && v < min;
  const acima = v !== null && finito(max) && v > max;
  const n = (x: number) => formatarNumero(x, casas);

  const candidatos: Candidato[] = [];
  if (finito(min)) candidatos.push({ chave: 'min', texto: `mín. ${n(min)}`, marco: pos(min), contorno: destaqueFora && abaixo });
  if (finito(max)) candidatos.push({ chave: 'max', texto: `máx. ${n(max)}`, marco: pos(max), contorno: destaqueFora && acima });
  if (finito(mediana)) candidatos.push({ chave: 'mediana', texto: `mediana ${n(mediana)}`, marco: pos(mediana), contorno: false });
  if (finito(media)) candidatos.push({ chave: 'media', texto: `média ${n(media)}`, marco: pos(media), contorno: false });
  if (v !== null) {
    const origemVoce: Origem = voceCalculado === 'aceito' ? 'aceito' : voceCalculado ? 'calculado' : 'digitado';
    candidatos.push({
      chave: 'voce',
      texto: `você${sufixoDeOrigem(origemVoce, voceAproximado)} ${numeroDoVoce(v, casas, { origem: origemVoce, aproximado: voceAproximado, casasVoce })}`,
      marco: pos(v),
      contorno: false,
    });
  }

  for (const x of extras.filter((e) => finito(e.valor))) {
    candidatos.push({ chave: x.chave, texto: `${x.rotulo} ${n(x.valor)}`, marco: pos(x.valor), contorno: false });
  }

  // Ordem de prioridade para ocupar a linha 1: extremos, mediana, média, marcas extras e, por último, o produtor.
  const prioridade: ChaveRotulo[] = ['min', 'max', 'mediana', 'media', ...extras.map((e) => e.chave), 'voce'];
  const ultimaLinha = Math.max(ULTIMA_LINHA, candidatos.length);
  const marcoDaMediana = candidatos.find((c) => c.chave === 'mediana')?.marco;
  const colocados: RotuloRegua[] = [];
  const faixas = new Map<RotuloRegua, [number, number]>();

  for (const chave of prioridade) {
    const c = candidatos.find((x) => x.chave === chave);
    if (!c) continue;
    const posTexto = limitar(c.marco, POS_MIN, POS_MAX);
    const comprimento = comprimentoEstimado(c.chave, c.texto);
    const { alinhar, de, ate } = ocupacao(posTexto, comprimento, larguraCaractere);
    const pertoDaMediana =
      chave === 'media' && marcoDaMediana !== undefined && Math.abs(c.marco - marcoDaMediana) < DISTANCIA_MEDIA_MEDIANA;
    // Também quebra o que, alinhado à posição da marca, passaria da borda da régua (rótulo largo com a marca longe das pontas).
    const quebra = comprimento * larguraCaractere > LARGURA_PARA_QUEBRAR || de < 0 || ate > 100;
    let linha = quebra ? Math.max(0, ...colocados.map((o) => o.linha + (o.quebra ? 1 : 0))) + 1 : pertoDaMediana ? 2 : 1;
    while (
      !quebra &&
      linha < ultimaLinha &&
      colocados.some((o) => {
        const [od, oa] = faixas.get(o)!;
        return (o.linha === linha || (o.quebra && o.linha + 1 === linha)) && de < oa + RESPIRO && od < ate + RESPIRO;
      })
    ) {
      linha += 1;
    }
    const rotulo: RotuloRegua = {
      chave,
      texto: c.texto,
      pos: posTexto,
      linha,
      alinhar,
      marco: c.marco,
      contorno: c.contorno,
      quebra,
    };
    colocados.push(rotulo);
    faixas.set(rotulo, quebra ? [0, 100] : [de, ate]);
  }

  const ordemDeLeitura: ChaveRotulo[] = ['min', 'mediana', 'max', 'media', ...extras.map((e) => e.chave), 'voce'];
  colocados.sort((a, b) => ordemDeLeitura.indexOf(a.chave) - ordemDeLeitura.indexOf(b.chave));
  return { eixoMin, eixoMax, pos, rotulos: colocados };
}

export interface LinhaFaixa {
  rotulo: string;
  min: number;
  media: number;
  max: number;
  /** Estado selecionado pelo usuário. */
  destaque?: boolean;
}

export interface GeometriaFaixas {
  eixoMax: number;
  /** Posição de um valor, em % (o eixo começa em 0). */
  pos: (x: number) => number;
  /** Posição do traço do produtor (null = sem produtor). */
  voce: number | null;
}

/** Folga do eixo das faixas acima do maior valor (igual ao `spans()` do HTML do cliente: 3%). */
const FOLGA_FAIXAS = 1.03;

/**
 * Eixo das faixas por linha: de 0 até o maior valor (ou o do produtor, se maior) × 1,03, ou até `max`
 * quando o capítulo fixa a escala (como o HTML do cliente faz em alguns gráficos).
 */
export function geometriaFaixas(
  linhas: readonly LinhaFaixa[],
  voce: number | null,
  max?: number,
): GeometriaFaixas {
  const v = valorProdutorValido(voce) ? voce : null;
  const maior = Math.max(max ?? 0, ...linhas.flatMap((l) => [l.max, l.media].filter(finito)), v ?? 0);
  const eixoMax = (maior > 0 ? maior : 1) * FOLGA_FAIXAS;
  const pos = (x: number) => limitar((x / eixoMax) * 100, 0, 100);
  return { eixoMax, pos, voce: v === null ? null : pos(v) };
}

/**
 * Cálculo opcional dos indicadores zootécnicos que têm fórmula segura (decisão do cliente de 2026-12-21).
 * Função pura: recebe só os números válidos que o produtor digitou e devolve o que dá para calcular, por sexo.
 *
 * Variáveis (por sexo): PE peso de entrada (kg), PS peso de saída (kg), D dias de cocho, CMS consumo de MS
 * (kg/cab./dia), GMD ganho médio diário (kg PV/cab./dia), GMC ganho de carcaça (kg carcaça/cab./dia), CA conversão
 * alimentar (kg MS/kg PV), EB eficiência biológica (kg MS/@).
 *
 * Precisão (Tarefa 5, revisa o Ruling 6): cada número digitado com d casas vale ± 0,5 × 10^−d; soma e diferença somam as
 * incertezas absolutas, produto e quociente somam as relativas, e a arroba de 15 kg é constante exata. O resultado leva a
 * incerteza e só mostra as casas que ela sustenta (`casasDeExibicao`); passando de meia unidade da casa que o relatório
 * usa para o indicador, é "aproximado".
 *
 * Nunca calculados: rendimento de carcaça (não há peso de carcaça), GMC a partir de pesos (o critério de rendimento é
 * de cada gestão e o relatório não o publica) e todos os custos (o relatório não publica a fórmula do custo por @).
 */
import { campoPorChave } from '../data/campos';
import { casasDecimais, lerNumero } from './numero';

/** Arroba de carcaça, em kg (a unidade da eficiência biológica, kg MS/@). */
export const ARROBA_KG = 15;

export type Calculado = {
  /** Valor da conta (sem arredondar em `calcularDerivados`; `derivadosDoEstado` o entrega arredondado a `casasExibicao`). */
  valor: number;
  /** "R1" a "R10": qual fórmula deu o valor. */
  regra: string;
  /** Chaves dos campos de entrada que a fórmula usou (`grupo.id`). */
  usou: string[];
  /** Meia-largura absoluta da incerteza propagada das casas digitadas (na unidade do indicador). */
  incerteza: number;
  /** A incerteza passa de meia unidade da última casa que o relatório usa para este indicador. */
  aproximado: boolean;
  /** Casas com que o valor é guardado, mostrado e comparado (`casasDeExibicao`). */
  casasExibicao: number;
};

export type RegraId = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7' | 'R8' | 'R9' | 'R10';

/** Como cada fórmula se explica ao produtor, na frase "Calculado pela plataforma: … (<descrição>)". */
export const DESCRICAO_REGRA: Readonly<Record<RegraId, string>> = {
  R1: 'peso de saída − peso de entrada, dividido pelos dias de cocho',
  R2: 'peso de saída − peso de entrada, dividido pelo ganho médio diário (GMD)',
  R3: 'peso de entrada + ganho médio diário (GMD) × dias de cocho',
  R4: 'peso de saída − ganho médio diário (GMD) × dias de cocho',
  R5: 'consumo de matéria seca (CMS) dividido pelo ganho médio diário (GMD)',
  R6: 'conversão alimentar (CA) × ganho médio diário (GMD)',
  R7: 'consumo de matéria seca (CMS) dividido pela conversão alimentar (CA)',
  R8: 'consumo de matéria seca (CMS) × 15 kg por arroba, dividido pelo ganho de carcaça (GMC)',
  R9: 'consumo de matéria seca (CMS) × 15 kg por arroba, dividido pela eficiência biológica (EB)',
  R10: 'eficiência biológica (EB) × ganho de carcaça (GMC), dividido por 15 kg por arroba',
};

export type Variavel = 'pe' | 'ps' | 'd' | 'cms' | 'gmd' | 'gmc' | 'ca' | 'eb';

/** Id do campo (`src/data/campos.ts`) de cada variável. */
export const ID_DO_CAMPO: Readonly<Record<Variavel, string>> = {
  pe: 'peso_entrada',
  ps: 'peso_saida',
  d: 'dias_cocho',
  cms: 'cms',
  gmd: 'gmd',
  gmc: 'gmc',
  ca: 'ca',
  eb: 'eb',
};

/** Um número com a meia-largura da sua incerteza absoluta. */
export interface Par {
  v: number;
  i: number;
}

const constante = (v: number): Par => ({ v, i: 0 });
const soma = (a: Par, b: Par): Par => ({ v: a.v + b.v, i: a.i + b.i });
const diferenca = (a: Par, b: Par): Par => ({ v: a.v - b.v, i: a.i + b.i });
// Produto e quociente: as incertezas relativas se somam (operandos sempre > 0).
const produto = (a: Par, b: Par): Par => {
  const v = a.v * b.v;
  return { v, i: v * (a.i / a.v + b.i / b.v) };
};
const quociente = (a: Par, b: Par): Par => {
  const v = a.v / b.v;
  return { v, i: v * (a.i / a.v + b.i / b.v) };
};

export interface Regra {
  id: RegraId;
  saida: Variavel;
  entradas: readonly Variavel[];
  /** Fórmula sobre os números com incerteza (todos > 0); `null` quando as condições da regra não valem (ex.: PS ≤ PE). */
  calcular: (v: Readonly<Record<Variavel, Par>>) => Par | null;
}

const ARROBA = constante(ARROBA_KG);

// Ordem de aplicação (determinística): R1 … R10. Uma regra só preenche campo ainda vazio, então R7 só entra se R1 não
// pôde calcular o GMD, e R10 só se R6 não pôde calcular o CMS.
export const REGRAS: readonly Regra[] = [
  { id: 'R1', saida: 'gmd', entradas: ['pe', 'ps', 'd'], calcular: (v) => (v.ps.v > v.pe.v ? quociente(diferenca(v.ps, v.pe), v.d) : null) },
  { id: 'R2', saida: 'd', entradas: ['pe', 'ps', 'gmd'], calcular: (v) => (v.ps.v > v.pe.v ? quociente(diferenca(v.ps, v.pe), v.gmd) : null) },
  { id: 'R3', saida: 'ps', entradas: ['pe', 'gmd', 'd'], calcular: (v) => soma(v.pe, produto(v.gmd, v.d)) },
  { id: 'R4', saida: 'pe', entradas: ['ps', 'gmd', 'd'], calcular: (v) => diferenca(v.ps, produto(v.gmd, v.d)) },
  { id: 'R5', saida: 'ca', entradas: ['cms', 'gmd'], calcular: (v) => quociente(v.cms, v.gmd) },
  { id: 'R6', saida: 'cms', entradas: ['ca', 'gmd'], calcular: (v) => produto(v.ca, v.gmd) },
  { id: 'R7', saida: 'gmd', entradas: ['cms', 'ca'], calcular: (v) => quociente(v.cms, v.ca) },
  { id: 'R8', saida: 'eb', entradas: ['cms', 'gmc'], calcular: (v) => quociente(produto(v.cms, ARROBA), v.gmc) },
  { id: 'R9', saida: 'gmc', entradas: ['cms', 'eb'], calcular: (v) => quociente(produto(v.cms, ARROBA), v.eb) },
  { id: 'R10', saida: 'cms', entradas: ['eb', 'gmc'], calcular: (v) => quociente(produto(v.eb, v.gmc), ARROBA) },
];

/** Casas decimais escritas no texto digitado ("380" = 0, "1,16" = 2); aceita vírgula ou ponto, como `lerNumero`. */
export function casasDigitadas(texto: string): number {
  return casasDecimais(texto);
}

/**
 * Casas com que um valor calculado é guardado, mostrado e comparado: `min(casas do indicador + 1, max(0, ceil(−log10(2 ×
 * incerteza))))`. Uma casa a mais que a do relatório é o teto (a comparação com a média precisa de folga); menos casas
 * quando a incerteza propagada não sustenta nem a do relatório. Incerteza zero cai no teto.
 */
export function casasDeExibicao(_valor: number, incerteza: number, casasDoIndicador: number): number {
  const teto = casasDoIndicador + 1;
  if (Number.isNaN(incerteza)) return 0;
  const casas = Math.ceil(-Math.log10(2 * incerteza));
  return Math.min(teto, Math.max(0, casas));
}

/**
 * Arredonda o valor calculado às `casas` de exibição (`casasDeExibicao`), de meio para longe do zero, com folga de 1e-9
 * contra o erro de ponto flutuante (1,45 × 10 = 14,499999999999998 não pode virar 1,4). Esta é a ÚNICA função de
 * arredondamento do calculado: o número que a tela mostra é o mesmo que entra na comparação. Devolve `null` se o
 * resultado for zero, negativo ou não finito.
 */
export function arredondarCalculado(valor: number, casas: number): number | null {
  const fator = 10 ** casas;
  const r = Math.round(valor * fator + 1e-9) / fator;
  return Number.isFinite(r) && r > 0 ? r : null;
}

const MAX_PASSADAS = 3;
const SEXOS = ['machos', 'femeas'] as const;
const FOLGA_RELATIVA = 1e-9;

/** A incerteza passa de meia unidade da última casa que o relatório usa para o indicador (com folga de ponto flutuante). */
export function ehAproximado(incerteza: number, casasDoIndicador: number): boolean {
  return incerteza > 0.5 * 10 ** -casasDoIndicador * (1 + FOLGA_RELATIVA);
}

/** Entrada de `calcularDerivados`: o texto digitado (lê as casas), um número (usa as casas do próprio número) ou vazio. */
export type EntradaDerivada = string | number | null | undefined;

function paraPar(entrada: EntradaDerivada): Par | null {
  let v: number | null;
  let casas: number;
  if (typeof entrada === 'string') {
    v = lerNumero(entrada);
    casas = casasDigitadas(entrada);
  } else if (typeof entrada === 'number' && Number.isFinite(entrada)) {
    v = entrada;
    casas = casasDecimais(String(entrada));
  } else return null;
  if (v === null || !Number.isFinite(v) || v <= 0) return null;
  return { v, i: 0.5 * 10 ** -casas };
}

/**
 * Calcula, por sexo, o que as fórmulas R1 a R10 permitem com os números válidos informados.
 *
 * - `valores`: o que o produtor digitou, por chave `grupo.id` (`machos.gmd`, `femeas.eb`...), como texto (as casas vêm
 *   do texto) ou número; `null`, ausente, ilegível, não finito ou ≤ 0 contam como vazio.
 * - `reservadas`: chaves cujo campo tem texto digitado (mesmo inválido, que chega aqui como `null`): nunca recebem valor
 *   calculado, e o texto inválido também não alimenta fórmula (continua vazio para as outras regras).
 * - Nunca devolve chave que já tenha valor digitado nem chave reservada; descarta resultado ≤ 0 ou não finito;
 *   repete até estabilizar (no máximo 3 passadas); nunca calcula rendimento de carcaça nem custos.
 * - O valor devolvido não é arredondado: quem mostra usa `casasExibicao` com `arredondarCalculado`.
 */
export function calcularDerivados(
  valores: Readonly<Record<string, EntradaDerivada>>,
  reservadas: ReadonlySet<string> = new Set(),
): Record<string, Calculado> {
  const resultado: Record<string, Calculado> = {};
  for (const sexo of SEXOS) {
    const chave = (v: Variavel) => `${sexo}.${ID_DO_CAMPO[v]}`;
    const atual: Partial<Record<Variavel, Par>> = {};
    for (const v of Object.keys(ID_DO_CAMPO) as Variavel[]) {
      const digitado = paraPar(valores[chave(v)]);
      if (digitado !== null) atual[v] = digitado;
    }
    for (let passada = 0; passada < MAX_PASSADAS; passada++) {
      let mudou = false;
      for (const regra of REGRAS) {
        if (atual[regra.saida] !== undefined || reservadas.has(chave(regra.saida))) continue;
        if (!regra.entradas.every((e) => atual[e] !== undefined)) continue;
        const par = regra.calcular(atual as Record<Variavel, Par>);
        if (par === null || !Number.isFinite(par.v) || par.v <= 0 || !Number.isFinite(par.i)) continue;
        atual[regra.saida] = par;
        const casasIndicador = campoPorChave(chave(regra.saida))?.casas ?? 1;
        resultado[chave(regra.saida)] = {
          valor: par.v,
          regra: regra.id,
          usou: regra.entradas.map(chave),
          incerteza: par.i,
          aproximado: ehAproximado(par.i, casasIndicador),
          casasExibicao: casasDeExibicao(par.v, par.i, casasIndicador),
        };
        mudou = true;
      }
      if (!mudou) break;
    }
  }
  return resultado;
}

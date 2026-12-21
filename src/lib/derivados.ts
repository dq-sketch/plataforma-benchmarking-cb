/**
 * Cálculo opcional dos indicadores zootécnicos que têm fórmula segura (decisão do cliente de 2026-12-21).
 * Função pura: recebe só os números válidos que o produtor digitou e devolve o que dá para calcular, por sexo.
 *
 * Variáveis (por sexo): PE peso de entrada (kg), PS peso de saída (kg), D dias de cocho, CMS consumo de MS
 * (kg/cab./dia), GMD ganho médio diário (kg PV/cab./dia), GMC ganho de carcaça (kg carcaça/cab./dia), CA conversão
 * alimentar (kg MS/kg PV), EB eficiência biológica (kg MS/@).
 *
 * Nunca calculados: rendimento de carcaça (não há peso de carcaça), GMC a partir de pesos (o critério de rendimento é
 * de cada gestão e o relatório não o publica) e todos os custos (o relatório não publica a fórmula do custo por @).
 */

/** Arroba de carcaça, em kg (a unidade da eficiência biológica, kg MS/@). */
export const ARROBA_KG = 15;

export type Calculado = {
  valor: number;
  /** "R1" a "R10": qual fórmula deu o valor. */
  regra: string;
  /** Chaves dos campos de entrada que a fórmula usou (`grupo.id`). */
  usou: string[];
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

type Variavel = 'pe' | 'ps' | 'd' | 'cms' | 'gmd' | 'gmc' | 'ca' | 'eb';

/** Id do campo (`src/data/campos.ts`) de cada variável. */
const ID_DO_CAMPO: Readonly<Record<Variavel, string>> = {
  pe: 'peso_entrada',
  ps: 'peso_saida',
  d: 'dias_cocho',
  cms: 'cms',
  gmd: 'gmd',
  gmc: 'gmc',
  ca: 'ca',
  eb: 'eb',
};

interface Regra {
  id: RegraId;
  saida: Variavel;
  entradas: readonly Variavel[];
  /** Fórmula sobre os valores (todos > 0); `null` quando as condições da regra não valem (ex.: PS ≤ PE). */
  calcular: (v: Readonly<Record<Variavel, number>>) => number | null;
}

// Ordem de aplicação (determinística): R1 … R10. Uma regra só preenche campo ainda vazio, então R7 só entra se R1 não
// pôde calcular o GMD, e R10 só se R6 não pôde calcular o CMS.
const REGRAS: readonly Regra[] = [
  { id: 'R1', saida: 'gmd', entradas: ['pe', 'ps', 'd'], calcular: (v) => (v.ps > v.pe ? (v.ps - v.pe) / v.d : null) },
  { id: 'R2', saida: 'd', entradas: ['pe', 'ps', 'gmd'], calcular: (v) => (v.ps > v.pe ? (v.ps - v.pe) / v.gmd : null) },
  { id: 'R3', saida: 'ps', entradas: ['pe', 'gmd', 'd'], calcular: (v) => v.pe + v.gmd * v.d },
  { id: 'R4', saida: 'pe', entradas: ['ps', 'gmd', 'd'], calcular: (v) => v.ps - v.gmd * v.d },
  { id: 'R5', saida: 'ca', entradas: ['cms', 'gmd'], calcular: (v) => v.cms / v.gmd },
  { id: 'R6', saida: 'cms', entradas: ['ca', 'gmd'], calcular: (v) => v.ca * v.gmd },
  { id: 'R7', saida: 'gmd', entradas: ['cms', 'ca'], calcular: (v) => v.cms / v.ca },
  { id: 'R8', saida: 'eb', entradas: ['cms', 'gmc'], calcular: (v) => (v.cms * ARROBA_KG) / v.gmc },
  { id: 'R9', saida: 'gmc', entradas: ['cms', 'eb'], calcular: (v) => (v.cms * ARROBA_KG) / v.eb },
  { id: 'R10', saida: 'cms', entradas: ['eb', 'gmc'], calcular: (v) => (v.eb * v.gmc) / ARROBA_KG },
];

/**
 * Arredonda o valor calculado com UMA CASA A MAIS que a do indicador (1,5866 → 1,59; EB 147,1698 → 147,17), de meio para
 * longe do zero, com folga de 1e-9 contra o erro de ponto flutuante (1,45 × 10 = 14,499999999999998 não pode virar 1,4).
 * Uma casa só (a do relatório) chegava a mudar 3 a 5 pontos percentuais na comparação com a média. Esta é a ÚNICA função
 * de arredondamento do calculado: o número que a tela mostra é o mesmo que entra na comparação. Devolve `null` se o
 * resultado for zero, negativo ou não finito.
 */
export function arredondarCalculado(valor: number, casasDoIndicador: number): number | null {
  const fator = 10 ** (casasDoIndicador + 1);
  const r = Math.round(valor * fator + 1e-9) / fator;
  return Number.isFinite(r) && r > 0 ? r : null;
}

const MAX_PASSADAS = 3;
const SEXOS = ['machos', 'femeas'] as const;

const valido = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

/**
 * Calcula, por sexo, o que as fórmulas R1 a R10 permitem com os números válidos informados.
 *
 * - `valores`: números válidos digitados, por chave `grupo.id` (`machos.gmd`, `femeas.eb`...); `null`, ausente, não
 *   finito ou ≤ 0 contam como vazio.
 * - `reservadas`: chaves cujo campo tem texto digitado (mesmo inválido, que chega aqui como `null`): nunca recebem valor
 *   calculado, e o texto inválido também não alimenta fórmula (continua vazio para as outras regras).
 * - Nunca devolve chave que já tenha valor digitado nem chave reservada; descarta resultado ≤ 0 ou não finito;
 *   repete até estabilizar (no máximo 3 passadas); nunca calcula rendimento de carcaça nem custos.
 */
export function calcularDerivados(
  valores: Readonly<Record<string, number | null | undefined>>,
  reservadas: ReadonlySet<string> = new Set(),
): Record<string, Calculado> {
  const resultado: Record<string, Calculado> = {};
  for (const sexo of SEXOS) {
    const chave = (v: Variavel) => `${sexo}.${ID_DO_CAMPO[v]}`;
    const atual: Partial<Record<Variavel, number>> = {};
    for (const v of Object.keys(ID_DO_CAMPO) as Variavel[]) {
      const digitado = valores[chave(v)];
      if (valido(digitado)) atual[v] = digitado;
    }
    for (let passada = 0; passada < MAX_PASSADAS; passada++) {
      let mudou = false;
      for (const regra of REGRAS) {
        if (atual[regra.saida] !== undefined || reservadas.has(chave(regra.saida))) continue;
        if (!regra.entradas.every((e) => atual[e] !== undefined)) continue;
        const valor = regra.calcular(atual as Record<Variavel, number>);
        if (!valido(valor)) continue;
        atual[regra.saida] = valor;
        resultado[chave(regra.saida)] = { valor, regra: regra.id, usou: regra.entradas.map(chave) };
        mudou = true;
      }
      if (!mudou) break;
    }
  }
  return resultado;
}

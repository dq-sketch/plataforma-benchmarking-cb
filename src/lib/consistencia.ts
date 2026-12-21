/**
 * Conferência de consistência entre GMD, CA e EB (Rulings 8 e 9, decisão E do cliente de 2026-12-21). Biblioteca pura,
 * sem tela: devolve as divergências possíveis e a gravidade de cada uma; a tela filtra e redige o aviso.
 *
 * Alvos fixos por sexo, em cadeia sem ciclos (tabela `ALVOS_CONFERIDOS`, tirada das regras de `derivados.ts`, sem
 * duplicar a conta): GMD = R1 (PE, PS, D), CA = R5 (CMS, GMD), EB = R8 (CMS, GMC). Só confere quando o alvo e todas as
 * entradas estão presentes e válidos. Entram apenas campos com texto digitado em `valores` (as casas digitadas dão a
 * incerteza); `efetivos` traz o valor numérico em uso de cada chave (o digitado ou, quando o produtor aceitar o
 * calculado, esse valor, mas a incerteza continua vindo das casas do texto). Campo sem texto digitado (por exemplo, um
 * calculado que a plataforma preencheu em campo vazio) fica fora da conferência. Custos, rendimento de carcaça e GMC
 * nunca são conferidos.
 */
import { campoPorChave } from '../data/campos';
import {
  ID_DO_CAMPO,
  REGRAS,
  arredondarCalculado,
  casasDeExibicao,
  casasDigitadas,
  ehAproximado,
  type Par,
  type Variavel,
} from './derivados';
import { lerNumero } from './numero';

/**
 * Parâmetro de produto (Ruling 9): acima desta diferença relativa ao calculado, e fora da tolerância da incerteza, a
 * divergência é "relevante" (aviso consolidado). 2% é a ordem de grandeza da variação normal de pesagem, jejum, período
 * de apuração e critério de cada gestão. Pendente de confirmação do cliente: muda-se aqui, num só lugar.
 */
export const LIMIAR_RELEVANCIA = 0.02;

export type Gravidade = 'silencio' | 'discreta' | 'relevante';

export interface Divergencia {
  /** Chave do alvo, ex.: "machos.gmd". */
  chave: string;
  regra: 'R1' | 'R5' | 'R8';
  sexo: 'machos' | 'femeas';
  nome: string;
  unidade: string;
  /** Valor em uso do alvo (o digitado, ou o que o produtor aceitou no lugar dele). */
  informado: number;
  /** Valor da conta, sem arredondar. */
  calculado: number;
  /** O calculado arredondado às casas que a incerteza sustenta (`casasExibicao`). */
  calculadoExibicao: number;
  casasExibicao: number;
  /** Relativa: informado / calculado − 1 (sinal em número; o U+2212 é coisa do texto exibido). */
  diferenca: number;
  /** Meia-largura da incerteza propagada das casas digitadas nas entradas, na unidade do indicador (só do cálculo). */
  incerteza: number;
  aproximado: boolean;
  gravidade: Gravidade;
  /** Fórmula em português (`FORMULAS`). */
  formula: string;
  entradas: { chave: string; nome: string; valor: number; unidade: string }[];
  /** Texto digitado e valor em uso do alvo e das entradas; se mudar, a decisão do produtor deixa de valer (Rulings 10 e 13). */
  assinatura: string;
}

export const FORMULAS: Readonly<Record<'R1' | 'R5' | 'R8', string>> = {
  R1: '(peso de saída − peso de entrada) ÷ dias de cocho',
  R5: 'consumo de matéria seca ÷ ganho médio diário',
  R8: 'consumo de matéria seca × 15 ÷ ganho de carcaça (arroba = 15 kg de carcaça)',
};

type RegraConferida = keyof typeof FORMULAS;

/** Os três alvos, na ordem de verificação. Entradas e fórmula vêm de `REGRAS` (derivados.ts). */
export const ALVOS_CONFERIDOS: readonly { regra: RegraConferida; alvo: Variavel; entradas: readonly Variavel[] }[] = (
  ['R1', 'R5', 'R8'] as const
).map((id) => {
  const r = REGRAS.find((x) => x.id === id)!;
  return { regra: id, alvo: r.saida, entradas: r.entradas };
});

const SEXOS = ['machos', 'femeas'] as const;
const FOLGA_RELATIVA = 1e-9;

/**
 * Texto digitado das chaves, em ordem fixa; chave ausente e chave vazia dão o mesmo texto (vazio ≠ "0"). Com `efetivos`
 * (Ruling 13), cada chave leva também o valor numérico em uso: aceitar o GMD calculado não muda o texto do GMD, mas muda
 * o GMD contra o qual o CA é conferido, e uma decisão antiga sobre o CA não pode continuar vigente.
 */
export function assinaturaDe(
  valores: Readonly<Record<string, string>>,
  chaves: string[],
  efetivos?: Readonly<Record<string, number | null>>,
): string {
  return chaves
    .map((k) => {
      const texto = `${k}=${(valores[k] ?? '').trim()}`;
      if (!efetivos) return texto;
      const v = efetivos[k];
      return `${texto}@${typeof v === 'number' && Number.isFinite(v) ? v : ''}`;
    })
    .join('|');
}

/** Valor numérico em uso de uma chave com texto digitado legível; `null` se faltar, for inválido ou ≤ 0. */
function valorEmUso(
  chave: string,
  valores: Readonly<Record<string, string>>,
  efetivos: Readonly<Record<string, number | null>>,
): number | null {
  const texto = valores[chave];
  if (texto === undefined || lerNumero(texto) === null) return null;
  const v = efetivos[chave];
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;
}

export function conferirConsistencia(
  valores: Readonly<Record<string, string>>,
  efetivos: Readonly<Record<string, number | null>>,
): Divergencia[] {
  const saida: Divergencia[] = [];
  for (const sexo of SEXOS) {
    const chaveDe = (v: Variavel) => `${sexo}.${ID_DO_CAMPO[v]}`;
    for (const { regra, alvo, entradas } of ALVOS_CONFERIDOS) {
      const informado = valorEmUso(chaveDe(alvo), valores, efetivos);
      if (informado === null) continue;
      const pares: Partial<Record<Variavel, Par>> = {};
      let completo = true;
      for (const e of entradas) {
        const v = valorEmUso(chaveDe(e), valores, efetivos);
        if (v === null) {
          completo = false;
          break;
        }
        pares[e] = { v, i: 0.5 * 10 ** -casasDigitadas(valores[chaveDe(e)]) };
      }
      if (!completo) continue;
      const par = REGRAS.find((r) => r.id === regra)!.calcular(pares as Record<Variavel, Par>);
      if (par === null || !Number.isFinite(par.v) || par.v <= 0 || !Number.isFinite(par.i)) continue;

      const campo = campoPorChave(chaveDe(alvo))!;
      const casasExibicao = casasDeExibicao(par.v, par.i, campo.casas);
      const dif = Math.abs(informado - par.v);
      const tolerancia = par.i + 0.5 * 10 ** -casasDigitadas(valores[chaveDe(alvo)]);
      let gravidade: Gravidade;
      if (dif <= tolerancia * (1 + FOLGA_RELATIVA)) gravidade = 'silencio';
      else if (dif <= LIMIAR_RELEVANCIA * par.v * (1 + FOLGA_RELATIVA)) gravidade = 'discreta';
      else gravidade = 'relevante';

      saida.push({
        chave: chaveDe(alvo),
        regra,
        sexo,
        nome: campo.nome,
        unidade: campo.unidade,
        informado,
        calculado: par.v,
        calculadoExibicao: arredondarCalculado(par.v, casasExibicao) ?? par.v,
        casasExibicao,
        diferenca: informado / par.v - 1,
        incerteza: par.i,
        aproximado: ehAproximado(par.i, campo.casas),
        gravidade,
        formula: FORMULAS[regra],
        entradas: entradas.map((e) => {
          const c = campoPorChave(chaveDe(e))!;
          return { chave: c.chave, nome: c.nome, valor: pares[e]!.v, unidade: c.unidade };
        }),
        assinatura: assinaturaDe(valores, [chaveDe(alvo), ...entradas.map(chaveDe)], efetivos),
      });
    }
  }
  return saida;
}

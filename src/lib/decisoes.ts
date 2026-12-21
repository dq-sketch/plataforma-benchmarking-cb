/**
 * Decisões do produtor sobre as divergências da conferência de consistência (Rulings 10 e 13, decisão E do cliente de
 * 2026-12-21). Biblioteca pura, sem tela. Nada aqui altera o texto digitado: a decisão "usar o calculado" só troca o
 * valor em uso (`valorEfetivo`), guardando o original, a fórmula e a assinatura; "manter" só silencia o aviso.
 *
 * Cadeia sem ciclo (Ruling 13): os alvos são conferidos na ordem R1 (GMD), R5 (CA), R8 (EB). O valor em uso do GMD
 * depende só da decisão sobre o GMD, que depende do texto de PE, PS e D; o CA é então conferido contra o GMD em uso, e a
 * assinatura do CA inclui esse valor. Aceitar o GMD calculado invalida, portanto, uma decisão antiga sobre o CA.
 */
import { CAMPOS, campoPorChave } from '../data/campos';
import type { EstadoPagina } from '../state/pagina';
import { ALVOS_CONFERIDOS, conferirConsistencia, type Divergencia } from './consistencia';
import { ID_DO_CAMPO } from './derivados';
import { validarEntrada } from './validacao';

export type TipoDecisao = 'usar_calculado' | 'manter';
export type RegraDecisao = 'R1' | 'R5' | 'R8';

export interface Decisao {
  decisao: TipoDecisao;
  /** Assinatura da divergência no momento da decisão; se mudar, a decisão deixa de valer. */
  assinatura: string;
  /** Texto digitado do alvo no momento da decisão (nunca é apagado de `valores`). */
  original: string;
  /** Número calculado que passa a valer quando `decisao` é `usar_calculado`. */
  calculado: number;
  regra: RegraDecisao;
  formula: string;
}

/** O que a decisão lê do estado (sem importar o reducer: evita ciclo entre módulos). */
type EstadoDecisoes = Pick<EstadoPagina, 'valores' | 'decisoes' | 'calcularAuto'>;

const SEXOS = ['machos', 'femeas'] as const;
const ORDEM_REGRAS: readonly RegraDecisao[] = ['R1', 'R5', 'R8'];

/** Chave de cada alvo conferido para a regra que o confere (`machos.gmd` → R1 ...). */
const REGRA_DA_CHAVE: Readonly<Record<string, RegraDecisao>> = Object.fromEntries(
  SEXOS.flatMap((sexo) => ALVOS_CONFERIDOS.map((a) => [`${sexo}.${ID_DO_CAMPO[a.alvo]}`, a.regra] as const)),
);

export function ehChaveDeAlvo(chave: string): boolean {
  return Object.hasOwn(REGRA_DA_CHAVE, chave);
}

export function ehDecisaoValida(chave: string, x: unknown): x is Decisao {
  if (!ehChaveDeAlvo(chave) || typeof x !== 'object' || x === null || Array.isArray(x)) return false;
  const d = x as Record<string, unknown>;
  return (
    (d.decisao === 'usar_calculado' || d.decisao === 'manter') &&
    typeof d.assinatura === 'string' &&
    typeof d.original === 'string' &&
    typeof d.calculado === 'number' &&
    Number.isFinite(d.calculado) &&
    d.calculado > 0 &&
    d.regra === REGRA_DA_CHAVE[chave] &&
    typeof d.formula === 'string'
  );
}

/** Lê `decisoes` de um estado guardado: descarta, sem lançar, tudo o que estiver malformado. */
export function sanearDecisoes(bruto: unknown): Record<string, Decisao> {
  const saida: Record<string, Decisao> = {};
  if (typeof bruto !== 'object' || bruto === null || Array.isArray(bruto)) return saida;
  const b = bruto as Record<string, unknown>;
  for (const chave of Object.keys(REGRA_DA_CHAVE)) {
    if (!Object.hasOwn(b, chave) || !ehDecisaoValida(chave, b[chave])) continue;
    const { decisao, assinatura, original, calculado, regra, formula } = b[chave] as Decisao;
    saida[chave] = { decisao, assinatura, original, calculado, regra, formula };
  }
  return saida;
}

/**
 * Monta a decisão a partir da divergência que o produtor viu. Guarda o calculado arredondado às casas que a incerteza
 * sustenta (`calculadoExibicao`), o mesmo número que a tela mostra, e o texto digitado do alvo como original.
 */
export function criarDecisao(d: Divergencia, decisao: TipoDecisao, valores: Readonly<Record<string, string>>): Decisao {
  return {
    decisao,
    assinatura: d.assinatura,
    original: (valores[d.chave] ?? '').trim(),
    calculado: d.calculadoExibicao,
    regra: d.regra,
    formula: d.formula,
  };
}

/** A decisão só vale se a assinatura atual da divergência é a mesma de quando foi tomada. */
export function decisaoVigente(estado: Pick<EstadoPagina, 'decisoes'>, chave: string, assinaturaAtual: string): Decisao | null {
  if (!Object.hasOwn(estado.decisoes, chave)) return null;
  const d = estado.decisoes[chave];
  return d.assinatura === assinaturaAtual ? d : null;
}

function numerosDigitados(valores: Readonly<Record<string, string>>): Record<string, number | null> {
  const saida: Record<string, number | null> = {};
  for (const campo of CAMPOS) {
    if (!Object.hasOwn(valores, campo.chave)) continue;
    const r = validarEntrada(valores[campo.chave], campo.id);
    saida[campo.chave] = r.estado === 'ok' ? r.valor : null;
  }
  return saida;
}

export interface Conferencia {
  /** Todas as divergências (de qualquer gravidade), por sexo e na ordem GMD, CA, EB. */
  divergencias: Divergencia[];
  /** Alvos cujo valor em uso é o calculado aceito pelo produtor (decisão `usar_calculado` vigente). */
  aceitos: Record<string, { decisao: Decisao; divergencia: Divergencia }>;
}

/**
 * Confere a cadeia R1 → R5 → R8 usando os valores em uso, passo a passo: o valor aceito de um alvo entra como entrada na
 * conferência do próximo. Só roda com a caixa de cálculo ligada (Ruling 7); desligada, nada é conferido nem aceito.
 */
export function resolverConferencia(estado: EstadoDecisoes): Conferencia {
  const vazio: Conferencia = { divergencias: [], aceitos: {} };
  if (!estado.calcularAuto) return vazio;
  let efetivos = numerosDigitados(estado.valores);
  const divergencias: Divergencia[] = [];
  const aceitos: Conferencia['aceitos'] = {};
  for (const regra of ORDEM_REGRAS) {
    const proximos = { ...efetivos };
    for (const d of conferirConsistencia(estado.valores, efetivos)) {
      if (d.regra !== regra) continue;
      divergencias.push(d);
      const dec = decisaoVigente(estado, d.chave, d.assinatura);
      if (dec?.decisao === 'usar_calculado') {
        proximos[d.chave] = dec.calculado;
        aceitos[d.chave] = { decisao: dec, divergencia: d };
      }
    }
    efetivos = proximos;
  }
  const posicao = (d: Divergencia) => SEXOS.indexOf(d.sexo) * ORDEM_REGRAS.length + ORDEM_REGRAS.indexOf(d.regra);
  divergencias.sort((a, b) => posicao(a) - posicao(b));
  return { divergencias, aceitos };
}

/** Divergências relevantes sem decisão vigente (as que o aviso consolidado mostra). Vazio com a caixa desligada. */
export function divergenciasPendentes(estado: EstadoDecisoes, conferencia: Conferencia = resolverConferencia(estado)): Divergencia[] {
  return conferencia.divergencias.filter(
    (d) => d.gravidade === 'relevante' && decisaoVigente(estado, d.chave, d.assinatura) === null,
  );
}

/**
 * Valor em uso de um campo digitado: o calculado aceito (decisão vigente) ou o que o produtor digitou. `null` sem texto
 * válido. O calculado automático em campo vazio não entra aqui (vem de `derivadosDoEstado`).
 */
export function valorEfetivo(
  estado: EstadoDecisoes,
  chave: string,
  conferencia: Conferencia = resolverConferencia(estado),
): { valor: number; origem: 'aceito' | 'digitado' } | null {
  const campo = campoPorChave(chave);
  if (!campo || !Object.hasOwn(estado.valores, chave)) return null;
  const r = validarEntrada(estado.valores[chave], campo.id);
  if (r.estado !== 'ok') return null;
  if (Object.hasOwn(conferencia.aceitos, chave)) return { valor: conferencia.aceitos[chave].decisao.calculado, origem: 'aceito' };
  return { valor: r.valor, origem: 'digitado' };
}

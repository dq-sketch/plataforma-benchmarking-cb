import { CAMPOS, campoPorChave } from '../data/campos';
import { UFS } from '../data/indicadores';
import { arredondarCalculado, calcularDerivados, type Calculado } from '../lib/derivados';
import { ehDecisaoValida, sanearDecisoes, type Decisao } from '../lib/decisoes';
import { validarEntrada } from '../lib/validacao';

export const CHAVE_ARMAZENAMENTO = 'confina-benchmarking-2026-pagina';

export type Depreciacao = 'sim' | 'nao' | 'nao_sei';

export interface EstadoPagina {
  /** Siglas dos estados em destaque, sempre na ordem de UFS e sem repetição. */
  ufs: string[];
  depreciacao: Depreciacao | null;
  // Texto exatamente como digitado, por chave "grupo.id". Campo vazio = chave ausente (nunca '' nem 0).
  valores: Record<string, string>;
  /**
   * Caixa "calcular automaticamente os indicadores possíveis" (desmarcada por padrão). É só o interruptor: o que se
   * calcula nunca vira texto de campo nem é guardado; sai sempre de `derivadosDoEstado`.
   */
  calcularAuto: boolean;
  /**
   * Decisões do produtor sobre divergências da conferência (por chave do alvo: GMD, CA ou EB de cada sexo). Nunca alteram
   * `valores`: guardam o original, o calculado e a assinatura (ver `lib/decisoes.ts`).
   */
  decisoes: Record<string, Decisao>;
}

export type Acao =
  | { tipo: 'alternarUf'; uf: string }
  | { tipo: 'definirValor'; chave: string; texto: string }
  | { tipo: 'definirDepreciacao'; valor: Depreciacao | null }
  | { tipo: 'definirCalculoAuto'; ligado: boolean }
  | { tipo: 'decidir'; chave: string; decisao: Decisao }
  | { tipo: 'desfazerDecisao'; chave: string }
  | { tipo: 'decidirVarias'; itens: Array<{ chave: string; decisao: Decisao }> }
  | { tipo: 'limpar' };

const DEPRECIACOES: Depreciacao[] = ['sim', 'nao', 'nao_sei'];

// Sempre um objeto novo: nenhum resultado compartilha referências mutáveis com outro.
function estadoInicial(): EstadoPagina {
  return { ufs: [], depreciacao: null, valores: {}, calcularAuto: false, decisoes: {} };
}

export const ESTADO_INICIAL: EstadoPagina = estadoInicial();

function ufsEmOrdem(escolhidas: ReadonlySet<string>): string[] {
  return UFS.map((u) => u.sigla).filter((s) => escolhidas.has(s));
}

export function reduzir(e: EstadoPagina, a: Acao): EstadoPagina {
  switch (a.tipo) {
    case 'alternarUf': {
      if (!UFS.some((u) => u.sigla === a.uf)) return e;
      const escolhidas = new Set(e.ufs);
      if (escolhidas.has(a.uf)) escolhidas.delete(a.uf);
      else escolhidas.add(a.uf);
      return { ...e, ufs: ufsEmOrdem(escolhidas) };
    }
    case 'definirValor': {
      if (!campoPorChave(a.chave)) return e;
      const valores = { ...e.valores };
      if (a.texto === '') delete valores[a.chave];
      else valores[a.chave] = a.texto;
      return { ...e, valores };
    }
    case 'definirDepreciacao':
      return { ...e, depreciacao: a.valor };
    case 'definirCalculoAuto':
      return { ...e, calcularAuto: a.ligado };
    case 'decidir':
      return ehDecisaoValida(a.chave, a.decisao) ? { ...e, decisoes: { ...e.decisoes, [a.chave]: { ...a.decisao } } } : e;
    case 'desfazerDecisao': {
      if (!Object.hasOwn(e.decisoes, a.chave)) return e;
      const decisoes = { ...e.decisoes };
      delete decisoes[a.chave];
      return { ...e, decisoes };
    }
    case 'decidirVarias': {
      const validos = a.itens.filter((i) => ehDecisaoValida(i.chave, i.decisao));
      if (validos.length === 0) return e;
      const decisoes = { ...e.decisoes };
      for (const i of validos) decisoes[i.chave] = { ...i.decisao };
      return { ...e, decisoes };
    }
    case 'limpar':
      return estadoInicial();
  }
}

/**
 * Número que o produtor digitou, só se válido: campo vazio, não numérico, ≤ 0 e
 * rendimento de carcaça > 100% viram null. Valor fora da faixa observada é aceito.
 */
export function valorNumerico(e: EstadoPagina, chave: string): number | null {
  const campo = campoPorChave(chave);
  if (!campo) return null;
  const texto = Object.hasOwn(e.valores, chave) ? e.valores[chave] : undefined;
  if (typeof texto !== 'string') return null;
  const r = validarEntrada(texto, campo.id);
  return r.estado === 'ok' ? r.valor : null;
}

/**
 * O que a plataforma calcula a partir dos números válidos digitados (`calcularDerivados`), por chave `grupo.id`, só com a
 * caixa marcada. Nunca inclui campo em que o produtor digitou algo (nem texto inválido) e nunca é gravado como texto.
 * As contas usam os números sem arredondar e propagam a incerteza das casas digitadas (as casas vêm do texto). O valor
 * devolvido é arredondado a `casasExibicao` (`casasDeExibicao`: nunca mais precisão que a dos dados de origem), e é também
 * o que aparece na tela e o que entra na comparação com a amostra. `aproximado` marca o que passou de meia unidade da
 * casa do relatório. Se arredondar para zero, não aparece. Campo só com espaços conta como vazio.
 */
export function derivadosDoEstado(e: EstadoPagina): Record<string, Calculado> {
  if (!e.calcularAuto) return {};
  const entradas: Record<string, string | null> = {};
  for (const chave of Object.keys(e.valores)) entradas[chave] = valorNumerico(e, chave) === null ? null : e.valores[chave];
  const ocupadas = Object.keys(e.valores).filter((chave) => e.valores[chave].trim() !== '');
  const brutos = calcularDerivados(entradas, new Set(ocupadas));
  const resultado: Record<string, Calculado> = {};
  for (const [chave, c] of Object.entries(brutos)) {
    const valor = arredondarCalculado(c.valor, c.casasExibicao);
    if (valor !== null) resultado[chave] = { ...c, valor };
  }
  return resultado;
}

export function salvarEstado(storage: Pick<Storage, 'setItem'>, e: EstadoPagina): void {
  try {
    storage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(e));
  } catch {
    // Cota cheia ou modo privado: o aplicativo segue funcionando só com a memória.
  }
}

function ehObjeto(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function sanear(bruto: unknown): EstadoPagina {
  // Estado de formato antigo (sem `ufs` em lista) ou qualquer outra forma: abre vazio.
  if (!ehObjeto(bruto) || !Array.isArray(bruto.ufs) || !ehObjeto(bruto.valores)) {
    return estadoInicial();
  }
  const valoresBrutos = bruto.valores;
  const valores: Record<string, string> = {};
  for (const campo of CAMPOS) {
    if (!Object.hasOwn(valoresBrutos, campo.chave)) continue;
    const texto = valoresBrutos[campo.chave];
    if (typeof texto === 'string' && texto !== '') valores[campo.chave] = texto;
  }
  const depreciacao = DEPRECIACOES.find((d) => d === bruto.depreciacao) ?? null;
  const calcularAuto = bruto.calcularAuto === true;
  const decisoes = sanearDecisoes(bruto.decisoes);
  return { ufs: ufsEmOrdem(new Set(bruto.ufs as unknown[] as string[])), depreciacao, valores, calcularAuto, decisoes };
}

export function carregarEstado(storage: Pick<Storage, 'getItem'>): EstadoPagina {
  try {
    const texto = storage.getItem(CHAVE_ARMAZENAMENTO);
    if (texto === null) return estadoInicial();
    return sanear(JSON.parse(texto));
  } catch {
    return estadoInicial();
  }
}

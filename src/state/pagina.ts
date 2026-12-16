import { CAMPOS, campoPorChave } from '../data/campos';
import { UFS, indicadorPorId } from '../data/indicadores';
import type { IndicadorId } from '../data/tipos';
import { lerNumero } from '../lib/numero';
import { validarEntrada } from '../lib/validacao';

export const CHAVE_ARMAZENAMENTO = 'confina-benchmarking-2026-pagina';

export type Depreciacao = 'sim' | 'nao' | 'nao_sei';

export interface EstadoPagina {
  /** Siglas dos estados em destaque, sempre na ordem de UFS e sem repetição. */
  ufs: string[];
  depreciacao: Depreciacao | null;
  // Texto exatamente como digitado, por chave "grupo.id". Campo vazio = chave ausente (nunca '' nem 0).
  valores: Record<string, string>;
}

export type Acao =
  | { tipo: 'alternarUf'; uf: string }
  | { tipo: 'definirValor'; chave: string; texto: string }
  | { tipo: 'definirDepreciacao'; valor: Depreciacao | null }
  | { tipo: 'limpar' };

const DEPRECIACOES: Depreciacao[] = ['sim', 'nao', 'nao_sei'];

// Sempre um objeto novo: nenhum resultado compartilha referências mutáveis com outro.
function estadoInicial(): EstadoPagina {
  return { ufs: [], depreciacao: null, valores: {} };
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
  if (campo.grupo === 'extras') {
    const valor = lerNumero(texto.trim());
    return valor !== null && valor > 0 ? valor : null;
  }
  const r = validarEntrada(texto, indicadorPorId(campo.id as IndicadorId), null);
  return r.estado === 'ok' ? r.valor : null;
}

export function numeroPreenchidos(e: EstadoPagina): number {
  return CAMPOS.filter((c) => valorNumerico(e, c.chave) !== null).length;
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
  return { ufs: ufsEmOrdem(new Set(bruto.ufs as unknown[] as string[])), depreciacao, valores };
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

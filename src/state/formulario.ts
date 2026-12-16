import {
  INDICADORES_CUSTOS,
  INDICADORES_ZOOTECNICOS,
  UFS,
  indicadorPorId,
} from '../data/indicadores';
import type { Grupo, IndicadorId } from '../data/tipos';
import { validarEntrada } from '../lib/validacao';

export const CHAVE_ARMAZENAMENTO = 'confina-benchmarking-2026';

export type Etapa = 1 | 2 | 3 | 4 | 5;
export type Depreciacao = 'sim' | 'nao' | 'nao_sei';

export interface EstadoFormulario {
  etapa: Etapa;
  categorias: { machos: boolean; femeas: boolean };
  uf: string | null;
  depreciacao: Depreciacao | null;
  // Texto exatamente como digitado. Campo vazio = chave ausente (nunca '' nem 0).
  valores: Record<Grupo, Partial<Record<IndicadorId, string>>>;
}

export type Acao =
  | { tipo: 'definirCategorias'; machos: boolean; femeas: boolean }
  | { tipo: 'definirUf'; uf: string | null }
  | { tipo: 'definirDepreciacao'; valor: Depreciacao | null }
  | { tipo: 'definirValor'; grupo: Grupo; id: IndicadorId; texto: string }
  | { tipo: 'irParaEtapa'; etapa: Etapa }
  | { tipo: 'limpar' };

export interface Preenchido {
  grupo: Grupo;
  id: IndicadorId;
  valor: number;
}

const GRUPOS: Grupo[] = ['machos', 'femeas', 'custos'];
const DEPRECIACOES: Depreciacao[] = ['sim', 'nao', 'nao_sei'];

// Ids válidos por grupo, na ordem de INDICADORES.
const IDS_DO_GRUPO: Record<Grupo, IndicadorId[]> = {
  machos: INDICADORES_ZOOTECNICOS.map((i) => i.id),
  femeas: INDICADORES_ZOOTECNICOS.map((i) => i.id),
  custos: INDICADORES_CUSTOS.map((i) => i.id),
};

// Sempre um objeto novo: nenhum resultado compartilha referências mutáveis com outro.
function estadoInicial(): EstadoFormulario {
  return {
    etapa: 1,
    categorias: { machos: false, femeas: false },
    uf: null,
    depreciacao: null,
    valores: { machos: {}, femeas: {}, custos: {} },
  };
}

export const ESTADO_INICIAL: EstadoFormulario = estadoInicial();

function grupoAtivo(e: EstadoFormulario, grupo: Grupo): boolean {
  return grupo === 'custos' || e.categorias[grupo];
}

export function indicadoresPreenchidos(e: EstadoFormulario): Preenchido[] {
  const lista: Preenchido[] = [];
  for (const grupo of GRUPOS) {
    if (!grupoAtivo(e, grupo)) continue;
    for (const id of IDS_DO_GRUPO[grupo]) {
      const texto = e.valores[grupo][id];
      if (texto === undefined) continue;
      const r = validarEntrada(texto, indicadorPorId(id), null);
      if (r.estado === 'ok') lista.push({ grupo, id, valor: r.valor });
    }
  }
  return lista;
}

export function contagem(e: EstadoFormulario): { preenchidos: number; total: number } {
  const categorias = (e.categorias.machos ? 1 : 0) + (e.categorias.femeas ? 1 : 0);
  return {
    preenchidos: indicadoresPreenchidos(e).length,
    total: categorias * INDICADORES_ZOOTECNICOS.length + INDICADORES_CUSTOS.length,
  };
}

function temCategoria(e: EstadoFormulario): boolean {
  return e.categorias.machos || e.categorias.femeas;
}

// Mantém a regra das etapas depois de qualquer mudança nos dados:
// etapa >= 2 exige categoria; etapa >= 3 exige ao menos um valor válido.
function ajustarEtapa(e: EstadoFormulario): EstadoFormulario {
  if (e.etapa >= 2 && !temCategoria(e)) return { ...e, etapa: 1 };
  if (e.etapa >= 3 && contagem(e).preenchidos < 1) return { ...e, etapa: 2 };
  return e;
}

export function reduzir(e: EstadoFormulario, a: Acao): EstadoFormulario {
  switch (a.tipo) {
    case 'definirCategorias':
      return ajustarEtapa({ ...e, categorias: { machos: a.machos, femeas: a.femeas } });
    case 'definirUf':
      return { ...e, uf: a.uf };
    case 'definirDepreciacao':
      return { ...e, depreciacao: a.valor };
    case 'definirValor': {
      if (!IDS_DO_GRUPO[a.grupo].includes(a.id)) return e;
      const grupo = { ...e.valores[a.grupo] };
      if (a.texto === '') delete grupo[a.id];
      else grupo[a.id] = a.texto;
      return ajustarEtapa({ ...e, valores: { ...e.valores, [a.grupo]: grupo } });
    }
    case 'irParaEtapa': {
      if (a.etapa >= 2 && !temCategoria(e)) return e;
      if (a.etapa >= 3 && contagem(e).preenchidos < 1) return e;
      return { ...e, etapa: a.etapa };
    }
    case 'limpar':
      return estadoInicial();
  }
}

export function salvarEstado(storage: Pick<Storage, 'setItem'>, e: EstadoFormulario): void {
  try {
    storage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(e));
  } catch {
    // Cota cheia ou modo privado: o aplicativo segue funcionando só com a memória.
  }
}

function ehObjeto(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function lerValores(bruto: unknown, grupo: Grupo): Partial<Record<IndicadorId, string>> | null {
  if (!ehObjeto(bruto)) return null;
  const limpo: Partial<Record<IndicadorId, string>> = {};
  for (const id of IDS_DO_GRUPO[grupo]) {
    const texto = bruto[id];
    if (typeof texto === 'string' && texto !== '') limpo[id] = texto;
  }
  return limpo;
}

function sanear(bruto: unknown): EstadoFormulario {
  if (!ehObjeto(bruto)) return estadoInicial();
  const { etapa, categorias, uf, depreciacao, valores } = bruto;

  if (!Number.isInteger(etapa) || (etapa as number) < 1 || (etapa as number) > 5) {
    return estadoInicial();
  }
  if (
    !ehObjeto(categorias) ||
    typeof categorias.machos !== 'boolean' ||
    typeof categorias.femeas !== 'boolean'
  ) {
    return estadoInicial();
  }
  if (uf !== null && typeof uf !== 'string') return estadoInicial();
  if (depreciacao !== null && !DEPRECIACOES.includes(depreciacao as Depreciacao)) {
    return estadoInicial();
  }
  if (!ehObjeto(valores)) return estadoInicial();
  const machos = lerValores(valores.machos, 'machos');
  const femeas = lerValores(valores.femeas, 'femeas');
  const custos = lerValores(valores.custos, 'custos');
  if (!machos || !femeas || !custos) return estadoInicial();

  const ufValida = typeof uf === 'string' && (uf === 'OUTRO' || UFS.some((u) => u.sigla === uf));
  const estado: EstadoFormulario = {
    etapa: etapa as Etapa,
    categorias: { machos: categorias.machos, femeas: categorias.femeas },
    uf: ufValida ? uf : null,
    depreciacao: depreciacao as Depreciacao | null,
    valores: { machos, femeas, custos },
  };
  if (estado.etapa >= 2 && !temCategoria(estado)) return estadoInicial();
  return ajustarEtapa(estado);
}

export function carregarEstado(storage: Pick<Storage, 'getItem'>): EstadoFormulario {
  try {
    const texto = storage.getItem(CHAVE_ARMAZENAMENTO);
    if (texto === null) return estadoInicial();
    return sanear(JSON.parse(texto));
  } catch {
    return estadoInicial();
  }
}

import { formatarNumero } from '../lib/formato';
import { AMOSTRA_2026 } from './amostra';
import { base2026 } from './base';
import { indicadorPorId } from './indicadores';
import type { IndicadorId } from './tipos';

export interface Destaque {
  id: string;
  valor: string; // já formatado em pt-BR, sem unidade
  unidade: string;
  legenda: string;
  origem: string; // "Tabela 1" | "Tabela 20" | "Tabela 29"
}

// Média da amostra: machos para os indicadores técnicos; referência única para custos.
function media(grupo: 'machos' | 'unica', id: IndicadorId): { valor: string; unidade: string } {
  const ind = indicadorPorId(id);
  const m = base2026.amostra[grupo][id]?.media;
  if (m == null) throw new Error(`Sem média na base para ${id}`);
  return { valor: formatarNumero(m, ind.casas), unidade: ind.unidade };
}

const gmd = media('machos', 'gmd');
const eb = media('machos', 'eb');
const rc = media('machos', 'rc');
const arroba = media('unica', 'custo_arroba');
const diaria = media('unica', 'diaria');

export const DESTAQUES: readonly Destaque[] = [
  {
    id: 'amostra',
    valor: formatarNumero(AMOSTRA_2026.propriedades, 0),
    unidade: '',
    legenda: `propriedades em ${AMOSTRA_2026.estados} estados`,
    origem: 'Tabela 1',
  },
  { id: 'gmd', ...gmd, legenda: 'ganho médio diário dos machos', origem: 'Tabela 20' },
  {
    id: 'eficiencia_biologica',
    ...eb,
    legenda: 'eficiência biológica dos machos',
    origem: 'Tabela 20',
  },
  { id: 'rendimento', ...rc, legenda: 'rendimento de carcaça dos machos', origem: 'Tabela 20' },
  { id: 'custo_arroba', ...arroba, legenda: 'custo por arroba produzida (nutricional + operacional)', origem: 'Tabela 29' },
  { id: 'diaria', ...diaria, legenda: 'diária média por cabeça por dia', origem: 'Tabela 29' },
];

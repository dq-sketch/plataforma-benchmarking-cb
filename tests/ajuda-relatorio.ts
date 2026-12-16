import { readFileSync } from 'node:fs';
import type { IndicadorId } from '../src/data/tipos';

const MD = readFileSync('docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md', 'utf8').split('\n');

/** Linhas de dados de uma tabela do relatório oficial (3.6), pelo início da legenda ("Tabela 20", "Figura 60"), com os números como impressos. */
export function tabelaDoRelatorio(legenda: string): string[][] {
  const i = MD.findIndex((l) => l.startsWith(`**${legenda}.`));
  if (i < 0) throw new Error(`Relatório sem "${legenda}"`);
  let k = i + 1;
  while (!MD[k].startsWith('|')) k++;
  const linhas: string[][] = [];
  for (; k < MD.length && MD[k].startsWith('|'); k++) {
    linhas.push(
      MD[k]
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.replace(/\*\*/g, '').trim()),
    );
  }
  return linhas.slice(2); // cabeçalho e separador ficam de fora
}

/** Casas decimais de um número impresso ("107,9" → 1, "380" → 0). */
export const casasImpressas = (texto: string): number => (texto.includes(',') ? texto.split(',')[1].length : 0);

/** Indicador de uma linha das Tabelas 18 a 21 e 29 pelo nome impresso (o relatório escreve "GCM" nas Tabelas 20 e 21 para o GMC). */
export function idDaLinha(rotulo: string): IndicadorId | null {
  const mapa: [RegExp, IndicadorId][] = [
    [/^Peso de entrada/, 'peso_entrada'],
    [/^Peso de saída/, 'peso_saida'],
    [/^Dias de cocho/, 'dias_cocho'],
    [/^Consumo de MS/, 'cms'],
    [/^GMD/, 'gmd'],
    [/^G(MC|CM)/, 'gmc'],
    [/^Conversão alimentar/, 'ca'],
    [/^Eficiência biológica/, 'eb'],
    [/^Rendimento de carcaça/, 'rc'],
    [/^Nutricional/, 'custo_nutricional'],
    [/^Operacional/, 'custo_operacional'],
    [/^Diária/, 'diaria'],
    [/^Custo por @/, 'custo_arroba'],
  ];
  return mapa.find(([r]) => r.test(rotulo))?.[1] ?? null;
}

/** Colunas das Tabelas 22 e 23 (por estado), depois da coluna do estado. */
export const COLUNAS_POR_ESTADO: IndicadorId[] = ['peso_entrada', 'peso_saida', 'dias_cocho', 'gmd', 'gmc', 'cms', 'eb', 'rc'];

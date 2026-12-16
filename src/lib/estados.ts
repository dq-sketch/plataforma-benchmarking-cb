import { INDICADORES, UFS } from '../data/indicadores';
import { mediaGeralEstados, mediasEstaduais } from '../data/base';
import type { BaseReferencia, Grupo, Indicador, IndicadorId } from '../data/tipos';

export interface BarraEstado {
  chave: string;
  rotulo: string;
  valor: number;
  tipo: 'estado' | 'voce';
  amostraReduzida: boolean;
  destacada: boolean;
}

/** Indicadores (na ordem de `INDICADORES`) com valor em ao menos um estado da tabela estadual do grupo. */
export function indicadoresComDadoEstadual(base: BaseReferencia, grupo: Grupo): IndicadorId[] {
  return INDICADORES.filter((i) => mediasEstaduais(base, grupo, i.id).length > 0).map((i) => i.id);
}

/**
 * Barras de um indicador por estado, com a do produtor (se houver) na posição do valor.
 * "Melhor no topo": `menor` em ordem crescente; `maior` e `neutro` em ordem decrescente.
 * Valores iguais mantêm a ordem de `UFS`, e a barra do produtor vem depois de todos os iguais.
 */
export function montarBarras(
  base: BaseReferencia,
  grupo: Grupo,
  ind: Indicador,
  valorProdutor: number | null,
  ufProdutor: string | null,
): { barras: BarraEstado[]; mediaGeral: number | null; ufsSemDado: string[] } {
  const crescente = ind.direcao === 'menor';
  const antes = (a: number, b: number) => (crescente ? a < b : a > b);

  const ordemUf = (uf: string) => UFS.findIndex((u) => u.sigla === uf);
  const dados = mediasEstaduais(base, grupo, ind.id).sort(
    (a, b) => ordemUf(a.uf) - ordemUf(b.uf),
  );
  dados.sort((a, b) => (a.valor === b.valor ? 0 : antes(a.valor, b.valor) ? -1 : 1));

  const barras: BarraEstado[] = dados.map((d) => ({
    chave: d.uf,
    rotulo: d.uf,
    valor: d.valor,
    tipo: 'estado',
    amostraReduzida: d.amostraReduzida,
    destacada: d.uf === ufProdutor,
  }));

  if (valorProdutor !== null && Number.isFinite(valorProdutor)) {
    const posicao = barras.findIndex((b) => antes(valorProdutor, b.valor));
    barras.splice(posicao === -1 ? barras.length : posicao, 0, {
      chave: 'voce',
      rotulo: 'Sua propriedade',
      valor: valorProdutor,
      tipo: 'voce',
      amostraReduzida: false,
      destacada: false,
    });
  }

  const comDado = new Set(dados.map((d) => d.uf));
  return {
    barras,
    mediaGeral: mediaGeralEstados(base, grupo, ind.id),
    ufsSemDado: UFS.map((u) => u.sigla).filter((uf) => !comDado.has(uf)),
  };
}

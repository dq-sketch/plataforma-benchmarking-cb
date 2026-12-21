import { GRUPOS_IEP, type IdGrupoIep } from '../data/iep';
import { indicadorPorId } from '../data/indicadores';
import { relacionar } from './comparacao';
import { formatarNumero } from './formato';

/** Os três indicadores da Tabela 24: GMC e eficiência biológica (machos) e custo por @ produzida (base única). */
export type IndicadorIep = 'gmc' | 'eb' | 'custo_arroba';

export interface MarcaIep {
  id: IdGrupoIep;
  /** Rótulo completo: "grupo baixa", "grupo média", "grupo alta". */
  rotulo: string;
  /** Rótulo da régua ("baixa", "média", "alta"): curto para caber com letra grande (a régua diz que os quadrados são as médias dos grupos). */
  curto: string;
  /** Média do grupo para o indicador (Tabela 24). */
  valor: number;
}

export interface PosicaoNosGrupos {
  /** Frase factual sobre a ordem do número entre as médias dos grupos. Nunca diz a que grupo o número pertence. */
  ordem: string;
  /** As três médias de grupo do indicador, na ordem do relatório (baixa, média, alta). */
  marcas: MarcaIep[];
}

const CAMPO: Record<IndicadorIep, 'gmc' | 'eb' | 'custo'> = { gmc: 'gmc', eb: 'eb', custo_arroba: 'custo' };

/** As médias dos três grupos para o indicador, na ordem do relatório (baixa, média, alta). */
export function marcasDoIndicador(indicador: IndicadorIep): MarcaIep[] {
  const campo = CAMPO[indicador];
  return GRUPOS_IEP.map((g) => {
    const curto = g.id === 'media' ? 'média' : g.id;
    return { id: g.id, rotulo: `grupo ${curto}`, curto, valor: g[campo] };
  });
}

/**
 * Onde o número fica em relação às MÉDIAS dos grupos do IEP (as únicas que o relatório publica), em ordem crescente dos
 * números do indicador. "Igual" usa a mesma regra de tolerância do resto da página (`relacionar`, em comparacao.ts):
 * [média − meia unidade, média + meia unidade) da última casa do indicador. Em GMC (1 casa; 1,0 / 1,1 / 1,2) os
 * intervalos são contíguos, então todo valor de 0,95 a 1,25 (exclusive) é "igual" à média de algum grupo. Não há valor
 * de corte publicado: isto NÃO é dizer em que grupo o produtor está e não é percentil.
 */
export function posicionarNosGruposIep(valor: number, indicador: IndicadorIep): PosicaoNosGrupos {
  const campo = CAMPO[indicador];
  const casas = indicadorPorId(indicador).casas;
  const marcas = marcasDoIndicador(indicador);
  const crescente = [...GRUPOS_IEP].sort((a, b) => a[campo] - b[campo]);
  const n = (x: number) => formatarNumero(x, casas);
  const relacao = (g: (typeof crescente)[number]) => relacionar(valor, g[campo], casas);

  const igual = crescente.find((g) => relacao(g) === 'igual');
  if (igual) return { ordem: `Mesmo valor da média publicada do grupo de ${igual.nome} (${n(igual[campo])})`, marcas };
  if (relacao(crescente[0]) === 'abaixo') return { ordem: 'Abaixo de todas as médias de grupo', marcas };
  if (relacao(crescente[crescente.length - 1]) === 'acima') return { ordem: 'Acima de todas as médias de grupo', marcas };
  const i = crescente.findIndex((g, k) => relacao(g) === 'acima' && relacao(crescente[k + 1]) === 'abaixo');
  const [de, ate] = [crescente[i], crescente[i + 1]];
  return { ordem: `Entre a média do grupo de ${de.nome} (${n(de[campo])}) e a do grupo de ${ate.nome} (${n(ate[campo])})`, marcas };
}

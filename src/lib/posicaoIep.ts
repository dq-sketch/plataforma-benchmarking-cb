import { GRUPOS_IEP, type IdGrupoIep } from '../data/iep';
import { indicadorPorId } from '../data/indicadores';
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
const EPSILON = 1e-6;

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
 * números do indicador. "Igual" quando está a menos de meia unidade da última casa da média (GMC e EB: 0,05; custo: 0,005);
 * um número exatamente a meia unidade de duas médias vizinhas (GMC 1,05) não é igual a nenhuma e fica "entre". Não há
 * valor de corte publicado: isto NÃO é dizer em que grupo o produtor está e não é percentil.
 */
export function posicionarNosGruposIep(valor: number, indicador: IndicadorIep): PosicaoNosGrupos {
  const campo = CAMPO[indicador];
  const casas = indicadorPorId(indicador).casas;
  const marcas = marcasDoIndicador(indicador);
  const crescente = [...GRUPOS_IEP].sort((a, b) => a[campo] - b[campo]);
  const n = (x: number) => formatarNumero(x, casas);
  const meiaUnidadeEmEscala = 2 * 10 ** casas;

  const igual = crescente.find((g) => Math.abs((valor - g[campo]) * meiaUnidadeEmEscala) < 1 - EPSILON);
  if (igual) return { ordem: `Igual à média do grupo de ${igual.nome} (${n(igual[campo])})`, marcas };
  if (valor < crescente[0][campo]) return { ordem: 'Abaixo de todas as médias de grupo', marcas };
  if (valor > crescente[crescente.length - 1][campo]) return { ordem: 'Acima de todas as médias de grupo', marcas };
  const i = crescente.findIndex((g, k) => valor > g[campo] && valor < crescente[k + 1][campo]);
  const [de, ate] = [crescente[i], crescente[i + 1]];
  return { ordem: `Entre a média do grupo de ${de.nome} (${n(de[campo])}) e a do grupo de ${ate.nome} (${n(ate[campo])})`, marcas };
}

import type { Estatistica, Indicador } from '../data/tipos';
import { compararComAmostra, formatarDiferenca, relacionar } from '../lib/comparacao';
import { casasParaExibir, comUnidade, formatarNumero } from '../lib/formato';
import { valorProdutorValido } from '../lib/graficos';
import Selo from './Selo';

type Props = {
  /** Só o que a frase usa: unidade, casas (tolerância e exibição) e direção (melhor/pior ou neutro). */
  indicador: Pick<Indicador, 'unidade' | 'casas' | 'direcao'>;
  /** Número digitado pelo produtor; vazio, zero ou negativo = nada a mostrar. */
  valor: number | null | undefined;
  estatistica: Estatistica | null;
};

/**
 * Frase de posição do produtor, ao lado da régua: "Você: 1,7 kg/cab./dia · acima da média (+6%) · [Selo] ·
 * Melhor que a mediana e a média — Melhor que pelo menos metade das propriedades da amostra".
 * Valor fora de [mín, máx] não muda nada aqui: a frase é a mesma, sem aviso. Indicador neutro: selo "Sem julgamento"
 * e títulos "Acima/Abaixo da mediana e da média". O percentual é só a diferença contra a média (única conta feita
 * sobre o número digitado); na média pela tolerância, a frase diz "na média" sem percentual.
 */
export function FraseVoce({ indicador, valor, estatistica }: Props) {
  if (!valorProdutorValido(valor)) return null;
  const comparacao = compararComAmostra(valor, indicador, estatistica);
  const media = estatistica?.media ?? null;

  let relacaoComMedia: string | null = null;
  if (media !== null) {
    const rel = relacionar(valor, media, indicador.casas);
    const diferenca = formatarDiferenca(valor, media, indicador.casas);
    relacaoComMedia =
      rel === 'igual' ? 'na média' : `${rel === 'acima' ? 'acima' : 'abaixo'} da média${diferenca ? ` (${diferenca})` : ''}`;
  }

  const numero = formatarNumero(valor, casasParaExibir(valor, indicador.casas));
  return (
    <p className="area-clara frase-voce text-base">
      Você: <strong>{comUnidade(numero, indicador.unidade)}</strong>
      {relacaoComMedia && <> · {relacaoComMedia}</>} · <Selo julgamento={comparacao.julgamento} /> ·{' '}
      <strong>{comparacao.titulo}</strong>
      {comparacao.apoio && <> — {comparacao.apoio}</>}
    </p>
  );
}

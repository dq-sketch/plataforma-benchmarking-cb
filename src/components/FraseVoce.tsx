import type { Estatistica, Indicador } from '../data/tipos';
import { compararComAmostra, descreverDiferenca } from '../lib/comparacao';
import { comUnidade } from '../lib/formato';
import { valorProdutorValido } from '../lib/graficos';
import { marcaDeAproximado, numeroDoVoce, sufixoDeOrigem } from '../lib/origem';

type Props = {
  /** Só o que a frase usa: unidade e casas (tolerância e exibição). A direção do indicador não muda a frase. */
  indicador: Pick<Indicador, 'unidade' | 'casas'>;
  /** Número digitado pelo produtor; vazio, zero ou negativo = nada a mostrar. */
  valor: number | null | undefined;
  estatistica: Estatistica | null;
  /** Só `calculado` muda a frase: "Você (calculado):" (o número veio do cálculo opcional, não foi digitado). */
  origem?: 'digitado' | 'calculado' | null;
  /** Só vale com `origem` calculado: a incerteza do cálculo passa de meia unidade da casa do relatório; a frase diz "aproximado" e põe "≈" antes do número e do percentual. */
  aproximado?: boolean;
  /** Casas do calculado (`casasExibicao`); sem isto o número usa as casas do indicador (ou as que o produtor digitou). */
  casasVoce?: number;
};

/**
 * Frase de posição do produtor, ao lado da régua: "Você: 1,7 kg/cab./dia · 6% acima da média · Acima da mediana —
 * Maior que o valor de pelo menos metade das propriedades da amostra". "Você", o valor e a diferença percentual
 * ficam em destaque (negrito e chips dourados do tema), um logo depois do outro. A diferença é a única conta feita
 * sobre o número digitado e não é uma classificação de desempenho: a frase é a mesma para indicador neutro,
 * "maior" ou "menor". Valor fora de [mín, máx] não muda nada aqui: a frase é a mesma, sem aviso. Sem média (nula ou 0),
 * o trecho da média some; sem mediana, a relação diz "Sem referência disponível". Número vindo do cálculo opcional leva "(calculado)" no rótulo ("(calculado, aproximado)" e "≈" antes do número e do percentual quando a incerteza passa de meia unidade da casa do relatório).
 */
export function FraseVoce({ indicador, valor, estatistica, origem, aproximado, casasVoce }: Props) {
  if (!valorProdutorValido(valor)) return null;
  const comparacao = compararComAmostra(valor, indicador, estatistica);
  const diferenca = descreverDiferenca(valor, estatistica?.media ?? null, indicador.casas);
  const numero = numeroDoVoce(valor, indicador.casas, { origem, aproximado, casasVoce });
  // "≈" só diante de percentual: "Igual à média" não leva número.
  const marcaDaDiferenca = diferenca?.texto.includes('%') ? marcaDeAproximado(origem, aproximado) : '';
  return (
    <p className="area-clara frase-voce text-base">
      <strong>{`Você${sufixoDeOrigem(origem, aproximado)}:`}</strong> <strong className="chip-voce-valor">{comUnidade(numero, indicador.unidade)}</strong>
      {diferenca && (
        <>
          {' · '}
          <strong className="chip-voce-diferenca">{`${marcaDaDiferenca}${diferenca.texto}`}</strong>
        </>
      )}{' '}
      · <strong>{comparacao.titulo}</strong>
      {comparacao.apoio && <> — {comparacao.apoio}</>}
    </p>
  );
}

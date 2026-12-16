import { formatarNumero } from '../../lib/formato';
import { Destaque, porEstado } from '../../lib/textos';
import type { FiguraDef } from '../../lib/selecao';
import { definirFigura, figuraBruta } from './definir';

type LinhaGiros = readonly [string, number];

/** Média nacional de giros da Figura 34: a do próprio gráfico (`avg` do `figuras.json`), não um número à parte. */
function mediaDeGiros(): number {
  const opcoes = figuraBruta('manejo', 'Figura 34').chamadas[0].args[1] as { avg: { v: number } };
  return opcoes.avg.v;
}

const FIGURA_27 = definirFigura({
  capitulo: 'manejo',
  fig: 'Figura 27',
  conclusao: () => (
    <>
      O <strong>peso inicial</strong> é citado por <strong>91,2%</strong> dos confinamentos e é o critério principal em{' '}
      <strong>48,2%</strong>. Somando o <strong>padrão racial</strong> (27,2%), peso e raça são o critério número um em{' '}
      <strong>75,4%</strong> dos casos, ou seja, em três de cada quatro confinamentos. Os demais critérios quase não decidem
      nada sozinhos.
    </>
  ),
});

const FIGURA_28 = definirFigura({
  capitulo: 'manejo',
  fig: 'Figura 28',
  conclusao: () => (
    <>
      O <strong>grau de acabamento</strong> é o critério mais citado (49,5%), mas quem decide de fato são as{' '}
      <strong>datas pré-definidas</strong> (38,4% como principal) e a <strong>curva de consumo</strong> (30,3%). Na prática, o
      boi sai mais pela agenda e pelo cocho do que pelo olho no animal; preço e peso vivo pesam pouco.
    </>
  ),
});

const FIGURA_32 = definirFigura({
  capitulo: 'manejo',
  fig: 'Figura 32',
  conclusao: () => (
    <>
      O <strong>1º giro</strong> começa entre março e junho (86% dos casos), com pico em <strong>junho (31%)</strong>. O{' '}
      <strong>2º giro</strong> se concentra em <strong>agosto (50%)</strong>. Janeiro, fevereiro e outubro a dezembro não
      aparecem como início de ciclo.
    </>
  ),
});

const FIGURA_34 = definirFigura({
  capitulo: 'manejo',
  fig: 'Figura 34',
  conclusao: ({ ufs, D }) => {
    const media = mediaDeGiros();
    return (
      <>
        A média nacional é de <strong>{formatarNumero(media, 1)} giros por ano</strong>.
        {porEstado(D.giros as LinhaGiros[], ufs, (uf, r) => (
          <>
            <Destaque>{uf}</Destaque> roda {formatarNumero(r[1], 1)} giros,{' '}
            {r[1] > media ? 'acima da média' : r[1] < media ? 'abaixo da média' : 'em linha com a média'}
            {r[1] < media ? `: ${formatarNumero((1 - r[1] / media) * 100, 0)}% menos uso anual da mesma estrutura` : ''}.
          </>
        ))}
      </>
    );
  },
});

/** Capítulo "Manejo" do HTML do cliente (figuras 27, 28, 32 e 34), na ordem em que aparecem lá. */
export const FIGURAS_MANEJO: FiguraDef[] = [FIGURA_27, FIGURA_28, FIGURA_32, FIGURA_34];

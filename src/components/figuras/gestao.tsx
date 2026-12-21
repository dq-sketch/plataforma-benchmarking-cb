import { Fragment } from 'react';
import { formatarNumero } from '../../lib/formato';
import type { FiguraDef } from '../../lib/selecao';
import { Destaque, porEstado } from '../../lib/textos';
import { definirFigura } from './definir';

/** Linha de `D.auto` do HTML: estado, % que automatiza a distribuição do trato e % que automatiza a mistura. */
type LinhaAutomacao = readonly [string, number, number];

const pc = (v: number) => `${formatarNumero(v, 1)}%`;

const FIGURA_51 = definirFigura({
  capitulo: 'gestao',
  fig: 'Figura 51',
  conclusao: () => (
    <>
      <strong>93,8%</strong> usam software na gestão operacional do confinamento. O ERP (53,5%) aparece nas operações maiores,
      com média de 13.500 cabeças; a gestão da pastagem por software ainda é minoria (25%).
    </>
  ),
});

const FIGURA_52 = definirFigura({
  capitulo: 'gestao',
  fig: 'Figura 52',
  conclusao: () => (
    <>
      A <strong>identificação eletrônica individual</strong> já é padrão (85%). Daí para frente, tudo é nicho: estação
      meteorológica em 29%, e leitura de cocho por câmera em menos de 1%.
    </>
  ),
});

const FIGURA_54 = definirFigura({
  capitulo: 'gestao',
  fig: 'Figura 54',
  // As frases falam dos confinamentos do estado (quem já automatiza), nunca do produtor.
  conclusao: ({ ufs, D }) => (
    <>
      Automatizar é sinal de operação mais tecnificada. Onde poucos automatizam, quem já automatizou está à frente da maioria do
      estado.
      {porEstado(D.auto as LinhaAutomacao[], ufs, (uf, r) => (
        <Fragment>
          Em <Destaque>{uf}</Destaque>, {pc(r[1])} automatizam a distribuição do trato e {pc(r[2])} a mistura:{' '}
          {r[1] <= 50 ? (
            <>
              quem já automatiza a distribuição está{' '}
              {r[1] <= 34 ? <strong>no terço mais tecnificado</strong> : <strong>na metade mais tecnificada</strong>} do estado, à
              frente de {pc(100 - r[1])} dos confinamentos
            </>
          ) : (
            <>automatizar já é a regra no estado: quem ainda distribui o trato manualmente está atrás de {pc(r[1])} dos confinamentos</>
          )}
          .
        </Fragment>
      ))}
    </>
  ),
});

const FIGURA_55 = definirFigura({
  capitulo: 'gestao',
  fig: 'Figura 55',
  conclusao: () => (
    <>
      <strong>88,3%</strong> contratam consultoria <strong>nutricional</strong>. As demais áreas ficam bem atrás: sanitária em
      33,6% e financeira em apenas 11,7%, embora custo e margem decidam o resultado.
    </>
  ),
});

/** Capítulo "Gestão e tecnologia" do HTML do cliente (figuras 51, 52, 54 e 55), na ordem em que aparecem lá. */
export const FIGURAS_GESTAO: FiguraDef[] = [FIGURA_51, FIGURA_52, FIGURA_54, FIGURA_55];

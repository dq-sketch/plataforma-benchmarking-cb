import { Fragment } from 'react';
import type { FiguraDef } from '../../lib/selecao';
import { Destaque, porEstado } from '../../lib/textos';
import { formatarNumero } from '../../lib/formato';
import { definirFigura } from './definir';

/** Linha de `D.frig` do HTML: estado e % de quem vende para uma, duas, três e mais de três indústrias. */
type LinhaFrigorificos = readonly [string, number, number, number, number];

const FIGURA_47 = definirFigura({
  capitulo: 'venda',
  fig: 'Figura 47',
  conclusao: ({ ufs, D }) => (
    <>
      <strong>45,1%</strong> dos confinamentos dependem de <strong>um único frigorífico</strong>. Só 15% vendem para mais de
      três. Concentração de comprador é risco comercial: menos poder de barganha na hora de fechar escala.
      {porEstado(D.frig as LinhaFrigorificos[], ufs, (uf, r) => (
        <Fragment>
          Em <Destaque>{uf}</Destaque>, {formatarNumero(r[1], 1)}% vendem para uma só indústria.
        </Fragment>
      ))}
    </>
  ),
});

const FIGURA_48 = definirFigura({
  capitulo: 'venda',
  fig: 'Figura 48',
  conclusao: () => (
    <>
      <strong>Oito em cada dez</strong> confinamentos (82,5%) têm algum tipo de parceria ou bonificação com frigorífico em 2026.
    </>
  ),
});

const FIGURA_49 = definirFigura({
  capitulo: 'venda',
  fig: 'Figura 49',
  conclusao: () => (
    <>
      O prêmio vem principalmente de <strong>protocolos específicos</strong> (53,4%) e de <strong>qualidade de carcaça</strong>{' '}
      (38,8%). Ou seja: a indústria paga pelo boi padronizado, não pelo volume.
    </>
  ),
});

const FIGURA_66 = definirFigura({
  capitulo: 'venda',
  fig: 'Figura 66',
  conclusao: () => (
    <>
      A proteção do <strong>boi gordo</strong> saltou para <strong>54,9%</strong> em 2026, pela primeira vez mais da metade dos
      confinadores. Nos <strong>grãos</strong>, 41%. Ainda assim, quase metade segue exposta ao preço do dia.
    </>
  ),
});

/** Capítulo "Venda e mercado" do HTML do cliente (figuras 47, 48, 49 e 66), na ordem em que aparecem lá. */
export const FIGURAS_VENDA: FiguraDef[] = [FIGURA_47, FIGURA_48, FIGURA_49, FIGURA_66];

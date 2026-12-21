import { Fragment } from 'react';
import { formatarNumero } from '../../lib/formato';
import { textoDoRotulo } from '../../lib/graficos';
import { faixaDePorte, LIMITES_DE_PORTE_5 } from '../../lib/porte';
import type { FiguraDef } from '../../lib/selecao';
import { Destaque, porEstado } from '../../lib/textos';
import { definirFigura, figuraBruta } from './definir';
import { barrasComDestaque } from './barras-proprias';

/** Linha de `D.vias` do HTML: estado, % boi magro, % bezerro, % boitel. */
type LinhaVias = readonly [string, number, number, number];
/** Linha de `D.raio` e de `D.recria`: estado e valor. */
type LinhaValor = readonly [string, number];

const pc = (v: number, casas = 1) => `${formatarNumero(v, casas)}%`;

/** Média nacional do raio (Figura 39): a do próprio gráfico (`avg` do `figuras.json`), não um número à parte. */
function mediaDoRaio(): number {
  const opcoes = figuraBruta('reposicao', 'Figura 39').chamadas[0].args[1] as { avg: { v: number } };
  return opcoes.avg.v;
}

/** Média geral de quem recria no cocho (Figura 19), também lida do gráfico. */
function mediaDaRecria(): number {
  const opcoes = figuraBruta('reposicao', 'Figura 19').chamadas[0].args[1] as { avg: { v: number } };
  return opcoes.avg.v;
}

const FIGURA_36 = definirFigura({
  capitulo: 'reposicao',
  fig: 'Figura 36',
  conclusao: ({ ufs, D }) => (
    <>
      Cada estado tem seu modelo: no Sudeste e no Centro-Oeste predomina a compra de <strong>boi magro</strong>; no Norte e no
      Paraná, a de <strong>bezerro</strong>.
      {porEstado(D.vias as LinhaVias[], ufs, (uf, r) => {
        const compra = r[1] + r[2];
        return (
          <Fragment>
            Em <Destaque>{uf}</Destaque>, <strong>{pc(compra)}</strong> da reposição é compra de animais
            {compra > 0 && (
              <>
                {' '}
                e, desse total, <strong>{pc((r[2] / compra) * 100)}</strong> são bezerros
              </>
            )}
            {r[3] > 0 && `; ${pc(r[3])} entra via boitel`}.
          </Fragment>
        );
      })}
    </>
  ),
});

const FIGURA_37 = definirFigura({
  capitulo: 'reposicao',
  fig: 'Figura 37',
  conclusao: () => (
    <>
      A <strong>compra direta do produtor</strong> é a primeira opção de metade dos confinadores (50,9%), seguida pela produção
      própria, o <strong>bezerro crioulo</strong> (32,1%). O corretor domina a segunda opção (43,5%) e o <strong>leilão</strong>{' '}
      quase nunca é o caminho principal (1,8%).
    </>
  ),
});

const FIGURA_38 = definirFigura({
  capitulo: 'reposicao',
  fig: 'Figura 38',
  conclusao: () => (
    <>
      No boi magro a negociação direta é ainda mais forte: <strong>73,2%</strong> a colocam em primeiro lugar. O corretor vem em
      seguida (25,4%) e o leilão fica como complemento, sendo a terceira opção de 80% dos que o citam.
    </>
  ),
});

/** Comparação com a média nacional, em km; igual à média nunca vira "0 km abaixo". */
function comparacaoDoRaio(raio: number, media: number): string {
  if (raio === media) return 'igual à média nacional';
  return `${formatarNumero(Math.abs(raio - media), 0)} km ${raio > media ? 'acima' : 'abaixo'} da média nacional`;
}

const FIGURA_39 = definirFigura({
  capitulo: 'reposicao',
  fig: 'Figura 39',
  conclusao: (ctx) => {
    const media = mediaDoRaio();
    const seu = ctx.valor('raio');
    return (
      <>
        Em média o confinador busca animais a <strong>{formatarNumero(media, 0)} km</strong> de distância.
        {porEstado(ctx.D.raio as LinhaValor[], ctx.ufs, (uf, r) => (
          <Fragment>
            Em <Destaque>{uf}</Destaque> o raio é de {formatarNumero(r[1], 0)} km, {comparacaoDoRaio(r[1], media)}.
          </Fragment>
        ))}
        {seu !== null && (
          <>
            {' '}
            O seu raio é de <strong>{formatarNumero(seu, 0)} km</strong>.
          </>
        )}
      </>
    );
  },
  grafico: (ctx, bruta) => barrasComDestaque(bruta, ctx, () => false),
});

const FIGURA_40 = definirFigura({
  capitulo: 'reposicao',
  fig: 'Figura 40',
  // O HTML ajusta uma reta (a "regra de bolso") e diz qual raio seria "esperado" para a capacidade do produtor. Isso não
  // entra aqui: só os raios médios por faixa, a faixa da capacidade digitada em destaque e o raio digitado, sem estimativa.
  conclusao: (ctx) => {
    const itens = figuraBruta('reposicao', 'Figura 40').chamadas[0].args[0] as { l: string; v: number }[];
    const faixa = faixaDePorte(ctx.valor('cap'), LIMITES_DE_PORTE_5);
    const capacidade = ctx.valor('cap');
    const raio = ctx.valor('raio');
    const primeira = itens[0];
    const ultima = itens[itens.length - 1];
    return (
      <>
        Quanto maior o confinamento, mais longe ele precisa ir buscar boi: o raio médio vai de{' '}
        <strong>{formatarNumero(primeira.v, 1)} km</strong> nos de até 2 mil cabeças a{' '}
        <strong>{formatarNumero(ultima.v, 1)} km</strong> nos de mais de 20 mil.
        {capacidade !== null && faixa >= 0 && (
          <>
            {' '}
            A sua capacidade ({formatarNumero(capacidade, 0)} cab.) fica na faixa “{textoDoRotulo(itens[faixa].l, ' ')}”, em
            destaque no gráfico, onde o raio médio é de {formatarNumero(itens[faixa].v, 1)} km.
          </>
        )}
        {raio !== null && (
          <>
            {' '}
            O seu raio é de <strong>{formatarNumero(raio, 1)} km</strong>.
          </>
        )}
      </>
    );
  },
  // A faixa de porte do produtor (pela capacidade digitada) sai em destaque; o raio dele, como barra "Você".
  grafico: (ctx, bruta) => {
    const faixa = faixaDePorte(ctx.valor('cap'), LIMITES_DE_PORTE_5);
    return barrasComDestaque(bruta, ctx, (i) => i === faixa);
  },
});

const FIGURA_41 = definirFigura({
  capitulo: 'reposicao',
  fig: 'Figura 41',
  conclusao: () => (
    <>
      O <strong>anelorado está em 100%</strong> dos confinamentos. O cruzamento já é regra: 69,9% recebem animais sem raça
      definida e 61% têm cruzados britânicos. O Nelore PO quase não passa pelo cocho (4,1%).
    </>
  ),
});

const FIGURA_19 = definirFigura({
  capitulo: 'reposicao',
  fig: 'Figura 19',
  conclusao: ({ ufs, D }) => {
    const media = mediaDaRecria();
    return (
      <>
        Em média, <strong>{pc(media)}</strong> das propriedades já recriam no cocho, uma forma de produzir a própria reposição e
        fugir da escassez de boi magro.
        {porEstado(D.recria as LinhaValor[], ufs, (uf, r) => (
          <Fragment>
            Em <Destaque>{uf}</Destaque>, {pc(r[1])} ({r[1] > media ? 'acima da média' : r[1] < media ? 'abaixo da média' : 'igual à média'}).
          </Fragment>
        ))}
      </>
    );
  },
});

/** Capítulo "Reposição" do HTML do cliente (figuras 36 a 41 e 19), na ordem em que aparecem lá. */
export const FIGURAS_REPOSICAO: FiguraDef[] = [FIGURA_36, FIGURA_37, FIGURA_38, FIGURA_39, FIGURA_40, FIGURA_41, FIGURA_19];

import { Fragment } from 'react';
import { formatarNumero } from '../../lib/formato';
import { textoDoRotulo, type LinhaEmpilhada } from '../../lib/graficos';
import { faixaDePorte, LIMITES_DE_PORTE_5 } from '../../lib/porte';
import type { FiguraDef } from '../../lib/selecao';
import { Destaque, porEstado } from '../../lib/textos';
import { Empilhado } from '../graficos/Empilhado';
import { barrasComDestaque } from './barras-proprias';
import { definirFigura } from './definir';
import { notaExplicaAsterisco, ROTULO_VOCE } from './desenhar';

/** Linha de `D.vol`, `D.sil`: estado e percentual. */
type LinhaPercentual = readonly [string, number];
/** Linha de `D.adit` do HTML: estado, monensina, adsorventes, salinomicina, virginiamicina, flavomicina, narasina, nenhum. */
type LinhaAditivos = readonly [string, number, number, number, number, number, number, number];

const pc = (v: number) => `${formatarNumero(v, 1)}%`;

/** Volumoso do produtor para a Figura 72: só vale como parte da dieta (de 0, exclusive, a 100%); acima disso não há "concentrado". */
const volumosoValido = (v: number | null): v is number => v !== null && v <= 100;

const FIGURA_71 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 71',
  conclusao: () => (
    <>
      Praticamente todos usam dieta de <strong>terminação</strong> (99,2%) e quase nove em dez fazem <strong>adaptação</strong>{' '}
      (89,8%). Dieta de crescimento é usada por um terço.
    </>
  ),
});

const FIGURA_72 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 72',
  conclusao: ({ ufs, D, valor }) => {
    const vol = valor('vol');
    return (
      <>
        A dieta média tem <strong>82,8% de concentrado</strong>. O confinamento brasileiro é de alto grão.
        {porEstado(D.vol as LinhaPercentual[], ufs, (uf, r) => (
          <Fragment>
            Em <Destaque>{uf}</Destaque>, {pc(100 - r[1])} de concentrado.
          </Fragment>
        ))}
        {volumosoValido(vol) && ` A sua dieta tem ${pc(100 - vol)} de concentrado.`}
      </>
    );
  },
  // A linha "Você" (volumoso digitado e o resto de concentrado) entra logo depois da linha "Geral", como no HTML.
  grafico: (ctx, bruta) => {
    const [itens, series, opcoes] = bruta.chamadas[0].args as [
      { l: string; uf?: string; v: number[] }[],
      string[],
      { cls: number[] },
    ];
    const linhas: LinhaEmpilhada[] = itens.map((i) => ({ rotulo: textoDoRotulo(i.l), uf: i.uf, valores: i.v }));
    const vol = ctx.valor('vol');
    if (volumosoValido(vol)) {
      const geral = linhas.findIndex((l) => l.uf === undefined && l.rotulo === 'Geral');
      linhas.splice(geral + 1, 0, { rotulo: ROTULO_VOCE, valores: [vol, 100 - vol], voce: true });
    }
    return (
      <Empilhado
        linhas={linhas}
        series={series.map((s) => textoDoRotulo(s, ' '))}
        classes={opcoes.cls}
        ufsDestaque={ctx.ufs}
        detalhe="nenhum"
        semNota={notaExplicaAsterisco(bruta.nota)}
      />
    );
  },
});

const FIGURA_73 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 73',
  conclusao: () => (
    <>
      O <strong>milho moído</strong> está em 69,7% das dietas; milho reidratado ou úmido, em um quarto. Casca de soja (21,8%) e
      polpa cítrica (11,8%) são os coprodutos mais usados.
    </>
  ),
});

const FIGURA_74 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 74',
  conclusao: () => (
    <>
      O <strong>DDG/DDGS</strong>, coproduto do etanol de milho, virou a proteína mais usada (58%), à frente do caroço de
      algodão (29,4%). O farelo de soja aparece em só 12,6% das dietas.
    </>
  ),
});

const FIGURA_75 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 75',
  conclusao: () => (
    <>
      Três volumosos dominam: <strong>silagem de capim</strong> (34,5%), <strong>silagem de milho</strong> (31,9%) e{' '}
      <strong>bagaço de cana</strong> (22,7%).
    </>
  ),
});

const FIGURA_80 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 80',
  conclusao: ({ ufs, D }) => (
    <>
      A <strong>monensina</strong> responde por 65,1% das menções a aditivos; adsorventes vêm em seguida (23,3%). Só 1,4% não usa
      nenhum aditivo.
      {porEstado(D.adit as LinhaAditivos[], ufs, (uf, r) => (
        <Fragment>
          Em <Destaque>{uf}</Destaque>, monensina é {pc(r[1])} das menções{r[2] ? ` e adsorventes ${pc(r[2])}` : ''}.
        </Fragment>
      ))}
    </>
  ),
});

const FIGURA_81 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 81',
  conclusao: () => (
    <>
      A <strong>monensina</strong> ganhou espaço (55,2% para 65,1%) e a <strong>virginiamicina</strong> despencou (15,1% para
      3,4%). Quem não usa nenhum aditivo caiu de 4,6% para 1,4%.
    </>
  ),
});

const FIGURA_83 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 83',
  conclusao: () => (
    <>
      Os ingredientes funcionais dobraram ou mais em um ano. O salto maior é dos <strong>aromatizantes</strong>: de 1,3% para{' '}
      <strong>21,8%</strong>. Óleos funcionais passaram de 9% para 20,8%.
    </>
  ),
});

const FIGURA_85 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 85',
  conclusao: () => (
    <>
      Quanto maior o confinamento, mais ele processa grão: de <strong>18,2%</strong> nos de até 2 mil cabeças para{' '}
      <strong>64,3%</strong> nos acima de 20 mil. Reidratar exige estrutura e escala.
    </>
  ),
  // A faixa de porte do produtor (pela capacidade digitada) sai em destaque, como o `hl` do HTML (`capCls`).
  grafico: (ctx, bruta) => {
    const faixa = faixaDePorte(ctx.valor('cap'), LIMITES_DE_PORTE_5);
    return barrasComDestaque(bruta, ctx, (i) => i === faixa);
  },
});

const FIGURA_87 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 87',
  conclusao: ({ ufs, D }) => (
    <>
      <strong>82,5%</strong> dos confinamentos usam silagem, como volumoso ou como grão reidratado.
      {porEstado(D.sil as LinhaPercentual[], ufs, (uf, r) => (
        <Fragment>
          Em <Destaque>{uf}</Destaque>, {pc(r[1])}.
        </Fragment>
      ))}
    </>
  ),
});

/** Número de tratos do produtor que cai na barra: "1" a "4" pelo número exato, "Mais de 4" acima de 4 (`hl` do HTML). */
function barraDosTratos(rotulos: readonly string[], tratos: number | null): number {
  if (tratos === null) return -1;
  return rotulos.findIndex((r) => {
    const acima = /^Mais de (\d+)$/.exec(r);
    return acima ? tratos > Number(acima[1]) : Number(r) === tratos;
  });
}

const FIGURA_89 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 89',
  conclusao: ({ valor }) => {
    const tratos = valor('tratos');
    return (
      <>
        O padrão é <strong>4 tratos diários</strong> (57,9%). Ninguém trata uma vez só e 71% tratam quatro vezes ou mais.
        {tratos !== null && ` Você faz ${formatarNumero(tratos, 0)}.`}
      </>
    );
  },
  // O HTML não desenha barra "Você" aqui: só pinta de vermelho a barra do número de tratos informado.
  grafico: (ctx, bruta) => {
    const rotulos = (bruta.chamadas[0].args[0] as { l: string }[]).map((i) => i.l);
    const alvo = barraDosTratos(rotulos, ctx.valor('tratos'));
    return barrasComDestaque(bruta, ctx, (i) => i === alvo);
  },
});

const FIGURA_90 = definirFigura({
  capitulo: 'nutricao',
  fig: 'Figura 90',
  conclusao: () => (
    <>
      Quase todos leem cocho (99,1%). Metade faz a <strong>leitura matinal com ajuste</strong>; um quarto lê mais de duas vezes
      ao dia.
    </>
  ),
});

/** Capítulo "Nutrição" do HTML do cliente (12 figuras), na ordem em que aparecem lá. */
export const FIGURAS_NUTRICAO: FiguraDef[] = [
  FIGURA_71,
  FIGURA_72,
  FIGURA_73,
  FIGURA_74,
  FIGURA_75,
  FIGURA_80,
  FIGURA_81,
  FIGURA_83,
  FIGURA_85,
  FIGURA_87,
  FIGURA_89,
  FIGURA_90,
];

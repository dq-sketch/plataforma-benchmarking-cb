import { formatarNumero } from '../../lib/formato';
import { textoDoRotulo } from '../../lib/graficos';
import { faixaDePorte, LIMITES_DE_PORTE_6 } from '../../lib/porte';
import type { FiguraDef } from '../../lib/selecao';
import { Grupos } from '../graficos/Grupos';
import { barrasComDestaque } from './barras-proprias';
import { definirFigura } from './definir';
import { notaExplicaAsterisco } from './desenhar';

const inteiro = (v: number) => formatarNumero(v, 0);

const FIGURA_127 = definirFigura({
  capitulo: 'pessoas',
  fig: 'Figura 127',
  conclusao: () => (
    <>
      <strong>Mão de obra</strong> é, de longe, o maior desafio interno: 66,7% das respostas. Nenhum outro passa de 10%.
    </>
  ),
});

const TABELA_39 = definirFigura({
  capitulo: 'pessoas',
  fig: 'Tabela 39',
  conclusao: ({ valor }) => {
    const colaboradores = valor('colab');
    return (
      <>
        A equipe do confinamento cresce em degraus: até 5 mil cabeças, 3 a 5 pessoas; acima de 10 mil, 25 a 30.
        {colaboradores !== null &&
          // Singular com 1 (o HTML escreve sempre o plural): correção `um-colaborador-singular` em correcoes-texto.ts.
          ` Você informou ${inteiro(colaboradores)} ${Math.round(colaboradores) === 1 ? 'colaborador' : 'colaboradores'} no confinamento.`}
      </>
    );
  },
  // A faixa de porte do produtor (pela capacidade digitada) sai em destaque, como o `hl` do HTML (`capCls` com `C6`).
  grafico: (ctx, bruta) => {
    const [itens, series, opcoes] = bruta.chamadas[0].args as [
      { l: string; v: number[] }[],
      string[],
      { unit?: string; dec?: number; cls?: number[]; lw?: string },
    ];
    const faixa = faixaDePorte(ctx.valor('cap'), LIMITES_DE_PORTE_6);
    return (
      <Grupos
        itens={itens.map((i, n) => ({ rotulo: textoDoRotulo(i.l), valores: i.v, destaque: n === faixa }))}
        series={series.map((s) => textoDoRotulo(s, ' '))}
        classes={opcoes.cls}
        ufsDestaque={ctx.ufs}
        unidade={opcoes.unit ?? '%'}
        casas={opcoes.dec ?? 1}
        larguraRotulo={opcoes.lw}
        semNota={notaExplicaAsterisco(bruta.nota)}
      />
    );
  },
});

/** Cabeças por colaborador do produtor: só com capacidade e colaboradores válidos (os dois), como no HTML. */
function cabecasPorColaborador(capacidade: number | null, colaboradores: number | null): number | null {
  return capacidade !== null && colaboradores !== null ? capacidade / colaboradores : null;
}

const FIGURA_129 = definirFigura({
  capitulo: 'pessoas',
  fig: 'Figura 129',
  conclusao: ({ valor }) => {
    const voce = cabecasPorColaborador(valor('cap'), valor('colab'));
    return (
      <>
        A escala aumenta a produtividade da equipe: de <strong>810</strong> cabeças por pessoa nos menores para{' '}
        <strong>2.407</strong> nos acima de 20 mil. A faixa de 3 a 5 mil foge à regra, com 1.911.
        {/* Singular com 1 (o HTML escreve sempre o plural): correção `uma-cabeca-singular` em correcoes-texto.ts. */}
        {voce !== null && ` Você tem ${inteiro(voce)} ${Math.round(voce) === 1 ? 'cabeça' : 'cabeças'} por colaborador.`}
      </>
    );
  },
  // Faixa de porte em destaque e barra "Você" (capacidade ÷ colaboradores) depois das faixas, só com os dois números.
  grafico: (ctx, bruta) => {
    const faixa = faixaDePorte(ctx.valor('cap'), LIMITES_DE_PORTE_6);
    return barrasComDestaque(bruta, ctx, (i) => i === faixa, cabecasPorColaborador(ctx.valor('cap'), ctx.valor('colab')));
  },
});

const FIGURA_134 = definirFigura({
  capitulo: 'pessoas',
  fig: 'Figura 134',
  conclusao: () => (
    <>
      <strong>Reposição</strong> (45,2%) e <strong>oscilação de preços</strong> (31,5%) somam três quartos das respostas. Os dois
      riscos estão fora da porteira, o que explica o avanço da recria no cocho e da proteção de preços vistos antes.
    </>
  ),
});

/** Capítulo "Pessoas e desafios" do HTML do cliente (figuras 127, Tabela 39, 129 e 134), na ordem em que aparecem lá. */
export const FIGURAS_PESSOAS: FiguraDef[] = [FIGURA_127, TABELA_39, FIGURA_129, FIGURA_134];

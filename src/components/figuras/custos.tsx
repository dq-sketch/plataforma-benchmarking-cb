import { Fragment } from 'react';
import { base2026, mediaGeralEstados } from '../../data/base';
import { formatarNumero } from '../../lib/formato';
import type { LinhaEmpilhada } from '../../lib/graficos';
import { faixaDePorte, LIMITES_DE_PORTE_5 } from '../../lib/porte';
import type { FiguraDef } from '../../lib/selecao';
import { Destaque, porEstado } from '../../lib/textos';
import { Barras } from '../graficos/Barras';
import { Empilhado } from '../graficos/Empilhado';
import NotaDepreciacao from '../NotaDepreciacao';
import { definirFigura } from './definir';
import { BlocoReguas, itensDaTabela } from './reguas';

const reais = (v: number) => `R$ ${formatarNumero(v, 2)}`;

const TABELA_29 = definirFigura({
  capitulo: 'custos',
  fig: 'Tabela 29',
  conclusao: () => (
    <>
      A diária média é de <strong>R$ 14,44</strong> por cabeça (R$ 12,50 de dieta e R$ 2,17 de operação) e a arroba produzida
      custa em média <strong>R$ 211,65</strong>. Entre o confinamento mais barato e o mais caro, a arroba varia de R$ 155 a R$ 286.
    </>
  ),
  grafico: (ctx, bruta) => {
    // Custos têm referência única (amostra toda), para machos e fêmeas. A nota da depreciação acompanha o custo operacional.
    const itens = itensDaTabela(bruta, 'custos', ['nutr', 'oper', 'diaria', 'arroba']).map((item) =>
      item.id === 'custo_operacional' ? { ...item, extra: (c: typeof ctx) => <NotaDepreciacao resposta={c.depreciacao} /> } : item,
    );
    return <BlocoReguas titulo="Custos da operação (referência única para machos e fêmeas)" itens={itens} ctx={ctx} />;
  },
});

/** Linha da Figura 60: custos médios de um estado (valores de `base2026`, conferidos contra o relatório). */
interface CustoDoEstado {
  uf: string;
  nutricional: number;
  operacional: number;
  diaria: number;
  amostraReduzida: boolean;
}

/** Os 14 estados com custo, da maior diária para a menor (empate: maior custo nutricional primeiro), como no relatório. */
const CUSTOS_POR_ESTADO: CustoDoEstado[] = Object.entries(base2026.estados.custos)
  .flatMap(([uf, v]) => {
    const nutricional = v.custo_nutricional?.valor ?? null;
    const operacional = v.custo_operacional?.valor ?? null;
    const diaria = v.diaria?.valor ?? null;
    if (nutricional === null || operacional === null || diaria === null) return [];
    return [{ uf, nutricional, operacional, diaria, amostraReduzida: !!v.diaria?.amostraReduzida }];
  })
  .sort((a, b) => b.diaria - a.diaria || b.nutricional - a.nutricional);

/** Linha da tabela como `porEstado` espera: sigla primeiro. */
const LINHAS_DE_TEXTO = CUSTOS_POR_ESTADO.map((c) => [c.uf, c.nutricional, c.operacional, c.diaria] as const);

/** Média geral desta tabela (linha "Geral" da Figura 60): 12,50 + 2,17 = 14,67. Diferente da diária declarada da Tabela 29 (14,44). */
const GERAL = {
  nutricional: mediaGeralEstados(base2026, 'custos', 'custo_nutricional') ?? 0,
  operacional: mediaGeralEstados(base2026, 'custos', 'custo_operacional') ?? 0,
  diaria: mediaGeralEstados(base2026, 'custos', 'diaria') ?? 0,
};
const DIARIA_DECLARADA = base2026.amostra.unica.diaria?.media ?? 0;

const FIGURA_60 = definirFigura({
  capitulo: 'custos',
  fig: 'Figura 60',
  conclusao: (ctx) => (
    <>
      A diária média da amostra é <strong>{reais(GERAL.diaria)}</strong>. O Mato Grosso tem a menor (R$ 13,01), puxada pela dieta
      mais barata, reflexo da oferta local de grãos.
      {porEstado(LINHAS_DE_TEXTO, ctx.ufs, (uf, r) => (
        <Fragment>
          Em <Destaque>{uf}</Destaque> a diária é {reais(r[3])},{' '}
          {r[3] < GERAL.diaria ? `${reais(GERAL.diaria - r[3])} abaixo` : `${reais(r[3] - GERAL.diaria)} acima`} da média (
          {LINHAS_DE_TEXTO.findIndex((x) => x === r) + 1}ª mais cara de {LINHAS_DE_TEXTO.length}).
        </Fragment>
      ))}
    </>
  ),
  grafico: (ctx) => {
    const nutricional = ctx.valor('custos.custo_nutricional');
    const operacional = ctx.valor('custos.custo_operacional');
    const linhas: LinhaEmpilhada[] = CUSTOS_POR_ESTADO.map((c) => ({
      rotulo: `${c.uf}${c.amostraReduzida ? '*' : ''}`,
      uf: c.uf,
      valores: [c.nutricional, c.operacional],
    }));
    // "Você" só entra com os dois custos (como no HTML) e na posição do total, entre os estados.
    if (nutricional !== null && operacional !== null) {
      linhas.push({ rotulo: 'Você', valores: [nutricional, operacional], voce: true });
      linhas.sort((a, b) => b.valores[0] + b.valores[1] - (a.valores[0] + a.valores[1]));
    }
    linhas.push({ rotulo: 'Geral', valores: [GERAL.nutricional, GERAL.operacional] });
    const absoluto = Math.max(16.2, ...linhas.map((l) => l.valores[0] + l.valores[1]));
    return (
      <>
        <p data-media-tabela="" className="mb-3 text-base">
          <strong>{`Média geral desta tabela: ${reais(GERAL.diaria)}`}</strong>
          {` por cabeça por dia, a soma das médias nutricional (${reais(GERAL.nutricional)}) e operacional (${reais(GERAL.operacional)}). Na Tabela 29, a diária declarada pelas propriedades tem média de `}
          <strong>{reais(DIARIA_DECLARADA)}</strong>: cada custo foi informado por um conjunto diferente de propriedades.
        </p>
        <Empilhado
          linhas={linhas}
          series={['Nutricional', 'Operacional']}
          classes={[0, 1]}
          ufsDestaque={ctx.ufs}
          absoluto={absoluto}
          prefixo=""
          casas={2}
          minimoRotulo={15}
          detalhe="destaque"
          semNota
        />
      </>
    );
  },
});

const FIGURA_65 = definirFigura({
  capitulo: 'custos',
  fig: 'Figura 65',
  conclusao: () => (
    <>
      Ao contrário do que se espera, o confinamento maior <strong>não</strong> dilui o custo operacional: ele sobe de R$ 1,79 nos
      de até 2 mil cabeças para <strong>R$ 2,79</strong> nos acima de 20 mil, 56% a mais por cabeça/dia. Estrutura, equipe e
      logística pesam mais que a escala.
    </>
  ),
  grafico: (ctx, bruta) => {
    const [itens, opcoes] = bruta.chamadas[0].args as [{ l: string; v: number }[], { unit: string; pre: string; dec: number; lw: string; max: number }];
    // A faixa de porte do produtor (pela capacidade estática) sai em destaque, como o `hl` do HTML.
    const faixa = faixaDePorte(ctx.valor('extras.capacidade'), LIMITES_DE_PORTE_5);
    return (
      <Barras
        itens={itens.map((i, n) => ({ rotulo: i.l, valor: i.v, destaque: n === faixa }))}
        ufsDestaque={ctx.ufs}
        unidade={opcoes.unit}
        prefixo={opcoes.pre}
        casas={opcoes.dec}
        larguraRotulo={opcoes.lw}
        max={opcoes.max}
      />
    );
  },
});

/** Capítulo "Custos" do HTML do cliente, na ordem em que lá aparecem. Réguas e custos por estado vêm de `base2026`. */
export const FIGURAS_CUSTOS: FiguraDef[] = [TABELA_29, FIGURA_60, FIGURA_65];

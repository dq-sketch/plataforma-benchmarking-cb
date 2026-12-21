import { Fragment, useState } from 'react';
import type { FiguraBruta } from '../../data/relatorio/tipos';
import { formatarNumero } from '../../lib/formato';
import { ehDestaque } from '../../lib/graficos';
import type { LinhaFaixa } from '../../lib/regua';
import type { ContextoFigura, FiguraDef } from '../../lib/selecao';
import { Destaque, porEstado } from '../../lib/textos';
import { Faixas } from '../graficos/Faixas';
import { definirFigura } from './definir';
import { desenharChamadas } from './desenhar';
import { Subtitulo } from './pecas';
import { BOTAO } from './por-estado';

/** Linha de `D.lot` do HTML: estado e, para as águas e a seca, [mínimo, média, mediana, máximo] da lotação em m² por animal. */
type LinhaLotacao = readonly [string, readonly number[], readonly number[]];

const PERIODOS = [
  { id: 'aguas', rotulo: 'Águas', indice: 1 },
  { id: 'seca', rotulo: 'Seca', indice: 2 },
] as const;

const m2 = (v: number) => `${formatarNumero(v, 1)} m²`;

/**
 * Espaço por animal por estado, com os botões Águas e Seca (`aria-pressed`, começa nas águas): o HTML redesenha as
 * faixas com os números do período escolhido. Os números vêm de `D.lot`; a escala (`max`, unidade, casas) é a do `spans` do JSON.
 */
function EspacoPorAnimal({ ctx, bruta }: { ctx: ContextoFigura; bruta: FiguraBruta }) {
  const [periodo, setPeriodo] = useState<(typeof PERIODOS)[number]['id']>('aguas');
  const escolhido = PERIODOS.find((p) => p.id === periodo) ?? PERIODOS[0];
  const spans = bruta.chamadas.find((c) => c.motor === 'spans');
  const opcoes = (spans?.args[1] ?? {}) as { max?: number; u?: string; d?: number };
  const linhas: LinhaFaixa[] = (ctx.D.lot as LinhaLotacao[]).map((r) => {
    const [min, media, , max] = r[escolhido.indice];
    return { rotulo: r[0], min, media, max, destaque: ehDestaque(r[0], ctx.ufs) };
  });
  return (
    <>
      <div role="group" aria-label="Período" className="mb-3 flex flex-wrap gap-2" data-periodos="">
        {PERIODOS.map((p) => (
          <button key={p.id} type="button" aria-pressed={p.id === periodo} onClick={() => setPeriodo(p.id)} className={BOTAO}>
            {p.rotulo}
          </button>
        ))}
      </div>
      <Faixas linhas={linhas} unidade={opcoes.u ?? ''} casas={opcoes.d ?? 1} max={opcoes.max} />
    </>
  );
}

const TABELA_POR_ESTADO = definirFigura({
  capitulo: 'infra',
  fig: 'Tabela por estado',
  conclusao: ({ ufs, D }) => (
    <>
      Na seca, quando os currais enchem, o espaço por animal encolhe em quase todos os estados: no MT a média cai de 48,6 para
      23,6 m². O Paraná é a exceção.
      {porEstado(D.lot as LinhaLotacao[], ufs, (uf, r) => (
        <Fragment>
          Em <Destaque>{uf}</Destaque>, {m2(r[1][1])} nas águas e {m2(r[2][1])} na seca.
        </Fragment>
      ))}
    </>
  ),
  grafico: (ctx, bruta) => <EspacoPorAnimal ctx={ctx} bruta={bruta} />,
});

const FIGURA_105 = definirFigura({
  capitulo: 'infra',
  fig: 'Figura 105',
  conclusao: () => (
    <>
      <strong>42,3%</strong> dos currais não têm calçamento no pé de cocho, justamente onde o boi passa o dia. Só 11,4% têm currais
      100% concretados.
    </>
  ),
});

const FIGURA_107 = definirFigura({
  capitulo: 'infra',
  fig: 'Figura 107',
  conclusao: () => (
    <>
      O quadro se repete no bebedouro: <strong>43,1%</strong> sem calçamento.
    </>
  ),
});

const FIGURAS_109_E_111 = definirFigura({
  capitulo: 'infra',
  fig: 'Figuras 109 e 111',
  conclusao: () => (
    <>
      Cobertura ainda é exceção: <strong>75%</strong> dos cochos e <strong>82,4%</strong> das baias são totalmente descobertos.
    </>
  ),
  // Cabeçalhos "Cocho" e "Baia" (`custom` do HTML) entre as duas roscas, na ordem original.
  grafico: (ctx, bruta) => desenharChamadas(bruta.chamadas, ctx, {}, [<Subtitulo>Cocho</Subtitulo>, <Subtitulo>Baia</Subtitulo>]),
});

const FIGURA_113 = definirFigura({
  capitulo: 'infra',
  fig: 'Figura 113',
  conclusao: () => (
    <>
      A maioria depende só da <strong>declividade do terreno</strong> (39%) ou dela com canaletas no próprio solo (34,1%).{' '}
      <strong>13%</strong> não têm drenagem alguma.
    </>
  ),
});

const FIGURAS_116_E_117 = definirFigura({
  capitulo: 'infra',
  fig: 'Figuras 116 e 117',
  conclusao: () => (
    <>
      <strong>95,9%</strong> coletam e aproveitam os dejetos. Entre os que enriquecem o resíduo, a <strong>composteira</strong>{' '}
      (52,3%) e a <strong>esterqueira</strong> (47,7%) dividem a preferência.
    </>
  ),
  grafico: (ctx, bruta) => desenharChamadas(bruta.chamadas, ctx, {}, [<Subtitulo>Coleta</Subtitulo>, <Subtitulo>Enriquecimento do resíduo</Subtitulo>]),
});

const FIGURA_123 = definirFigura({
  capitulo: 'infra',
  fig: 'Figura 123',
  conclusao: () => (
    <>
      Quem confina <strong>o ano todo</strong> investe mais em todos os itens: 66% têm calçamento no pé de cocho, contra 35,3% de
      quem faz um ou dois ciclos.
    </>
  ),
});

const FIGURA_124 = definirFigura({
  capitulo: 'infra',
  fig: 'Figura 124',
  conclusao: () => (
    <>
      <strong>Balança rodoviária</strong> é quase universal (77,1%). Sombreamento e ruas pavimentadas ficam abaixo de 18%: são os
      itens com mais espaço para avançar.
    </>
  ),
});

/** Capítulo "Infraestrutura e ambiente" do HTML do cliente (8 figuras), na ordem em que aparecem lá. */
export const FIGURAS_INFRA: FiguraDef[] = [
  TABELA_POR_ESTADO,
  FIGURA_105,
  FIGURA_107,
  FIGURAS_109_E_111,
  FIGURA_113,
  FIGURAS_116_E_117,
  FIGURA_123,
  FIGURA_124,
];

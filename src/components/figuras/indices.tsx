import { Fragment } from 'react';
import type { Estatistica } from '../../data/tipos';
import { formatarNumero } from '../../lib/formato';
import type { FiguraDef } from '../../lib/selecao';
import { Destaque, porEstado } from '../../lib/textos';
import { FraseVoce } from '../FraseVoce';
import { definirFigura, figuraBruta } from './definir';
import { desenharChamadas } from './desenhar';
import { TabelaPorEstado } from './por-estado';
import { BlocoReguas, itensDaTabela } from './reguas';

/** Linha de `D.mort` do HTML: estado, mínimo, média, mediana e máximo da mortalidade anual (%). */
type LinhaMortalidade = readonly [string, number, number, number, number];

const pc = (v: number, casas: number) => `${formatarNumero(v, casas)}%`;

/** Réguas da Tabela 18 que a página mostra (pesos; as idades saíram da ferramenta). A busca usa a mesma lista. */
export const CHAVES_TABELA_18: readonly string[] = ['pe', 'ps'];

const TABELA_18 = definirFigura({
  capitulo: 'indices',
  fig: 'Tabela 18',
  conclusao: () => (
    <>
      O macho típico entra com <strong>380 kg</strong> e sai com <strong>551 kg</strong>. Atenção ao{' '}
      <Destaque>peso máximo de entrada: 455,2 kg</Destaque>. É o <strong>teto</strong> da amostra, não a referência: nenhum
      confinamento declarou entrada média acima disso, e a maioria trabalha perto dos 380 kg.
    </>
  ),
  grafico: (ctx, bruta) => (
    <div className="flex flex-col gap-6">
      <BlocoReguas
        titulo="Machos"
        itens={itensDaTabela(bruta, 'machos', CHAVES_TABELA_18)}
        ctx={ctx}
        rodape="Pesos: Tabela 18 do relatório."
      />
      <BlocoReguas
        titulo="Fêmeas"
        itens={itensDaTabela(bruta, 'femeas', CHAVES_TABELA_18)}
        ctx={ctx}
        rodape="Pesos: Tabela 19 do relatório."
      />
    </div>
  ),
});

const INDICADORES_DA_TABELA_20 = ['dias', 'cms', 'gmd', 'gmc', 'ca', 'eb', 'rc'];
// Indicadores que o HTML usa para saber se o produtor preencheu "algo de desempenho" (machos); aqui, machos ou fêmeas.
const PREENCHIDOS = ['gmd', 'gmc', 'eb', 'ca', 'rc'];

const TABELA_20 = definirFigura({
  capitulo: 'indices',
  fig: 'Tabela 20',
  conclusao: (ctx) => {
    const preencheu = PREENCHIDOS.some((id) => ctx.valor(`machos.${id}`) !== null || ctx.valor(`femeas.${id}`) !== null);
    return (
      <>
        Este é o quadro mais importante do estudo. O macho médio fica <strong>108 dias</strong> no cocho, consome{' '}
        <strong>10,4 kg de MS</strong> por dia, ganha <strong>1,6 kg</strong> de peso vivo e <strong>1,1 kg</strong> de carcaça por dia,
        gasta <strong>147 kg de MS por arroba</strong> e rende <strong>55,8%</strong>. A distância entre o melhor e o pior é
        grande: a eficiência biológica vai de 114 a 197 kg MS/@.
        {preencheu
          ? ' Os seus números estão marcados com o losango preto.'
          : ' Preencha "Seus índices" logo acima para ver onde você está.'}
      </>
    );
  },
  grafico: (ctx, bruta) => (
    <div className="flex flex-col gap-6">
      <BlocoReguas titulo="Machos" itens={itensDaTabela(bruta, 'machos', INDICADORES_DA_TABELA_20)} ctx={ctx} />
      <BlocoReguas titulo="Fêmeas" itens={itensDaTabela(bruta, 'femeas', INDICADORES_DA_TABELA_20)} ctx={ctx} />
    </div>
  ),
});

const PARA_ENTENDER = definirFigura({
  capitulo: 'indices',
  fig: 'Para entender',
  conclusao: () => (
    <>
      É quantos <strong>quilos de matéria seca</strong> o animal consome para produzir <strong>uma arroba de carcaça</strong>.
      Quanto <strong>menor</strong>, melhor.
    </>
  ),
  grafico: () => (
    <div className="flex flex-col gap-3 text-base">
      <p>
        Ela piora quando o animal fica mais pesado e mais tempo no cocho, porque uma parte maior do ganho vira gordura, que custa
        mais energia. Também depende de <strong>categoria e genética</strong> (fêmeas e animais precoces depositam gordura antes;
        cruzados e machos inteiros convertem melhor), da <strong>densidade energética</strong> da dieta, do processamento do
        grão, da sanidade e da qualidade da reposição.
      </p>
      <p>
        Por isso a comparação entre propriedades precisa considerar a realidade de cada uma: nível tecnológico e perfil dos
        animais.
      </p>
    </div>
  ),
});

const TABELA_POR_ESTADO = definirFigura({
  capitulo: 'indices',
  fig: 'Tabela por estado',
  // A conclusão muda com o indicador e o grupo escolhidos: mora dentro de `TabelaPorEstado`, junto dos botões.
  conclusao: () => null,
  grafico: (ctx) => <TabelaPorEstado ctx={ctx} />,
});

/** Mortalidade anual: sem contrapartida em `base2026`; os números são os do HTML (linha "Geral" da Tabela 38). */
function estatisticaDeMortalidade(): Estatistica {
  const spans = figuraBruta('indices', 'Tabela 38').chamadas[0].args[0] as { uf: string; min: number; mean: number; med: number; max: number }[];
  const geral = spans.find((r) => r.uf === 'Geral');
  if (!geral) throw new Error('Tabela 38 sem a linha Geral');
  return { min: geral.min, media: geral.mean, mediana: geral.med, max: geral.max, q1: null, q3: null, n: null };
}

/** Aviso dentro do cartão da Tabela 38: a mortalidade não está no tópico 3.6, então vem só da releitura em gráficos do cliente. */
export const NOTA_MORTALIDADE_NAO_CONFERIDA =
  'Dado do estudo do Confina Brasil ainda não conferido com o relatório oficial (fora do tópico 3.6).';

const TABELA_38 = definirFigura({
  capitulo: 'indices',
  fig: 'Tabela 38',
  conclusao: (ctx) => {
    const mort = ctx.D.mort as LinhaMortalidade[];
    const sua = ctx.valor('mort');
    return (
      <>
        A mortalidade média é de <strong>0,43%</strong> ao ano (mediana 0,32%). O pior caso da amostra chegou a 1,30%.
        {porEstado(mort, ctx.ufs, (uf, r) => (
          <Fragment>
            Em <Destaque>{uf}</Destaque>, média de {pc(r[2], 2)}
            {r[2] < 0.43 ? ', abaixo da' : r[2] > 0.43 ? ', acima da' : ', igual à'} média geral.
          </Fragment>
        ))}
        {sua !== null && ` A sua é de ${pc(sua, 2)}.`}
      </>
    );
  },
  grafico: (ctx, bruta) => (
    <div className="flex flex-col gap-3">
      {desenharChamadas(bruta.chamadas, ctx, { semNota: true })}
      <p className="rounded-chip border-2 border-dashed border-trilha p-3 text-base" data-nota-nao-conferida="">
        {NOTA_MORTALIDADE_NAO_CONFERIDA}
      </p>
      <FraseVoce
        indicador={{ unidade: '%', casas: 2, direcao: 'menor' }}
        valor={ctx.valor('mort')}
        estatistica={estatisticaDeMortalidade()}
      />
    </div>
  ),
});

const FIGURA_58 = definirFigura({
  capitulo: 'indices',
  fig: 'Figura 58',
  conclusao: () => (
    <>
      Depois do vale de 2021 e 2022 (1,50 kg), o GMD subiu para a casa de <strong>1,60 kg/dia</strong> em 2023 e está estável
      desde então. O ganho de peso vivo parou de evoluir; a fronteira agora é converter melhor em carcaça.
    </>
  ),
});

const FIGURA_59 = definirFigura({
  capitulo: 'indices',
  fig: 'Figura 59',
  conclusao: () => (
    <>
      O rendimento de carcaça chegou a <strong>55,8%</strong> em 2026, o maior valor da série, depois de seis edições praticamente
      paradas, entre 55,0% e 55,7%.
    </>
  ),
});

const FIGURA_56 = definirFigura({
  capitulo: 'indices',
  fig: 'Figura 56',
  conclusao: () => (
    <>
      A <strong>eficiência biológica</strong> é o indicador mais lembrado (52,1%) e o mais citado como principal (33,3%). GMC e
      GMD vêm logo atrás. O foco migrou do ganho de peso vivo para o que de fato se vende: <strong>a arroba</strong>.
    </>
  ),
});

/** Capítulo "Índices técnicos" do HTML do cliente, na ordem do `ORD` de lá. Réguas e médias por estado vêm de `base2026`. */
export const FIGURAS_INDICES: FiguraDef[] = [
  TABELA_18,
  TABELA_20,
  PARA_ENTENDER,
  TABELA_POR_ESTADO,
  TABELA_38,
  FIGURA_58,
  FIGURA_59,
  FIGURA_56,
];

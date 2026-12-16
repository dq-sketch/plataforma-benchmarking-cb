import { Fragment, useState, type ReactNode } from 'react';
import { base2026, mediaGeralEstados } from '../../data/base';
import { indicadorPorId } from '../../data/indicadores';
import type { IndicadorId } from '../../data/tipos';
import { montarBarras } from '../../lib/estados';
import { formatarNumero } from '../../lib/formato';
import type { ItemBarra } from '../../lib/graficos';
import type { ContextoFigura } from '../../lib/selecao';
import { Destaque, listaPt } from '../../lib/textos';
import { Barras } from '../graficos/Barras';

/** Um indicador do seletor da "Tabela por estado" (o `MET` do HTML do cliente). */
export interface MetricaPorEstado {
  /** Chave do HTML (`pe`, `gmd`...), só para conferir com o gabarito. */
  chave: string;
  id: IndicadorId;
  /** Texto do botão. */
  rotulo: string;
  /** Unidade como o HTML escreve nesta tabela ("kg/dia" para GMD, GMC e CMS). */
  unidade: string;
  casas: number;
}

/** Na ordem dos botões do HTML. A direção (maior/menor/neutro) vem de `INDICADORES`, igual à do HTML. */
export const METRICAS_POR_ESTADO: readonly MetricaPorEstado[] = [
  { chave: 'pe', id: 'peso_entrada', rotulo: 'Peso de entrada', unidade: 'kg', casas: 1 },
  { chave: 'ps', id: 'peso_saida', rotulo: 'Peso de saída', unidade: 'kg', casas: 1 },
  { chave: 'dias', id: 'dias_cocho', rotulo: 'Dias de cocho', unidade: 'dias', casas: 1 },
  { chave: 'gmd', id: 'gmd', rotulo: 'GMD', unidade: 'kg/dia', casas: 2 },
  { chave: 'gmc', id: 'gmc', rotulo: 'GMC', unidade: 'kg/dia', casas: 2 },
  { chave: 'cms', id: 'cms', rotulo: 'Consumo de MS', unidade: 'kg/dia', casas: 1 },
  { chave: 'eb', id: 'eb', rotulo: 'Eficiência biológica', unidade: 'kg MS/@', casas: 1 },
  { chave: 'rc', id: 'rc', rotulo: 'Rendimento de carcaça', unidade: '%', casas: 1 },
];

export type GrupoPorEstado = 'machos' | 'femeas';

const GRUPOS: readonly { id: GrupoPorEstado; rotulo: string }[] = [
  { id: 'machos', rotulo: 'Machos' },
  { id: 'femeas', rotulo: 'Fêmeas' },
];

const PADRAO = METRICAS_POR_ESTADO.find((m) => m.id === 'eb') ?? METRICAS_POR_ESTADO[0];

const SENTIDO = { maior: 1, menor: -1, neutro: 0 } as const;

const BOTAO =
  'inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center rounded-chip border-2 border-fundo-2 px-4 text-base font-bold text-texto-escuro hover:bg-trilha aria-pressed:bg-fundo-2 aria-pressed:text-texto';

/**
 * Texto de conclusão da "Tabela por estado" para um grupo e um indicador (o `tk` do HTML): a média geral e, para cada
 * estado selecionado, o valor e se é melhor ou pior que a média (indicador neutro não recebe julgamento). Os números
 * vêm de `base2026`. Fica junto do seletor porque muda com o indicador escolhido.
 */
export function conclusaoPorEstado(ctx: ContextoFigura, grupo: GrupoPorEstado, m: MetricaPorEstado): ReactNode {
  const sentido = SENTIDO[indicadorPorId(m.id).direcao];
  const geral = mediaGeralEstados(base2026, grupo, m.id);
  const numero = (v: number) => `${formatarNumero(v, m.casas)} ${m.unidade}`;
  return (
    <>
      Escolha o indicador. A média geral de <strong>{m.rotulo.toLowerCase()}</strong>
      {geral !== null && (
        <>
          {' '}
          é <strong>{numero(geral)}</strong>
        </>
      )}
      {sentido !== 0 && ` e, aqui, ${sentido > 0 ? 'maior' : 'menor'} é melhor`}.
      {ctx.ufs.map((uf) => {
        const celula = base2026.estados[grupo][uf]?.[m.id];
        const valor = celula?.valor ?? null;
        if (valor === null) {
          return (
            <Fragment key={uf}>
              {' '}
              <Destaque>{uf}</Destaque> não informou este indicador.
            </Fragment>
          );
        }
        let comparacao = '';
        if (sentido !== 0 && geral !== null) {
          const lado = (valor - geral) * sentido;
          comparacao = ` (${lado > 0 ? 'melhor' : lado < 0 ? 'pior' : 'igual'} que a média${celula?.amostraReduzida ? '; amostra reduzida' : ''})`;
        }
        return (
          <Fragment key={uf}>
            {' '}
            <Destaque>{uf}</Destaque>: {numero(valor)}
            {comparacao}.
          </Fragment>
        );
      })}
    </>
  );
}

/** Barras por estado de um indicador e grupo: `montarBarras` (melhor no topo), "Você" só com o número do mesmo grupo. */
function BarrasPorEstado({
  ctx,
  grupo,
  m,
  aoEscolher,
}: {
  ctx: ContextoFigura;
  grupo: GrupoPorEstado;
  m: MetricaPorEstado;
  aoEscolher: (id: IndicadorId) => void;
}) {
  const indicador = indicadorPorId(m.id);
  const voce = ctx.valor(`${grupo}.${m.id}`);
  const { barras, mediaGeral, ufsSemDado } = montarBarras(base2026, grupo, indicador, voce, null);
  const itens: ItemBarra[] = barras.map((b) =>
    b.tipo === 'voce'
      ? { rotulo: 'Você', valor: b.valor, voce: true }
      : { rotulo: `${b.rotulo}${b.amostraReduzida ? '*' : ''}`, valor: b.valor, uf: b.rotulo },
  );
  // Como no HTML: o eixo vai do maior valor (com o do produtor) + 4%; a média geral não entra na conta.
  const max = barras.length > 0 ? Math.max(...barras.map((b) => b.valor)) * 1.04 : undefined;
  const faltam = ctx.ufs.filter((u) => ufsSemDado.includes(u));
  return (
    <>
      <div data-grafico-estado="">
        <div role="group" aria-label="Indicador" className="mb-3 flex flex-wrap gap-2" data-indicadores="">
          {METRICAS_POR_ESTADO.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === m.id} onClick={() => aoEscolher(x.id)} className={BOTAO}>
              {x.rotulo}
            </button>
          ))}
        </div>
        <Barras
          itens={itens}
          ufsDestaque={ctx.ufs}
          unidade={m.unidade === '%' ? '%' : ''}
          casas={m.casas}
          media={mediaGeral === null ? undefined : { valor: mediaGeral, rotulo: `Média geral (${m.unidade})` }}
          larguraRotulo="3.4em"
          max={max}
          semNota
        />
        <p className="mt-3 text-sm">
          {`Ordenado do ${indicador.direcao === 'neutro' ? 'maior para o menor' : 'melhor para o pior'}. Barras começam em zero; diferenças entre estados são pequenas em escala absoluta.`}
        </p>
      </div>
      {faltam.length > 0 && (
        <p data-sem-dado="" className="mt-2 text-base">
          <Destaque>{listaPt(faltam)}</Destaque> não {faltam.length > 1 ? 'aparecem' : 'aparece'} neste recorte.
        </p>
      )}
    </>
  );
}

/**
 * "Tabela por estado": seletor de grupo (machos ou fêmeas) e de indicador (8 botões com `aria-pressed`), a conclusão
 * do indicador escolhido e as barras por estado, com a barra "Você" e os estados selecionados em destaque. Machos e
 * fêmeas nunca aparecem no mesmo gráfico.
 */
export function TabelaPorEstado({ ctx }: { ctx: ContextoFigura }) {
  const [grupo, setGrupo] = useState<GrupoPorEstado>('machos');
  const [escolhido, setEscolhido] = useState<IndicadorId>(PADRAO.id);
  const m = METRICAS_POR_ESTADO.find((x) => x.id === escolhido) ?? PADRAO;
  return (
    <>
      <p data-conclusao-estado="" className="mb-4 text-lg">
        {conclusaoPorEstado(ctx, grupo, m)}
      </p>
      <div role="group" aria-label="Grupo" className="mb-3 flex flex-wrap gap-2">
        {GRUPOS.map((g) => (
          <button key={g.id} type="button" aria-pressed={grupo === g.id} onClick={() => setGrupo(g.id)} className={BOTAO}>
            {g.rotulo}
          </button>
        ))}
      </div>
      <BarrasPorEstado ctx={ctx} grupo={grupo} m={m} aoEscolher={setEscolhido} />
    </>
  );
}

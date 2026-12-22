import { Fragment, useState, type ReactNode } from 'react';
import { base2026, mediaGeralEstados } from '../../data/base';
import { indicadorPorId } from '../../data/indicadores';
import type { IndicadorId } from '../../data/tipos';
import { montarBarras } from '../../lib/estados';
import { comUnidade, formatarNumero } from '../../lib/formato';
import { comFolgaDoEixo, type ItemBarra } from '../../lib/graficos';
import { numeroDoVoce, procedenciaDoVoce, sufixoDeOrigem, type ProcedenciaVoce } from '../../lib/origem';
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
  /** Como o nome entra no meio de uma frase ("peso de entrada", "GMD", "consumo de MS"). */
  naFrase: string;
  /** Unidade como o HTML escreve nesta tabela ("kg/dia" para GMD, GMC e CMS). */
  unidade: string;
  casas: number;
}

type MetricaBase = Omit<MetricaPorEstado, 'casas'>;

const METRICAS_BASE: readonly MetricaBase[] = [
  { chave: 'pe', id: 'peso_entrada', rotulo: 'Peso de entrada', naFrase: 'peso de entrada', unidade: 'kg' },
  { chave: 'ps', id: 'peso_saida', rotulo: 'Peso de saída', naFrase: 'peso de saída', unidade: 'kg' },
  { chave: 'dias', id: 'dias_cocho', rotulo: 'Dias de cocho', naFrase: 'dias de cocho', unidade: 'dias' },
  { chave: 'gmd', id: 'gmd', rotulo: 'GMD', naFrase: 'GMD', unidade: 'kg/dia' },
  { chave: 'gmc', id: 'gmc', rotulo: 'GMC', naFrase: 'GMC', unidade: 'kg/dia' },
  { chave: 'cms', id: 'cms', rotulo: 'Consumo de MS', naFrase: 'consumo de MS', unidade: 'kg/dia' },
  { chave: 'eb', id: 'eb', rotulo: 'Eficiência biológica', naFrase: 'eficiência biológica', unidade: 'kg MS/@' },
  { chave: 'rc', id: 'rc', rotulo: 'Rendimento de carcaça', naFrase: 'rendimento de carcaça', unidade: '%' },
];

export type GrupoPorEstado = 'machos' | 'femeas';

const GRUPOS: readonly { id: GrupoPorEstado; rotulo: string }[] = [
  { id: 'machos', rotulo: 'Machos' },
  { id: 'femeas', rotulo: 'Fêmeas' },
];

/** Na ordem dos botões do HTML. Direção (maior/menor/neutro) e casas decimais vêm de `INDICADORES` (as do relatório). */
export const METRICAS_POR_ESTADO: readonly MetricaPorEstado[] = METRICAS_BASE.map((m) => ({
  ...m,
  casas: indicadorPorId(m.id).casas,
}));

const PADRAO = METRICAS_POR_ESTADO.find((m) => m.id === 'eb') ?? METRICAS_POR_ESTADO[0];

const SENTIDO = { maior: 1, menor: -1, neutro: 0 } as const;

/** Botão de seletor (indicador, grupo, período): contorno, 48 px de altura mínima, preenchido quando pressionado. */
export const BOTAO =
  'inline-flex min-h-12 min-w-12 max-w-full cursor-pointer items-center justify-center text-center wrap-anywhere rounded-chip border-2 border-fundo-2 px-4 text-base font-bold text-texto-escuro hover:bg-trilha aria-pressed:bg-fundo-2 aria-pressed:text-texto';

/**
 * Texto de conclusão da "Tabela por estado" para um grupo e um indicador (o `tk` do HTML): a média geral e, para cada
 * estado selecionado, o valor e se é melhor ou pior que a média (indicador neutro não recebe julgamento). Os números
 * vêm de `base2026`. Fica junto do seletor porque muda com o indicador escolhido.
 */
export function conclusaoPorEstado(ctx: ContextoFigura, grupo: GrupoPorEstado, m: MetricaPorEstado): ReactNode {
  const sentido = SENTIDO[indicadorPorId(m.id).direcao];
  const geral = mediaGeralEstados(base2026, grupo, m.id);
  const numero = (v: number) => comUnidade(formatarNumero(v, m.casas), m.unidade);
  return (
    <>
      Escolha o indicador. A média geral de <strong>{m.naFrase}</strong>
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
          comparacao = ` (${lado > 0 ? 'melhor que a média' : lado < 0 ? 'pior que a média' : 'igual à média'}${celula?.amostraReduzida ? '; amostra reduzida' : ''})`;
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

/** Largura da coluna dos rótulos: o "Você" calculado (ou aceito) tem rótulo mais longo e quebra em duas linhas. */
function larguraDoRotuloVoce(p: ProcedenciaVoce): string {
  if (p.origem === 'aceito') return p.aproximado ? '15em' : '12em';
  if (p.origem === 'calculado') return p.aproximado ? '11em' : '7em';
  return '3.4em';
}

/** O número do produtor como ele digitou (nunca arredondado para as casas do relatório): "1,75" não vira "1,8". */
function textoDoVoce(valor: number, m: MetricaPorEstado, p: ProcedenciaVoce): string {
  return `${numeroDoVoce(valor, m.casas, p)}${m.unidade === '%' ? '%' : ''}`;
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
  const chaveVoce = `${grupo}.${m.id}`;
  const voce = ctx.valor(chaveVoce);
  const procedencia = procedenciaDoVoce(ctx, chaveVoce);
  const rotuloVoce = `Você${sufixoDeOrigem(procedencia.origem, procedencia.aproximado)}`;
  const { barras, mediaGeral, ufsSemDado } = montarBarras(base2026, grupo, indicador, voce, null);
  const itens: ItemBarra[] = barras.map((b) =>
    b.tipo === 'voce'
      ? { rotulo: rotuloVoce, valor: b.valor, voce: true, valorTexto: textoDoVoce(b.valor, m, procedencia) }
      : { rotulo: `${b.rotulo}${b.amostraReduzida ? '*' : ''}`, valor: b.valor, uf: b.rotulo },
  );
  // Como no HTML: o eixo vai do maior valor (com o do produtor) + 4%; a média geral não entra na conta.
  const max = barras.length > 0 ? comFolgaDoEixo(Math.max(...barras.map((b) => b.valor))) : undefined;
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
          larguraRotulo={larguraDoRotuloVoce(procedencia)}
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

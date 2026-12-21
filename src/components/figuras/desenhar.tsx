import { Fragment, type ReactNode } from 'react';
import type { Estatistica } from '../../data/tipos';
import type { ChamadaMotor } from '../../data/relatorio/tipos';
import {
  descricaoDaLinha,
  ehDestaque,
  textoDoRotulo,
  maximoDoEixo,
  type ItemBarra,
  type ItemGrupo,
  type LinhaEmpilhada,
  type ParteRosca,
} from '../../lib/graficos';
import type { LinhaFaixa } from '../../lib/regua';
import { ehCalculado, procedenciaDoVoce, sufixoDeOrigem } from '../../lib/origem';
import type { ContextoFigura } from '../../lib/selecao';
import { Barras } from '../graficos/Barras';
import { Empilhado } from '../graficos/Empilhado';
import { Faixas } from '../graficos/Faixas';
import { Grupos } from '../graficos/Grupos';
import { Linha } from '../graficos/Linha';
import { Regua } from '../graficos/Regua';
import { Rosca } from '../graficos/Rosca';

/** Rótulo da barra do produtor: o do HTML do cliente (a coluna dos rótulos é estreita em quase todas as figuras). */
export const ROTULO_VOCE = 'Você';

/** Rótulo da barra do produtor: "Você (calculado)" ou "Você (calculado, aproximado)" quando o número veio do cálculo opcional (texto, não só cor). */
export function rotuloDoVoce(ctx: ContextoFigura, chave: string | undefined): string {
  const p = procedenciaDoVoce(ctx, chave);
  return `${ROTULO_VOCE}${sufixoDeOrigem(p.origem, p.aproximado)}`;
}

/** A procedência do "Você" para `Barras` (nomes próprios: `produtorAproximado` e `casasProdutor`); digitado ou sem valor não leva nada. */
export function procedenciaParaBarras(ctx: ContextoFigura, chave: string | undefined) {
  const p = procedenciaDoVoce(ctx, chave);
  return ehCalculado(p.origem) ? { produtorAproximado: p.aproximado, casasProdutor: p.casasVoce } : {};
}

export interface OpcoesDesenho {
  /** A nota da figura já explica o asterisco (`notaExplicaAsterisco`): o gráfico não repete a legenda padrão. */
  semNota?: boolean;
}

/**
 * A nota da figura já explica o asterisco ("* Estados com amostra reduzida...", "* Base amostral menor que quatro
 * propriedades."): o cartão a imprime, então o gráfico não acrescenta a legenda padrão por cima dela.
 */
export function notaExplicaAsterisco(nota: string | null | undefined): boolean {
  return !!nota && nota.includes('*');
}

// Formatos dos `args` em `figuras.json` (o que o HTML do cliente passa a cada motor).
interface ItemBruto {
  l?: string;
  v: number | (number | null)[];
  uf?: string;
  c?: number;
  hl?: boolean;
}
interface OpcoesBars {
  unit?: string;
  dec?: number;
  pre?: string;
  avg?: { v: number; l: string };
  lw?: string;
  max?: number;
  sort?: 1 | -1;
  meKey?: string;
}
interface OpcoesGroups {
  unit?: string;
  dec?: number;
  pre?: string;
  cls?: number[];
  lw?: string;
  max?: number;
}
interface OpcoesStack {
  dec?: number;
  pre?: string;
  cls?: number[];
  lw?: string;
  min?: number;
  abs?: number;
  detail?: 'all' | 'hl' | 'none';
}
interface SerieBruta {
  n: string;
  c: number;
  v: number[];
  below?: boolean[];
}
interface OpcoesLine {
  min: number;
  max: number;
  dec: number;
  unit?: string;
  aria?: string;
}
interface FaixaBruta {
  l?: string;
  min: number;
  mean: number;
  med: number;
  max: number;
  u: string;
  d: number;
  k?: string;
}
interface SpanBruto {
  uf: string;
  min: number;
  mean: number;
  med: number;
  max: number;
}
interface OpcoesSpans {
  max: number;
  u: string;
  d: number;
  k?: string;
}
interface ParteBruta {
  l: string;
  v: number;
  c: number;
}

const rotulo = (l: string | undefined, uf?: string) => textoDoRotulo(l ?? uf ?? '');

function barras(args: unknown[], ctx: ContextoFigura, op: OpcoesDesenho): ReactNode {
  const itens = args[0] as ItemBruto[];
  const o = (args[1] ?? {}) as OpcoesBars;
  const valorProdutor = o.meKey ? ctx.valor(o.meKey) : null;
  // O HTML recalcula o máximo com o valor do produtor; um `max` já gravado no JSON (sem produtor) cresce junto.
  const max = maximoDoEixo(o.max, valorProdutor);
  const lista: ItemBarra[] = itens.map((i) => ({
    rotulo: rotulo(i.l, i.uf),
    valor: i.v as number,
    uf: i.uf,
    serie: i.c,
    destaque: !!i.hl,
  }));
  return (
    <Barras
      itens={lista}
      ufsDestaque={ctx.ufs}
      unidade={o.unit ?? '%'}
      casas={o.dec ?? 1}
      prefixo={o.pre ?? ''}
      media={o.avg ? { valor: o.avg.v, rotulo: textoDoRotulo(o.avg.l, ' ') } : undefined}
      larguraRotulo={o.lw}
      max={max}
      ordenar={o.sort}
      valorProdutor={valorProdutor}
      rotuloProdutor={rotuloDoVoce(ctx, o.meKey)}
      {...procedenciaParaBarras(ctx, o.meKey)}
      semNota={op.semNota}
    />
  );
}

function grupos(args: unknown[], ctx: ContextoFigura, op: OpcoesDesenho): ReactNode {
  const itens = args[0] as ItemBruto[];
  const series = args[1] as string[];
  const o = (args[2] ?? {}) as OpcoesGroups;
  const lista: ItemGrupo[] = itens.map((i) => ({
    rotulo: rotulo(i.l, i.uf),
    valores: i.v as (number | null)[],
    uf: i.uf,
    destaque: !!i.hl,
  }));
  return (
    <Grupos
      itens={lista}
      series={series.map((s) => textoDoRotulo(s, ' '))}
      classes={o.cls}
      ufsDestaque={ctx.ufs}
      unidade={o.unit ?? '%'}
      casas={o.dec ?? 1}
      prefixo={o.pre ?? ''}
      max={o.max}
      larguraRotulo={o.lw}
      semNota={op.semNota}
    />
  );
}

const DETALHE = { all: 'todos', hl: 'destaque', none: 'nenhum' } as const;

function empilhado(args: unknown[], ctx: ContextoFigura, op: OpcoesDesenho): ReactNode {
  const itens = args[0] as (ItemBruto & { v: number[] })[];
  const series = args[1] as string[];
  const o = (args[2] ?? {}) as OpcoesStack;
  const linhas: LinhaEmpilhada[] = itens.map((i) => ({
    rotulo: rotulo(i.l, i.uf),
    uf: i.uf,
    valores: i.v,
    destaque: !!i.hl,
  }));
  return (
    <Empilhado
      linhas={linhas}
      series={series.map((s) => textoDoRotulo(s, ' '))}
      classes={o.cls}
      ufsDestaque={ctx.ufs}
      minimoRotulo={o.min}
      casas={o.dec}
      prefixo={o.pre}
      absoluto={o.abs}
      detalhe={o.detail ? DETALHE[o.detail] : undefined}
      larguraRotulo={o.lw}
      semNota={op.semNota}
    />
  );
}

function linha(args: unknown[]): ReactNode {
  const eixoX = args[0] as string[];
  const series = args[1] as SerieBruta[];
  const o = args[2] as OpcoesLine;
  const unidade = o.unit ?? '';
  const nomes = series.map((s) => ({ nome: s.n, valores: s.v }));
  return (
    <Linha
      eixoX={eixoX}
      series={series.map((s) => ({ nome: s.n, classe: s.c, valores: s.v, abaixo: s.below }))}
      min={o.min}
      max={o.max}
      casas={o.dec}
      unidade={unidade}
      descricao={o.aria ?? descricaoDaLinha(eixoX, nomes, o.dec, unidade)}
    />
  );
}

function rosca(args: unknown[]): ReactNode {
  const partes: ParteRosca[] = (args[0] as ParteBruta[]).map((p) => ({ rotulo: textoDoRotulo(p.l, ' '), valor: p.v, classe: p.c }));
  return <Rosca partes={partes} />;
}

function reguas(args: unknown[], ctx: ContextoFigura): ReactNode {
  return (args[0] as FaixaBruta[]).map((r, i) => {
    const estatistica: Estatistica = { min: r.min, media: r.mean, mediana: r.med, max: r.max, q1: null, q3: null, n: null };
    return (
      <Regua
        key={`${i}-${r.l ?? ''}`}
        nome={textoDoRotulo(r.l ?? '', ' ')}
        unidade={r.u}
        casas={r.d}
        estatistica={estatistica}
        voce={r.k ? ctx.valor(r.k) : null}
        {...procedenciaDoVoce(ctx, r.k)}
      />
    );
  });
}

function faixas(args: unknown[], ctx: ContextoFigura): ReactNode {
  const itens = args[0] as SpanBruto[];
  const o = args[1] as OpcoesSpans;
  const linhas: LinhaFaixa[] = itens.map((r) => ({
    rotulo: r.uf,
    min: r.min,
    media: r.mean,
    max: r.max,
    destaque: ehDestaque(r.uf, ctx.ufs),
  }));
  return <Faixas linhas={linhas} unidade={o.u} casas={o.d} voce={o.k ? ctx.valor(o.k) : null} max={o.max} {...procedenciaDoVoce(ctx, o.k)} />;
}

/** Desenha uma chamada de motor do HTML do cliente (`figuras.json`) com o componente de gráfico equivalente. */
export function desenharChamada(c: ChamadaMotor, ctx: ContextoFigura, op: OpcoesDesenho = {}): ReactNode {
  switch (c.motor) {
    case 'bars':
      return barras(c.args, ctx, op);
    case 'groups':
      return grupos(c.args, ctx, op);
    case 'stack':
      return empilhado(c.args, ctx, op);
    case 'line':
      return linha(c.args);
    case 'donut':
      return rosca(c.args);
    case 'ranges':
      return reguas(c.args, ctx);
    case 'spans':
      return faixas(c.args, ctx);
    case 'custom':
      // HTML escrito à mão no cartão (botões, cabeçalhos, tabelas): quem registra a figura o monta à mão.
      return null;
  }
}

/**
 * Mapeador genérico: as chamadas de motor de uma figura (`figuras.json`) viram os componentes de gráfico, com os
 * estados em destaque de `ctx.ufs` e o número do produtor de `ctx.valor(meKey)` (só quando válido). Uma figura que
 * precise de algo mais passa o próprio `grafico` ao `definirFigura`.
 *
 * Chamadas `custom` (HTML escrito à mão no cartão do HTML do cliente) não viram nada sozinhas: a figura entrega as
 * peças em JSX, na ordem em que as chamadas `custom` aparecem em `figuras.json` (`pecasCustom`). Com peças, cada uma
 * abre um bloco que reúne os gráficos que vêm depois dela, até a próxima peça ("Cocho" + rosca, "Baia" + rosca).
 */
export function desenharChamadas(
  chamadas: readonly ChamadaMotor[],
  ctx: ContextoFigura,
  op: OpcoesDesenho = {},
  pecasCustom: readonly ReactNode[] = [],
): ReactNode {
  if (pecasCustom.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        {chamadas.map((c, i) => (
          <Fragment key={i}>{desenharChamada(c, ctx, op)}</Fragment>
        ))}
      </div>
    );
  }
  const blocos: { peca: ReactNode; graficos: ReactNode[] }[] = [];
  let proxima = 0;
  for (const c of chamadas) {
    if (c.motor === 'custom') {
      if (proxima >= pecasCustom.length) throw new Error('Faltam peças para as chamadas `custom` da figura');
      blocos.push({ peca: pecasCustom[proxima++], graficos: [] });
    } else {
      if (blocos.length === 0) blocos.push({ peca: null, graficos: [] });
      blocos[blocos.length - 1].graficos.push(desenharChamada(c, ctx, op));
    }
  }
  if (proxima !== pecasCustom.length) throw new Error('Sobram peças para as chamadas `custom` da figura');
  return (
    <div className="flex flex-col gap-6">
      {blocos.map((b, i) => (
        <div key={i} className="flex flex-col gap-2">
          {b.peca}
          {b.graficos.map((g, j) => (
            <Fragment key={j}>{g}</Fragment>
          ))}
        </div>
      ))}
    </div>
  );
}

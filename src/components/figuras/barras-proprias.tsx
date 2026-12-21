import type { FiguraBruta } from '../../data/relatorio/tipos';
import { maximoDoEixo, textoDoRotulo } from '../../lib/graficos';
import type { ContextoFigura } from '../../lib/selecao';
import { Barras } from '../graficos/Barras';
import { notaExplicaAsterisco, procedenciaParaBarras, ROTULO_VOCE, rotuloDoVoce } from './desenhar';

interface OpcoesDaBarra {
  unit?: string;
  dec?: number;
  pre?: string;
  avg?: { v: number; l: string };
  lw?: string;
  max?: number;
  sort?: 1 | -1;
  meKey?: string;
}

/**
 * Barras de uma figura do `figuras.json` com destaque decidido pela figura (faixa de porte pela capacidade, número de
 * tratos...), no lugar do `hl` do JSON, que sai sempre falso porque a extração roda sem números do produtor. O resto é
 * como no mapeador genérico: `meKey` vira a barra "Você" (só com número válido), a nota com asterisco dispensa a legenda
 * padrão e o máximo gravado cresce com o valor do produtor.
 */
export function barrasComDestaque(
  bruta: FiguraBruta,
  ctx: ContextoFigura,
  destacar: (indice: number) => boolean,
  /** Valor da barra "Você" quando a figura o calcula (Figura 129: capacidade ÷ colaboradores); sem isto vale o `meKey` do JSON. */
  valorCalculado?: number | null,
) {
  const [itens, opcoes] = bruta.chamadas[0].args as [{ l?: string; v: number; uf?: string; c?: number }[], OpcoesDaBarra?];
  const o = opcoes ?? {};
  const valorProdutor = valorCalculado !== undefined ? valorCalculado : o.meKey ? ctx.valor(o.meKey) : null;
  const max = maximoDoEixo(o.max, valorProdutor);
  return (
    <Barras
      itens={itens.map((i, n) => ({
        rotulo: textoDoRotulo(i.l ?? i.uf ?? ''),
        valor: i.v,
        uf: i.uf,
        serie: i.c,
        destaque: destacar(n),
      }))}
      ufsDestaque={ctx.ufs}
      unidade={o.unit ?? '%'}
      casas={o.dec ?? 1}
      prefixo={o.pre ?? ''}
      media={o.avg ? { valor: o.avg.v, rotulo: textoDoRotulo(o.avg.l, ' ') } : undefined}
      larguraRotulo={o.lw}
      max={max}
      ordenar={o.sort}
      valorProdutor={valorProdutor}
      rotuloProdutor={valorCalculado !== undefined ? ROTULO_VOCE : rotuloDoVoce(ctx, o.meKey)}
      {...(valorCalculado !== undefined ? {} : procedenciaParaBarras(ctx, o.meKey))}
      semNota={notaExplicaAsterisco(bruta.nota)}
    />
  );
}

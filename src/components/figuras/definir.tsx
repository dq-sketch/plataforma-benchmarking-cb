import type { ReactNode } from 'react';
import { DADOS } from '../../data/relatorio/dados';
import type { FiguraBruta } from '../../data/relatorio/tipos';
import type { ContextoFigura, FiguraDef } from '../../lib/selecao';
import { desenharChamadas, notaExplicaAsterisco } from './desenhar';

// Dados do HTML do cliente, já com a lista de correções de texto (`correcoes-texto.ts`).
export { DADOS };

export function figuraBruta(capitulo: string, fig: string): FiguraBruta {
  const f = DADOS.figuras.find((x) => x.capitulo === capitulo && x.fig === fig);
  if (!f) throw new Error(`Figura ${capitulo}:${fig} não existe em figuras.json`);
  return f;
}

interface Definicao {
  capitulo: string;
  fig: string;
  conclusao: FiguraDef['conclusao'];
  /** Gráfico próprio; sem isto, as chamadas do `figuras.json` são desenhadas pelo mapeador genérico. */
  grafico?: (ctx: ContextoFigura, bruta: FiguraBruta) => ReactNode;
}

/** Monta a figura com título, nota e dados do `figuras.json` (nada digitado à mão), mais o texto de conclusão. */
export function definirFigura({ capitulo, fig, conclusao, grafico }: Definicao): FiguraDef {
  const bruta = figuraBruta(capitulo, fig);
  const semNota = notaExplicaAsterisco(bruta.nota);
  return {
    capitulo,
    fig,
    titulo: bruta.titulo,
    nota: bruta.nota ?? undefined,
    conclusao,
    graficoProprio: !!grafico,
    grafico: (ctx) => (grafico ? grafico(ctx, bruta) : desenharChamadas(bruta.chamadas, ctx, { semNota })),
  };
}

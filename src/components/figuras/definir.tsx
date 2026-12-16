import type { ReactNode } from 'react';
import figurasJson from '../../data/relatorio/figuras.json';
import type { DadosBrutos, FiguraBruta } from '../../data/relatorio/tipos';
import type { ContextoFigura, FiguraDef } from '../../lib/selecao';
import { desenharChamadas, notaExplicaAsterisco } from './desenhar';

/** Dados do HTML do cliente (`npm run extrair-html`). Não conferidos contra o relatório: só o tópico 3.6 foi. */
export const DADOS = figurasJson as unknown as DadosBrutos;

export function figuraBruta(capitulo: string, fig: string): FiguraBruta {
  const f = DADOS.figuras.find((x) => x.capitulo === capitulo && x.fig === fig);
  if (!f) throw new Error(`Figura ${capitulo}:${fig} não existe em figuras.json`);
  return f;
}

interface Definicao {
  capitulo: string;
  fig: string;
  conclusao: FiguraDef['conclusao'];
  /** Nota própria, no lugar da do `figuras.json` (quando a figura mostra mais do que o HTML, ou deixa de reproduzir um trecho dele). */
  nota?: string;
  /** Gráfico próprio; sem isto, as chamadas do `figuras.json` são desenhadas pelo mapeador genérico. */
  grafico?: (ctx: ContextoFigura, bruta: FiguraBruta) => ReactNode;
}

/** Monta a figura com título, nota e dados do `figuras.json` (nada digitado à mão), mais o texto de conclusão. */
export function definirFigura({ capitulo, fig, conclusao, nota, grafico }: Definicao): FiguraDef {
  const bruta = figuraBruta(capitulo, fig);
  const semNota = notaExplicaAsterisco(bruta.nota);
  return {
    capitulo,
    fig,
    titulo: bruta.titulo,
    nota: nota ?? bruta.nota ?? undefined,
    conclusao,
    grafico: (ctx) => (grafico ? grafico(ctx, bruta) : desenharChamadas(bruta.chamadas, ctx, { semNota })),
  };
}

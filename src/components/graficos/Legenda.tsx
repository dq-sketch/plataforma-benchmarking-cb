import { formaDaSerie, NOTA_AMOSTRA_REDUZIDA } from '../../lib/graficos';
import { Marcador } from './Marcador';

/** Classes de fundo das 5 cores de série (nomes completos para o Tailwind encontrar). */
export const FUNDO_SERIE = ['bg-serie-0', 'bg-serie-1', 'bg-serie-2', 'bg-serie-3', 'bg-serie-4'] as const;

export function fundoDaSerie(indice: number): string {
  return FUNDO_SERIE[Number.isInteger(indice) && indice >= 0 && indice < FUNDO_SERIE.length ? indice : 0];
}

interface LegendaProps {
  series: string[];
  /** Cor (0 a 4) de cada série; sem isso, a série i usa a cor i. */
  classes?: number[];
  /** Amostra com a forma do marcador de cada série (gráfico de linha), em vez do quadrado de cor. */
  formas?: boolean;
}

/** Legenda das séries: amostra de cor + nome, na mesma ordem em que as barras aparecem em cada grupo. */
export function Legenda({ series, classes, formas = false }: LegendaProps) {
  return (
    <ul className="mb-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
      {series.map((nome, i) => (
        <li key={`${i}-${nome}`} className="inline-flex max-w-full items-center gap-1.5 wrap-anywhere">
          {formas ? (
            <svg viewBox="-7 -7 14 14" aria-hidden="true" data-amostra data-forma={formaDaSerie(i)} className="size-4 overflow-visible">
              <Marcador forma={formaDaSerie(i)} cx={0} cy={0} serie={classes?.[i] ?? i} />
            </svg>
          ) : (
            <span data-amostra aria-hidden="true" className={`inline-block size-3 rounded-sm ${fundoDaSerie(classes?.[i] ?? i)}`} />
          )}
          {nome}
        </li>
      ))}
    </ul>
  );
}

/** Nota "* Estados com amostra reduzida…", mostrada quando algum rótulo traz asterisco. */
export function NotaAmostraReduzida() {
  return <p className="mt-2.5 text-sm">{NOTA_AMOSTRA_REDUZIDA}</p>;
}

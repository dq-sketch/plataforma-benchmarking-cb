import { formatarNumero } from '../../lib/formato';
import { arcosRosca, RAIO_ROSCA, rotuloAcessivel, type ParteRosca } from '../../lib/graficos';
import { fundoDaSerie } from './Legenda';
import { tracoDaSerie } from './Marcador';

export interface RoscaProps {
  partes: ParteRosca[];
}

/**
 * Rosca em SVG com a lista ao lado (rótulo + percentual de cada fatia), como o motor `donut` do HTML do cliente.
 * Os arcos usam o total das partes, então a rosca fecha mesmo que os valores não somem 100. A fatia nunca depende só
 * da cor: cada uma tem rótulo e percentual na lista. O SVG é a imagem com nome; a lista não é lida duas vezes.
 */
export function Rosca({ partes }: RoscaProps) {
  const { arcos } = arcosRosca(partes);
  if (arcos.length === 0) return null;
  const pct = (v: number) => `${formatarNumero(v, 1)}%`;
  const nome = arcos.map((a) => `${rotuloAcessivel(a.rotulo)} ${pct(a.percentual)}`).join(', ');

  return (
    <div className="area-clara flex flex-nowrap items-center gap-x-6 gap-y-3 @max-estreito:flex-wrap">
      <svg
        viewBox="0 0 120 120"
        role="img"
        aria-label={nome}
        className="h-auto w-[min(10.625rem,38vw)] flex-none"
      >
        <circle cx={60} cy={60} r={RAIO_ROSCA} fill="none" strokeWidth={22} className="stroke-trilha" />
        {arcos.map((a, i) =>
          a.comprimento > 0 ? (
            <circle
              key={`${i}-${a.rotulo}`}
              data-arco=""
              cx={60}
              cy={60}
              r={RAIO_ROSCA}
              fill="none"
              strokeWidth={22}
              strokeDasharray={`${a.comprimento.toFixed(2)} ${(2 * Math.PI * RAIO_ROSCA).toFixed(2)}`}
              strokeDashoffset={a.deslocamento.toFixed(2)}
              transform="rotate(-90 60 60)"
              className={tracoDaSerie(a.classe)}
            />
          ) : null,
        )}
      </svg>
      <ul aria-hidden="true" className="m-0 flex min-w-0 flex-1 list-none flex-col gap-2 p-0 @max-estreito:basis-full">
        {arcos.map((a, i) => (
          <li key={`${i}-${a.rotulo}`} className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 text-sm leading-tight">
            <span data-amostra className={`mt-0.5 inline-block size-3.5 rounded-sm ${fundoDaSerie(a.classe)}`} />
            <span className="break-words whitespace-pre-line">{a.rotulo}</span>
            <b className="col-start-2 text-2xl font-semibold tabular-nums">{pct(a.percentual)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

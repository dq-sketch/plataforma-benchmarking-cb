import type { CSSProperties } from 'react';
import { comUnidade, formatarNumero } from '../../lib/formato';
import { valorProdutorValido } from '../../lib/graficos';
import { numeroDoVoce, sufixoDeOrigem, type Origem } from '../../lib/origem';
import { geometriaFaixas, type LinhaFaixa } from '../../lib/regua';

interface FaixasProps {
  linhas: LinhaFaixa[];
  unidade: string;
  casas: number;
  /** Número do produtor: traço vertical em todas as linhas, com o eixo esticado se for maior que todos. */
  voce?: number | null;
  /** Fixa o fim da escala (como o HTML do cliente faz em alguns gráficos); o eixo ainda cresce se algo passar dele. */
  max?: number;
  /** `calculado`: o "Você" veio do cálculo opcional e leva "(calculado)" em texto. */
  origem?: Origem;
  /** Só vale com `origem` calculado: "(calculado, aproximado)" e "≈" antes do número, em texto. */
  aproximado?: boolean;
  /** Casas do calculado (`casasExibicao`); sem isto o número usa as casas do indicador. */
  casasVoce?: number;
}

const posicao = (n: number) => n.toFixed(3);

/**
 * Uma faixa mín–máx por linha (por estado, por exemplo), com a média em círculo e o traço do "Você" (motor `spans()` do
 * HTML do cliente). O eixo vai de 0 até o maior valor × 1,03 e se estica até o produtor, sem aviso. Linha de estado
 * selecionado: faixa na cor de destaque, fundo suave, rótulo em negrito e "selecionado" no nome acessível.
 */
export function Faixas({ linhas, unidade, casas, voce, max, origem, aproximado = false, casasVoce }: FaixasProps) {
  if (linhas.length === 0) return null;
  const geo = geometriaFaixas(linhas, voce ?? null, max);
  const meu = valorProdutorValido(voce) ? voce : null;
  const n = (x: number) => comUnidade(formatarNumero(x, casas), unidade);
  const meuTexto = meu === null ? null : comUnidade(numeroDoVoce(meu, casas, { origem, aproximado, casasVoce }), unidade);

  return (
    <div className="area-clara @container">
      <p className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="inline-flex max-w-full items-center gap-1.5 wrap-anywhere">
          <i aria-hidden="true" className="inline-block h-2.5 w-5.5 rounded-full bg-serie-0" />
          mín. a máx.
        </span>
        <span className="inline-flex max-w-full items-center gap-1.5 wrap-anywhere">
          <i aria-hidden="true" className="inline-block size-3.5 rounded-full border-3 border-tinta bg-grafico" />
          média
        </span>
        {meuTexto !== null && (
          <span className="inline-flex max-w-full items-center gap-1.5 font-bold wrap-anywhere">
            <i aria-hidden="true" className="legenda-faixa-voce" />
            {`Você${sufixoDeOrigem(origem, aproximado)}`}: {meuTexto}
          </span>
        )}
      </p>
      <div className="flex flex-col gap-1">
        {linhas.map((l, i) => {
          const nome = `${l.rotulo}${l.destaque ? ', selecionado' : ''}: de ${n(l.min)} a ${n(l.max)}, média ${n(l.media)}`;
          return (
            <div
              key={`${i}-${l.rotulo}`}
              data-faixa-linha-externa=""
              data-destaque={l.destaque ? '' : undefined}
              className={`faixa-linha grid min-h-8 grid-cols-[3.4rem_minmax(0,1fr)_5.5rem] @max-estreito:grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5 rounded-chip px-1 ${
                l.destaque ? 'bg-destaque-estado-suave' : ''
              }`}
            >
              <span aria-hidden="true" className={`text-sm @max-estreito:col-start-1 @max-estreito:row-start-1 ${l.destaque ? 'font-bold text-destaque-estado' : ''}`}>
                {l.rotulo}
              </span>
              <span
                data-faixa-linha=""
                role="img"
                aria-label={meuTexto === null ? nome : `${nome}; você${sufixoDeOrigem(origem, aproximado)} ${meuTexto}`}
                className="faixa-trilha @max-estreito:col-span-2 @max-estreito:row-start-2"
              >
                <i
                  aria-hidden="true"
                  className="faixa-intervalo"
                  style={{ '--pos': posicao(geo.pos(l.min)), '--larg': posicao(geo.pos(l.max) - geo.pos(l.min)) } as CSSProperties}
                />
                <i aria-hidden="true" className="faixa-media" style={{ '--pos': posicao(geo.pos(l.media)) } as CSSProperties} />
                {geo.voce !== null && (
                  <i aria-hidden="true" data-voce-faixa="" className="faixa-voce" style={{ '--pos': posicao(geo.voce) } as CSSProperties} />
                )}
              </span>
              <span aria-hidden="true" className="text-right text-base font-bold whitespace-nowrap tabular-nums @max-estreito:col-start-2 @max-estreito:row-start-1">
                {n(l.media)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

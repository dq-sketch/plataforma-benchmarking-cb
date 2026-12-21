import type { CSSProperties } from 'react';
import { formatarNumero } from '../../lib/formato';
import { ehDestaque, fracaoCss, maximoGrupos, rotuloAcessivel, type ItemGrupo } from '../../lib/graficos';
import { fundoDaSerie, Legenda, NotaAmostraReduzida } from './Legenda';
import { GRAFICO_COM_LARGURA, LINHA_ROTULADA, ROTULO_DA_LINHA } from './linhas';

export interface GruposProps {
  itens: ItemGrupo[];
  /** Nome de cada série (uma barra por série em cada item). */
  series: string[];
  /** Cor (0 a 4) de cada série; sem isso, a série i usa a cor i. */
  classes?: number[];
  ufsDestaque: string[];
  unidade: string;
  casas: number;
  prefixo?: string;
  max?: number;
  larguraRotulo?: string;
  semNota?: boolean;
}

/**
 * Barras agrupadas, como o motor `groups` do HTML do cliente: um bloco por item com uma barra por série.
 * Estado selecionado: o bloco todo ganha faixa suave, rótulo em negrito na cor de destaque e "selecionado" no nome.
 */
export function Grupos({
  itens,
  series,
  classes,
  ufsDestaque,
  unidade,
  casas,
  prefixo = '',
  max: maxInformado,
  larguraRotulo = '40%',
  semNota = false,
}: GruposProps) {
  const max = maximoGrupos(itens, maxInformado);
  const texto = (v: number) => `${prefixo}${formatarNumero(v, casas)}${unidade}`;
  const temAsterisco = itens.some((i) => i.rotulo.includes('*'));

  return (
    <div className={`area-clara grafico-barras ${GRAFICO_COM_LARGURA}`}>
      <Legenda series={series} classes={classes} />
      <div className="flex flex-col gap-1.5" style={{ '--lw': larguraRotulo } as CSSProperties}>
        {itens.map((item, i) => {
          const destaque = !!item.destaque || ehDestaque(item.uf, ufsDestaque);
          return (
            <div
              key={`${i}-${item.rotulo}`}
              role="group"
              aria-label={destaque ? `${rotuloAcessivel(item.rotulo)}, selecionado` : undefined}
              data-destaque={destaque ? '' : undefined}
              className={`${LINHA_ROTULADA} min-h-7 items-center gap-x-2 gap-y-0.5 rounded-chip py-0.5 ${
                destaque ? 'bg-destaque-estado-suave' : ''
              }`}
            >
              <span
                data-rotulo={item.rotulo}
                aria-hidden="true"
                className={`${ROTULO_DA_LINHA} ${destaque ? 'font-bold text-destaque-estado' : ''}`}
              >
                {item.rotulo}
              </span>
              <div>
                {item.valores.map((v, s) =>
                  v == null ? null : (
                    <div
                      key={s}
                      role="img"
                      aria-label={`${rotuloAcessivel(item.rotulo)}, ${series[s] ?? `Série ${s + 1}`}: ${texto(v)}`}
                      className="relative my-0.5 flex h-3.5 items-center"
                    >
                      <i
                        data-preenchimento
                        aria-hidden="true"
                        style={{ '--frac': fracaoCss(v, max) } as CSSProperties}
                        className={`barra-preenchimento block h-full min-w-0.5 flex-none rounded-r-sm ${fundoDaSerie(classes?.[s] ?? s)}`}
                      />
                      <b aria-hidden="true" className="ml-1.5 text-sm font-semibold whitespace-nowrap tabular-nums">
                        {texto(v)}
                      </b>
                    </div>
                  ),
                )}
              </div>
            </div>
          );
        })}
      </div>
      {temAsterisco && !semNota && <NotaAmostraReduzida />}
    </div>
  );
}

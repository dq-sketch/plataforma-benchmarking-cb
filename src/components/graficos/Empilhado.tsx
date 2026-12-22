import type { CSSProperties } from 'react';
import { formatarNumero } from '../../lib/formato';
import {
  absolutoValido,
  ehDestaque,
  fracaoCss,
  pesoSegmento,
  rotuloAcessivel,
  rotuloCabe,
  totalDaLinha,
  valorSegmentoValido,
  type LinhaEmpilhada,
} from '../../lib/graficos';
import { fundoDaSerie, Legenda, NotaAmostraReduzida } from './Legenda';
import { GRAFICO_COM_LARGURA, LINHA_ROTULADA, ROTULO_DA_LINHA } from './linhas';
import { textoSobreSerie } from './Marcador';

interface EmpilhadoProps {
  linhas: LinhaEmpilhada[];
  /** Nome de cada série (um segmento por série em cada linha). */
  series: string[];
  /** Cor (0 a 4) de cada série; sem isso, a série i usa a cor i. */
  classes?: number[];
  /** Siglas dos estados selecionados (sem asterisco). */
  ufsDestaque: string[];
  /** Menor segmento (em % da barra, ou do `absoluto`) que recebe o número dentro dele. Padrão 13. */
  minimoRotulo?: number;
  casas?: number;
  prefixo?: string;
  /**
   * Valor que corresponde à barra inteira. Com ele, as barras têm o comprimento do total da linha (proporcional a este
   * valor), o total aparece à direita e os números não levam "%". Sem ele (ou inválido), cada barra soma 100%.
   */
  absoluto?: number;
  /** Texto com os valores de cada segmento: `destaque` (padrão) = estados selecionados e "Você"; `todos`; `nenhum` ("Você" sempre mostra). */
  detalhe?: 'todos' | 'destaque' | 'nenhum';
  /** Largura da coluna dos rótulos (CSS), padrão 3.4em. */
  larguraRotulo?: string;
  semNota?: boolean;
}

/**
 * Barras empilhadas, como o motor `stack` do HTML do cliente: segmentos proporcionais ao valor (`flex-grow`), número
 * dentro do segmento quando cabe, estado selecionado com anel + faixa + rótulo em negrito, "Você" com losango e anel.
 * Cada barra é uma imagem com nome acessível ("Rótulo: Série 46,7%, ...") e o detalhe visível é só para quem enxerga.
 */
export function Empilhado({
  linhas,
  series,
  classes,
  ufsDestaque,
  minimoRotulo = 13,
  casas = 1,
  prefixo = '',
  absoluto,
  detalhe = 'destaque',
  larguraRotulo = '3.4em',
  semNota = false,
}: EmpilhadoProps) {
  // "Você" sem nenhum valor válido nunca aparece (campo vazio, zero e negativo não são números do produtor).
  const visiveis = linhas.filter((l) => !l.voce || l.valores.some(valorSegmentoValido));
  if (visiveis.length === 0) return null;

  const abs = absolutoValido(absoluto) ? absoluto : undefined;
  const sufixo = abs === undefined ? '%' : '';
  const texto = (v: number) => `${prefixo}${formatarNumero(v, casas)}${sufixo}`;
  const nomeDaSerie = (i: number) => series[i] ?? `Série ${i + 1}`;
  const corDaSerie = (i: number) => classes?.[i] ?? i;
  const temAsterisco = visiveis.some((l) => l.rotulo.includes('*'));

  return (
    <div className={`area-clara grafico-empilhado ${GRAFICO_COM_LARGURA}`}>
      <Legenda series={series} classes={classes} />
      <div className="flex flex-col gap-2" style={{ '--lw': larguraRotulo } as CSSProperties}>
        {visiveis.map((l, i) => {
          const destaque = !l.voce && (!!l.destaque || ehDestaque(l.uf, ufsDestaque));
          const total = totalDaLinha(l.valores);
          const segmentos = l.valores.flatMap((v, s) => (valorSegmentoValido(v) ? [{ v, s }] : []));
          const mostraDetalhe = segmentos.length > 0 && (detalhe === 'todos' || (destaque && detalhe !== 'nenhum') || !!l.voce);
          const partes = segmentos.map(({ v, s }) => `${rotuloAcessivel(nomeDaSerie(s))} ${texto(v)}`);
          const nomeAcessivel = `${rotuloAcessivel(l.rotulo)}: ${partes.length ? partes.join(', ') : 'sem valores'}${
            destaque ? ', selecionado' : ''
          }`;
          const anel = destaque ? 'anel-destaque' : l.voce ? 'anel-voce' : '';
          return (
            <div
              key={`${i}-${l.rotulo}`}
              className={`${LINHA_ROTULADA} items-center gap-x-2 gap-y-1 rounded-chip py-0.5 ${
                destaque ? 'bg-destaque-estado-suave' : l.voce ? 'linha-voce' : ''
              }`}
            >
              <span
                data-rotulo={l.rotulo}
                aria-hidden="true"
                className={`${ROTULO_DA_LINHA} ${
                  destaque ? 'font-bold text-destaque-estado' : l.voce ? 'font-bold' : ''
                }`}
              >
                {l.voce && <span className="marcador-voce mr-2" />}
                {l.rotulo}
              </span>
              <div className="flex min-w-0 items-center">
                <div
                  role="img"
                  aria-label={nomeAcessivel}
                  data-barra=""
                  data-destaque={destaque ? '' : undefined}
                  data-voce={l.voce ? '' : undefined}
                  style={abs !== undefined ? ({ '--frac': fracaoCss(total, abs) } as CSSProperties) : undefined}
                  className={`flex h-6.5 min-w-0 gap-0.5 ${abs !== undefined ? 'empilhado-barra-absoluta flex-none' : 'flex-1'} ${anel}`}
                >
                  {segmentos.map(({ v, s }) => {
                    const mostra = rotuloCabe(v, minimoRotulo, abs);
                    return (
                      <span
                        key={s}
                        data-segmento=""
                        data-valor={v}
                        title={`${rotuloAcessivel(nomeDaSerie(s))} ${texto(v)}`}
                        style={{ flexGrow: pesoSegmento(v, total), flexShrink: 1, flexBasis: '0%' }}
                        className={`segmento-rotulado flex min-w-0 flex-wrap content-start items-center justify-center overflow-hidden rounded-sm ${fundoDaSerie(corDaSerie(s))} ${textoSobreSerie(corDaSerie(s))}`}
                      >
                        {mostra && (
                          <span className="text-xs font-medium tracking-tighter whitespace-nowrap tabular-nums">{texto(v)}</span>
                        )}
                      </span>
                    );
                  })}
                </div>
                {abs !== undefined && (
                  <b data-total="" aria-hidden="true" className="ml-1.5 text-base font-bold whitespace-nowrap tabular-nums">
                    {`${prefixo}${formatarNumero(total, casas)}`}
                  </b>
                )}
              </div>
              {mostraDetalhe && (
                <p
                  data-detalhe=""
                  aria-hidden="true"
                  className="col-start-2 @max-estreito:col-start-1 m-0 flex flex-wrap gap-x-3 gap-y-0.5 text-sm"
                >
                  {segmentos.map(({ v, s }) => (
                    <span key={s} className="inline-flex max-w-full items-center gap-1.5 wrap-anywhere">
                      <span className={`inline-block size-2.5 rounded-sm ${fundoDaSerie(corDaSerie(s))}`} />
                      {`${nomeDaSerie(s)} ${texto(v)}`}
                    </span>
                  ))}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {temAsterisco && !semNota && <NotaAmostraReduzida />}
    </div>
  );
}

import type { CSSProperties } from 'react';
import { formatarNumero } from '../../lib/formato';
import { fracaoCss, prepararBarras, rotuloAcessivel, type ItemBarra } from '../../lib/graficos';
import { fundoDaSerie, NotaAmostraReduzida } from './Legenda';
import { GRAFICO_COM_LARGURA, LINHA_ROTULADA, ROTULO_DA_LINHA } from './linhas';

interface BarrasProps {
  itens: ItemBarra[];
  /** Siglas dos estados selecionados (sem asterisco). */
  ufsDestaque: string[];
  unidade: string;
  casas: number;
  prefixo?: string;
  media?: { valor: number; rotulo: string };
  /** Largura da coluna dos rótulos (CSS), padrão 40%. */
  larguraRotulo?: string;
  max?: number;
  /** 1 = maior primeiro; -1 = menor primeiro; ausente = ordem recebida. */
  ordenar?: 1 | -1;
  /** Número do produtor: insere a barra dele na ordem (depois dos iguais). `null`/ausente = nada. */
  valorProdutor?: number | null;
  rotuloProdutor?: string;
  /** O número do produtor é um resultado aproximado: "≈" antes do valor (o rótulo já traz "(calculado, aproximado)" em texto). */
  produtorAproximado?: boolean;
  /** Casas do número do produtor quando é calculado (`casasExibicao`); sem isto vale `casas`. */
  casasProdutor?: number;
  /** Não mostrar a nota de amostra reduzida (quando a figura já a traz no texto). */
  semNota?: boolean;
}

/**
 * Barras horizontais, uma por linha, como o motor `bars` do HTML do cliente: estado selecionado em
 * `--cor-destaque-estado` (e rótulo em negrito), produtor em `--cor-voce` (dourado) com contorno preto, losango e faixa `--cor-voce-fundo`, linha tracejada da média.
 */
export function Barras({
  itens,
  ufsDestaque,
  unidade,
  casas,
  prefixo = '',
  media,
  larguraRotulo = '40%',
  max: maxInformado,
  ordenar,
  valorProdutor,
  rotuloProdutor,
  produtorAproximado = false,
  casasProdutor,
  semNota = false,
}: BarrasProps) {
  const { linhas, max } = prepararBarras(itens, {
    valorProdutor,
    rotuloProdutor,
    ufsDestaque,
    ordenar,
    media,
    max: maxInformado,
  });
  if (linhas.length === 0) return null;

  const texto = (v: number) => `${prefixo}${formatarNumero(v, casas)}${unidade}`;
  const textoDoProdutor = (v: number) => `${prefixo}${produtorAproximado ? '≈ ' : ''}${formatarNumero(v, casasProdutor ?? casas)}${unidade}`;
  const temAsterisco = itens.some((i) => i.rotulo.includes('*'));

  return (
    <div className={`area-clara grafico-barras ${GRAFICO_COM_LARGURA}`}>
      {media && (
        <p className="mb-2 flex items-center gap-1.5 text-sm">
          <span className="traco-media" aria-hidden="true" />
          {`${media.rotulo}: ${texto(media.valor)}`}
        </p>
      )}
      <div className="flex flex-col gap-1.5" style={{ '--lw': larguraRotulo } as CSSProperties}>
        {linhas.map((l, i) => {
          const fundo = l.voce ? 'bg-voce barra-voce' : l.destaque ? 'bg-destaque-estado' : fundoDaSerie(l.serie);
          const valorImpresso = l.valorTexto ?? (l.voce ? textoDoProdutor(l.valor) : texto(l.valor));
          const nomeAcessivel = `${rotuloAcessivel(l.rotulo)}: ${valorImpresso}${l.destaque ? ', selecionado' : ''}`;
          return (
            <div
              key={`${i}-${l.rotulo}`}
              className={`${LINHA_ROTULADA} min-h-7 items-center gap-x-2 gap-y-0.5 rounded-chip py-0.5 ${
                l.destaque ? 'bg-destaque-estado-suave' : l.voce ? 'linha-voce' : ''
              }`}
            >
              <span
                data-rotulo={l.rotulo}
                aria-hidden="true"
                className={`${ROTULO_DA_LINHA} ${
                  l.destaque ? 'font-bold text-destaque-estado' : l.voce ? 'font-bold' : ''
                }`}
              >
                {l.voce && <span className="marcador-voce mr-2" />}
                {l.rotulo}
              </span>
              <div
                role="img"
                aria-label={nomeAcessivel}
                data-voce={l.voce ? '' : undefined}
                data-destaque={l.destaque ? '' : undefined}
                className="relative flex h-5.5 items-center"
              >
                <i
                  data-preenchimento
                  aria-hidden="true"
                  style={{ '--frac': fracaoCss(l.valor, max) } as CSSProperties}
                  className={`barra-preenchimento block h-full min-w-0.5 flex-none rounded-r-sm ${fundo}`}
                />
                <b aria-hidden="true" className="ml-1.5 text-base font-bold whitespace-nowrap tabular-nums">
                  {valorImpresso}
                </b>
                {media && (
                  <s
                    data-media
                    aria-hidden="true"
                    style={{ '--frac': fracaoCss(media.valor, max) } as CSSProperties}
                    className="barra-media absolute -top-1 -bottom-1 border-l-2 border-dashed border-tinta no-underline"
                  />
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

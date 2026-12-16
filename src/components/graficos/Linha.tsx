import { formatarNumero } from '../../lib/formato';
import {
  caminhoSuave,
  escalaLinha,
  formaDaSerie,
  GRADE_LINHAS,
  posicaoRotuloPonto,
  trechosLinha,
} from '../../lib/graficos';
import { Legenda } from './Legenda';
import { Marcador, tracoDaSerie } from './Marcador';
import { useLargura } from './useLargura';

export interface SerieLinha {
  nome: string;
  /** Cor da série (0 a 4). */
  classe: number;
  valores: number[];
  /** Rótulos dos valores abaixo do ponto: para toda a série (`true`) ou ponto a ponto (lista, como no HTML do cliente). */
  abaixo?: boolean | boolean[];
}

export interface LinhaProps {
  eixoX: string[];
  series: SerieLinha[];
  /** Faixa do eixo vertical; se algum valor passar dela, a escala se estica para ele caber. */
  min: number;
  max: number;
  casas: number;
  unidade?: string;
  /** Texto alternativo do gráfico (o SVG é uma imagem com este nome). */
  descricao: string;
  /** Altura do desenho em pixels (padrão 230, como o HTML do cliente). */
  altura?: number;
}

const LARGURA_PADRAO = 480;

function rotuloAbaixo(serie: SerieLinha, i: number): boolean {
  return Array.isArray(serie.abaixo) ? !!serie.abaixo[i] : !!serie.abaixo;
}

/**
 * Gráfico de linha em SVG, como o motor `line` do HTML do cliente: grade de 5 linhas, curva suave, um marcador e o
 * valor impresso em cada ponto, edições no eixo. Com mais de uma série, cada uma tem forma de marcador própria (e
 * legenda com a forma): a série nunca depende só da cor.
 */
export function Linha({ eixoX, series, min, max, casas, unidade = '', descricao, altura = 230 }: LinhaProps) {
  const [ref, largura] = useLargura<HTMLDivElement>(LARGURA_PADRAO);
  if (eixoX.length === 0 || series.length === 0) return null;

  const n = eixoX.length;
  const escala = escalaLinha({ largura, altura, n, min, max, valores: series.flatMap((s) => s.valores.slice(0, n)) });
  const fimGrade = largura - 14;

  return (
    <div ref={ref} className="area-clara grafico-linha">
      {series.length > 1 && <Legenda series={series.map((s) => s.nome)} classes={series.map((s) => s.classe)} formas />}
      <svg
        role="img"
        aria-label={descricao}
        viewBox={`0 0 ${largura} ${altura}`}
        width="100%"
        height={altura}
        className="block overflow-visible"
      >
        {Array.from({ length: GRADE_LINHAS }, (_, k) => {
          const y = escala.y(escala.min + ((escala.max - escala.min) * k) / (GRADE_LINHAS - 1));
          return <line key={k} data-grade="" x1={8} x2={fimGrade} y1={y} y2={y} className="stroke-trilha" strokeWidth={1} />;
        })}
        {eixoX.map((t, i) => (
          <text key={`${i}-${t}`} data-eixo-x="" x={escala.x(i)} y={altura - 6} textAnchor="middle" className="fill-tinta text-xs">
            {t}
          </text>
        ))}
        {series.map((s, j) => {
          const valores = s.valores.slice(0, n);
          const forma = formaDaSerie(j);
          return (
            <g key={`${j}-${s.nome}`}>
              {trechosLinha(valores, escala).map((trecho, t) =>
                trecho.length > 1 ? (
                  <path
                    key={t}
                    data-serie-linha=""
                    d={caminhoSuave(trecho)}
                    fill="none"
                    strokeWidth={2.5}
                    className={tracoDaSerie(s.classe)}
                  />
                ) : null,
              )}
              <g data-serie-marcadores="" data-forma={forma}>
                {valores.map((v, i) =>
                  Number.isFinite(v) ? (
                    <Marcador key={i} forma={forma} cx={escala.x(i)} cy={escala.y(v)} serie={s.classe} />
                  ) : null,
                )}
                {valores.map((v, i) =>
                  Number.isFinite(v) ? (
                    <text
                      key={`t${i}`}
                      data-ponto-rotulo=""
                      x={escala.x(i)}
                      y={posicaoRotuloPonto(escala.y(v), rotuloAbaixo(s, i), altura)}
                      textAnchor="middle"
                      className="ponto-rotulo fill-tinta text-sm font-semibold tabular-nums"
                    >
                      {`${formatarNumero(v, casas)}${unidade}`}
                    </text>
                  ) : null,
                )}
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

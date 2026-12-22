import type { CSSProperties } from 'react';
import type { Estatistica } from '../../data/tipos';
import { comUnidade, formatarNumero } from '../../lib/formato';
import { valorProdutorValido } from '../../lib/graficos';
import { numeroDoVoce, sufixoDeOrigem, type Origem } from '../../lib/origem';
import { LARGURA_CARACTERE, montarRegua, type MarcaExtra } from '../../lib/regua';
import { useLargura } from './useLargura';

interface ReguaProps {
  nome: string;
  unidade: string;
  casas: number;
  estatistica: Estatistica;
  /** Número do produtor (`null`/ausente/≤ 0 = sem marca "Você"). */
  voce: number | null;
  /** Contorno no "mín."/"máx." do lado em que o produtor saiu da amostra (padrão: sim). Nunca é uma mensagem. */
  destaqueFora?: boolean;
  /** `calculado`: o "Você" veio do cálculo opcional e leva "(calculado)" em texto (rótulo e nome acessível). */
  origem?: Origem;
  /** Só vale com `origem` calculado: o "Você" é aproximado ("(calculado, aproximado)" e "≈" antes do número, em texto). */
  aproximado?: boolean;
  /** Casas do calculado (`casasExibicao`); sem isto o número usa as casas do indicador. */
  casasVoce?: number;
  /** Marcas a mais (as médias dos grupos do IEP): um quadrado na régua e um rótulo cada, sem mudar o eixo. */
  marcasExtras?: readonly MarcaExtra[];
  /** O nome do indicador vira um título (`h6`) em vez de texto em negrito. */
  comoTitulo?: boolean;
}

/** Largura da régua (px) para a qual `LARGURA_CARACTERE` foi calibrada: tela de 360 px, letra normal. */
const LARGURA_DA_TRILHA_CALIBRADA = 296;
const emPercentual = (n: number) => n.toFixed(3);
const posicao = (n: number) => ({ '--pos': emPercentual(n) }) as CSSProperties;

/**
 * Régua de um indicador, no desenho do motor `ranges()` do HTML do cliente: faixa mín–máx da amostra, mediana
 * (traço), média (círculo) e "Você" (losango). O eixo se estica até o valor do produtor, esteja ele dentro ou
 * fora da amostra; fora, só o "mín."/"máx." do lado dele ganha contorno. Sem julgamento nem aviso: a frase de
 * comparação é o componente `FraseVoce`.
 */
export function Regua({ nome, unidade, casas, estatistica, voce, destaqueFora = true, origem, aproximado = false, casasVoce, marcasExtras = [], comoTitulo = false }: ReguaProps) {
  const { min, max, mediana, media } = estatistica;
  const meu = valorProdutorValido(voce) ? voce : null;
  // O texto dos rótulos cresce com a letra do aparelho (150%, 200%) e a régua não: a largura estimada de cada caractere
  // cresce na mesma proporção (nunca abaixo da calibrada para 360 px com a letra normal), para os rótulos não se sobreporem.
  const [trilha, larguraDaTrilha] = useLargura<HTMLDivElement>(LARGURA_DA_TRILHA_CALIBRADA);
  const letra = parseFloat(globalThis.getComputedStyle?.(document.documentElement).fontSize ?? '') / 16 || 1;
  const larguraCaractere = LARGURA_CARACTERE * Math.max(1, (letra * LARGURA_DA_TRILHA_CALIBRADA) / larguraDaTrilha);
  const calculado = origem === 'aceito' ? 'aceito' : origem === 'calculado';
  const geo = montarRegua(estatistica, casas, meu, destaqueFora, larguraCaractere, calculado, marcasExtras, aproximado, casasVoce);
  if (geo.rotulos.length === 0) return null;

  const n = (x: number) => comUnidade(formatarNumero(x, casas), unidade);
  // Um rótulo que quebra (letra muito grande) ocupa a sua linha e a de baixo.
  const linhas = Math.max(...geo.rotulos.map((r) => r.linha + (r.quebra ? 1 : 0)));

  return (
    <div role="group" aria-label={nome} className="area-clara py-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        {comoTitulo ? <h6 className="max-w-full font-bold wrap-anywhere">{nome}</h6> : <span className="max-w-full font-bold wrap-anywhere">{nome}</span>}
        {media !== null && (
          <span className="text-sm whitespace-nowrap @max-estreito:whitespace-normal">
            média <b className="text-xl tabular-nums">{formatarNumero(media, casas)}</b>
            {unidade.trim() === '%' ? '%' : ` ${unidade}`}
          </span>
        )}
      </div>
      <div ref={trilha} className="regua-trilha">
        {min !== null && max !== null && (
          <span
            data-faixa=""
            role="img"
            aria-label={`Mínimo a máximo: ${formatarNumero(min, casas)} a ${n(max)}`}
            style={{ '--pos': emPercentual(geo.pos(min)), '--larg': emPercentual(geo.pos(max) - geo.pos(min)) } as CSSProperties}
            className="regua-faixa"
          />
        )}
        {mediana !== null && (
          <i
            data-marcador="mediana"
            role="img"
            aria-label={`Mediana: ${n(mediana)}`}
            style={posicao(geo.pos(mediana))}
            className="regua-mediana"
          />
        )}
        {media !== null && (
          <i
            data-marcador="media"
            role="img"
            aria-label={`Média: ${n(media)}`}
            style={posicao(geo.pos(media))}
            className="regua-media"
          />
        )}
        {marcasExtras.map((x) => (
          <i
            key={x.chave}
            data-marcador={x.chave}
            role="img"
            aria-label={`${x.descricao}: ${n(x.valor)}`}
            style={posicao(geo.pos(x.valor))}
            className="regua-grupo"
          />
        ))}
        {meu !== null && (
          <i
            data-marcador="voce"
            role="img"
            aria-label={`Você${sufixoDeOrigem(origem, aproximado)}: ${comUnidade(numeroDoVoce(meu, casas, { origem, aproximado, casasVoce }), unidade)}`}
            style={posicao(geo.pos(meu))}
            className="regua-voce"
          />
        )}
      </div>
      <div aria-hidden="true" className="regua-rotulos" style={{ '--linhas': linhas } as CSSProperties}>
        {geo.rotulos.map((r) => (
          <span
            key={r.chave}
            data-rotulo-regua=""
            data-chave={r.chave}
            data-linha={r.linha}
            data-alinhar={r.alinhar}
            data-contorno={r.contorno ? '' : undefined}
            data-quebra={r.quebra ? '' : undefined}
            style={{ '--pos': emPercentual(r.pos), '--linha': r.linha } as CSSProperties}
            className="regua-rotulo"
          >
            {r.texto}
          </span>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { campoPorChave } from '../data/campos';
import type { Divergencia } from '../lib/consistencia';
import { decisaoVigente, divergenciasPendentes, type Conferencia, type TipoDecisao } from '../lib/decisoes';
import { comUnidade, formatarNumero } from '../lib/formato';
import type { Acao, EstadoPagina } from '../state/pagina';
import { ACAO_PRINCIPAL, ACAO_SECUNDARIA, BOTAO_SECUNDARIO } from './estilos';
import MemoriaCalculo, { textoDaDiferenca } from './MemoriaCalculo';

export const TITULO_AVISO = 'Encontramos possíveis divergências nos dados informados';
export const TEXTO_AVISO =
  'Os valores abaixo não fecham com o cálculo realizado pela plataforma. Isso pode vir de critérios de pesagem, período de apuração ou arredondamentos. Confira as informações utilizadas e decida o que fazer com cada indicador.';

type Props = {
  /** As divergências relevantes pendentes no momento em que o aviso abriu (a lista não muda enquanto ele está aberto). */
  divergencias: readonly Divergencia[];
  estado: EstadoPagina;
  despachar: (a: Acao) => void;
  conferencia: Conferencia;
  /**
   * Registra a escolha do produtor para uma ou várias divergências (não fecha o aviso). Devolve `true` se, com as escolhas
   * aplicadas, ainda resta divergência relevante pendente (por exemplo, o CA que só passou a divergir depois de usar o GMD calculado).
   */
  aoDecidir: (itens: ReadonlyArray<{ divergencia: Divergencia; tipo: TipoDecisao }>) => boolean;
  /** "Revisar os dados" / "Revisar todos": o painel fecha o aviso e leva o produtor aos campos da fórmula. */
  aoRevisar: (divergencias: readonly Divergencia[]) => void;
  /** Fecha sem decidir (Esc, "Decidir depois") ou depois de uma ação geral. */
  aoFechar: () => void;
};

const SEXO_FALADO = { machos: 'Machos', femeas: 'Fêmeas' } as const;

const FOCAVEIS = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Linha({ rotulo, children }: { rotulo: string; children: string }) {
  return (
    <tr className="border-t border-trilha first:border-t-0">
      <th scope="row" className="py-1 pr-3 text-left align-top font-bold">
        {rotulo}
      </th>
      <td className="py-1 align-top wrap-anywhere">{children}</td>
    </tr>
  );
}

function Bloco({
  d,
  dependeDoGmdPendente,
  estado,
  despachar,
  conferencia,
  aoDecidir,
  aoRevisar,
}: {
  d: Divergencia;
  /** O GMD do mesmo sexo também está pendente: o cálculo deste bloco (CA) muda se o produtor usar o GMD calculado. */
  dependeDoGmdPendente: boolean;
  estado: EstadoPagina;
  despachar: (a: Acao) => void;
  conferencia: Conferencia;
  aoDecidir: Props['aoDecidir'];
  aoRevisar: Props['aoRevisar'];
}) {
  const idTitulo = useId();
  const campo = campoPorChave(d.chave);
  const digitado = Object.hasOwn(estado.valores, d.chave) ? estado.valores[d.chave].trim() : '';
  const decisao = decisaoVigente(estado, d.chave, d.assinatura);
  const calculado = `${d.aproximado ? '≈ ' : ''}${comUnidade(formatarNumero(d.calculadoExibicao, d.casasExibicao), d.unidade)}${d.aproximado ? ' (aproximado)' : ''}`;
  const informado = digitado === '' ? comUnidade(formatarNumero(d.informado, campo?.casas ?? 1), d.unidade) : comUnidade(digitado, d.unidade);
  return (
    <li data-divergencia={d.chave} className="rounded-chip border-2 border-trilha p-3">
      <h3 id={idTitulo} className="text-lg leading-tight font-bold">
        {d.nome} <span className="font-medium">({SEXO_FALADO[d.sexo]})</span>
      </h3>
      <table className="mt-2 w-full text-base">
        <caption className="sr-only">
          {d.nome}, {SEXO_FALADO[d.sexo].toLowerCase()}: valor informado e valor calculado
        </caption>
        <tbody>
          <Linha rotulo="Informado por você">{informado}</Linha>
          <Linha rotulo="Calculado pela plataforma">{calculado}</Linha>
          <Linha rotulo="Diferença">{`${textoDaDiferenca(d.diferenca)} (valor informado em relação ao calculado)`}</Linha>
        </tbody>
      </table>
      {dependeDoGmdPendente && (
        <p data-nota-cadeia="" className="mt-2 text-base">
          Este cálculo muda se você usar o valor calculado do GMD.
        </p>
      )}
      <MemoriaCalculo chave={d.chave} estado={estado} despachar={despachar} conferencia={conferencia} />
      <div role="group" aria-labelledby={idTitulo} className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={`${BOTAO_SECUNDARIO} flex-1 basis-36 text-center`} onClick={() => aoRevisar([d])}>
          Revisar os dados
        </button>
        <button
          type="button"
          className={`${BOTAO_SECUNDARIO} flex-1 basis-36 text-center`}
          onClick={() => aoDecidir([{ divergencia: d, tipo: 'usar_calculado' }])}
        >
          Usar o valor calculado
        </button>
        <button
          type="button"
          className={`${BOTAO_SECUNDARIO} flex-1 basis-36 text-center`}
          onClick={() => aoDecidir([{ divergencia: d, tipo: 'manter' }])}
        >
          Manter o valor informado
        </button>
      </div>
      {!decisao && d.gravidade !== 'relevante' && (
        <p role="status" className="mt-2 border-l-4 border-ouro-escuro pl-2 text-base font-bold">
          Com a sua escolha anterior, este número passou a fechar com o cálculo.
        </p>
      )}
      {decisao && (
        <p role="status" data-decisao={decisao.decisao} className="mt-2 border-l-4 border-ouro-escuro pl-2 text-base font-bold">
          {decisao.decisao === 'usar_calculado'
            ? 'Você escolheu usar o valor calculado. O valor que você digitou continua guardado.'
            : 'Você escolheu manter o valor informado.'}
        </p>
      )}
    </li>
  );
}

/**
 * Aviso consolidado de divergências (decisão E do cliente): UM só diálogo modal com todas as divergências relevantes
 * pendentes, um bloco por indicador e sexo, decisões individuais e quatro ações no rodapé fixo. Nunca acusa erro.
 * Foco: vai ao título ao abrir, fica preso dentro da janela (Tab e Shift+Tab dão a volta) e Esc fecha sem decidir; quem
 * abriu o aviso devolve o foco ao botão de origem. O corpo rola por dentro; o rodapé nunca sai da tela.
 */
export default function AvisoDivergencias({ divergencias, estado, despachar, conferencia, aoDecidir, aoRevisar, aoFechar }: Props) {
  const idTitulo = useId();
  const idTexto = useId();
  const janela = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titulo.current?.focus();
    document.documentElement.classList.add('aviso-aberto');
    return () => document.documentElement.classList.remove('aviso-aberto');
  }, []);

  // A lista é a do momento em que o aviso abriu MAIS o que passou a pendente depois: decidir o GMD muda o cálculo do CA, e uma
  // divergência nova do CA entra neste mesmo aviso (nunca num segundo). Os já decididos continuam à vista, com a escolha em
  // texto; os números de cada bloco são os de agora, e a ordem é a da conferência (por sexo: GMD, CA, EB).
  const chaves = new Set(divergencias.map((d) => d.chave));
  for (const d of divergenciasPendentes(estado, conferencia)) chaves.add(d.chave);
  const vivos = conferencia.divergencias.filter((d) => chaves.has(d.chave));
  for (const s of divergencias) if (!vivos.some((d) => d.chave === s.chave)) vivos.push(s);
  const pendentes = vivos.filter((d) => d.gravidade === 'relevante' && decisaoVigente(estado, d.chave, d.assinatura) === null);

  const temCadeia = vivos.some((d) => d.regra === 'R5' && pendentes.some((p) => p.chave === `${d.sexo}.gmd`));

  // Teclado no documento inteiro (não só dentro da janela): depois de um clique em texto ou no fundo da janela o foco fica no
  // <body>, fora da árvore do portal, e um ouvinte da janela não receberia a tecla. Esc fecha sem decidir; Tab e Shift+Tab
  // prendem o foco dentro da janela, também quando o foco está no <body> ou fora dela.
  const fecharAtual = useRef(aoFechar);
  fecharAtual.current = aoFechar;
  useEffect(() => {
    function aoTeclar(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        fecharAtual.current();
        return;
      }
      if (e.key !== 'Tab' || !janela.current) return;
      const itens = [...janela.current.querySelectorAll<HTMLElement>(FOCAVEIS)].filter((el) => !el.closest('[hidden]'));
      if (itens.length === 0) return;
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      const atual = document.activeElement;
      const dentro = atual !== null && janela.current.contains(atual);
      if (e.shiftKey && (atual === primeiro || atual === titulo.current || !dentro)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (atual === ultimo || !dentro)) {
        e.preventDefault();
        primeiro.focus();
      }
    }
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, []);

  function decidirTodos(tipo: TipoDecisao) {
    // Só fecha se nada ficou pendente; uma divergência nova entra neste mesmo aviso e pede nova escolha.
    const restam = aoDecidir(pendentes.map((divergencia) => ({ divergencia, tipo })));
    if (!restam) aoFechar();
  }

  const botaoGeral = ACAO_PRINCIPAL;
  const botaoGeralSecundario = ACAO_SECUNDARIA;

  return createPortal(
    <div className="aviso-fundo">
      <div
        ref={janela}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idTexto}
        className="aviso-janela area-clara rounded-chip border-2 border-fundo-2"
      >
        <div className="aviso-corpo p-4 sm:p-6">
          <div className="area-verde -mx-4 -mt-4 mb-4 rounded-t-chip border-b-4 border-linha px-4 py-2 sm:-mx-6 sm:-mt-6 sm:px-6 sm:py-3">
            <h2 ref={titulo} id={idTitulo} tabIndex={-1} className="text-xl leading-tight outline-none sm:text-3xl wrap-anywhere">
              {TITULO_AVISO}
            </h2>
          </div>
          <p id={idTexto} className="mt-2 max-w-3xl">
            {TEXTO_AVISO}
          </p>
          <ul className="mt-4 flex flex-col gap-4">
            {vivos.map((d) => (
              <Bloco
                key={d.chave}
                d={d}
                dependeDoGmdPendente={d.regra === 'R5' && pendentes.some((p) => p.chave === `${d.sexo}.gmd`)}
                estado={estado} despachar={despachar} conferencia={conferencia} aoDecidir={aoDecidir} aoRevisar={aoRevisar} />
            ))}
          </ul>
          {/* No fim do corpo, colado ao rodapé: no rodapé fixo a linha tomaria a janela inteira com letra 200%. */}
          {temCadeia && (
            <p data-nota-geral="" className="mt-4 text-base">
              Ao utilizar todos, cada cálculo considera os valores calculados já aceitos acima.
            </p>
          )}
        </div>
        <div role="group" aria-label="Ações para todos os indicadores" className="aviso-rodape flex flex-wrap gap-2 border-t-2 border-trilha p-2 sm:p-4">
          <button type="button" className={botaoGeralSecundario} disabled={pendentes.length === 0} onClick={() => aoRevisar(pendentes)}>
            Revisar todos
          </button>
          <button type="button" className={botaoGeral} disabled={pendentes.length === 0} onClick={() => decidirTodos('usar_calculado')}>
            Utilizar todos os calculados
          </button>
          <button type="button" className={botaoGeral} disabled={pendentes.length === 0} onClick={() => decidirTodos('manter')}>
            Manter todos os informados
          </button>
          <button type="button" className={botaoGeralSecundario} onClick={aoFechar}>
            {pendentes.length === 0 ? 'Fechar' : 'Decidir depois'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

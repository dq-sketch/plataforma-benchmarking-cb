import { useId } from 'react';
import { base2026, estatisticaDaAmostra } from '../data/base';
import { indicadorPorId } from '../data/indicadores';
import type { Grupo } from '../data/tipos';
import { compararComAmostra, type Comparacao, type Julgamento } from '../lib/comparacao';
import { casasParaExibir, formatarNumero } from '../lib/formato';
import { MSG_AVISO } from '../lib/validacao';
import { indicadoresPreenchidos, type Acao, type EstadoFormulario, type Preenchido } from '../state/formulario';
import { BOTAO_PRINCIPAL, BOTAO_SECUNDARIO, CARTAO, TITULO_ETAPA, TITULO_GRUPO } from './estilos';
import NotaDepreciacao from './NotaDepreciacao';
import Selo from './Selo';

type Props = {
  estado: EstadoFormulario;
  despachar: (a: Acao) => void;
};

const GRUPOS: { grupo: Grupo; titulo: string }[] = [
  { grupo: 'machos', titulo: 'Machos' },
  { grupo: 'femeas', titulo: 'Fêmeas' },
  { grupo: 'custos', titulo: 'Custos da operação' },
];

const CORRIJA_NA_ETAPA_ANTERIOR = 'Se houve erro de digitação, corrija na etapa anterior.';
const FRASE_SEM_JULGAMENTO = 'Nenhum dos indicadores preenchidos tem julgamento de melhor ou pior.';

function plural(n: number, singular: string, formaPlural: string): string {
  // Espaço sem quebra: a faixa nunca separa o número da palavra ao pular de linha.
  return `${n}\u00a0${n === 1 ? singular : formaPlural}`;
}

interface Placar {
  comparados: number;
  contagens: string | null;
  excluidos: number;
}

/**
 * Conta só indicadores com direção, com referência e dentro do que o Confina Brasil observou: um valor
 * fora do intervalo pode ser erro de digitação e não deve inflar nenhuma das três contagens.
 */
function placar(itens: { item: Preenchido; comparacao: Comparacao }[]): Placar {
  const direcionais = itens.filter(({ item }) => indicadorPorId(item.id).direcao !== 'neutro');
  const excluidos = direcionais.filter(({ comparacao }) => comparacao.foraDoIntervalo !== null).length;
  const contados = direcionais
    .filter(({ comparacao }) => comparacao.foraDoIntervalo === null)
    .map(({ comparacao }) => comparacao.julgamento);
  const conta = (j: Julgamento) => contados.filter((x) => x === j).length;
  const favoraveis = conta('favoravel');
  const intermediarios = conta('intermediario');
  const desfavoraveis = conta('desfavoravel');
  const comparados = favoraveis + intermediarios + desfavoraveis;
  return {
    comparados,
    excluidos,
    contagens:
      comparados === 0
        ? null
        : [
            plural(favoraveis, 'favorável', 'favoráveis'),
            plural(intermediarios, 'intermediário', 'intermediários'),
            plural(desfavoraveis, 'desfavorável', 'desfavoráveis'),
          ].join(' · '),
  };
}

function Resumo({ comparados, contagens, excluidos }: Placar) {
  return (
    <div className="mt-4">
      {contagens === null ? (
        <p className="text-lg font-bold">
          {excluidos > 0 ? 'Nenhum indicador com julgamento entrou na contagem.' : FRASE_SEM_JULGAMENTO}
        </p>
      ) : (
        <>
          <p className="text-base">
            {comparados === 1 ? 'De 1 indicador comparado' : `Dos ${comparados} indicadores comparados`} (machos,
            fêmeas e custos):
          </p>
          <p className="text-lg font-bold">{contagens}</p>
        </>
      )}
      {excluidos > 0 && (
        <p className="mt-1 text-sm">
          {excluidos === 1
            ? '1 valor fora do que o Confina Brasil observou não entrou nesta contagem.'
            : `${excluidos} valores fora do que o Confina Brasil observou não entraram nesta contagem.`}
        </p>
      )}
    </div>
  );
}

export function Cartao({
  item,
  comparacao,
  depreciacao,
}: {
  item: Preenchido;
  comparacao: Comparacao;
  depreciacao: EstadoFormulario['depreciacao'];
}) {
  const idTitulo = useId();
  const ind = indicadorPorId(item.id);
  return (
    <li>
      <article aria-labelledby={idTitulo} className="h-full rounded-chip border-2 border-fundo-2 p-4">
        <h4 id={idTitulo} className="text-lg leading-tight font-bold">
          {ind.nome}
        </h4>
        <div className="mt-3 flex flex-col items-start gap-2">
          <p className="text-base">
            <strong className="text-2xl">{formatarNumero(item.valor, casasParaExibir(item.valor, ind.casas))}</strong>{' '}
            <span className="font-medium">{ind.unidade}</span>
          </p>
          {/* Fora do intervalo, o julgamento pode vir de um erro de digitação: o selo pede conferência. */}
          <Selo julgamento={comparacao.foraDoIntervalo ? 'conferir' : comparacao.julgamento} />
        </div>
        {comparacao.foraDoIntervalo && (
          <div className="mt-3 border-l-4 border-cobre pl-3">
            <p className="text-base font-bold">{MSG_AVISO}</p>
            <p className="mt-1 text-base">{CORRIJA_NA_ETAPA_ANTERIOR}</p>
          </div>
        )}
        <p className="mt-3 text-base font-bold">{comparacao.titulo}</p>
        {comparacao.apoio && <p className="mt-1 text-base">{comparacao.apoio}</p>}
        {ind.nota && <p className="mt-2 text-sm">{ind.nota}</p>}
        {item.id === 'custo_operacional' && <NotaDepreciacao resposta={depreciacao} />}
      </article>
    </li>
  );
}

export default function Passo3Resumo({ estado, despachar }: Props) {
  const prefixo = useId();
  const itens = indicadoresPreenchidos(estado).map((item) => ({
    item,
    comparacao: compararComAmostra(
      item.valor,
      indicadorPorId(item.id),
      estatisticaDaAmostra(base2026, item.grupo, item.id),
    ),
  }));

  return (
    <section className={CARTAO}>
      <h2 tabIndex={-1} className={TITULO_ETAPA}>
        Seus resultados
      </h2>
      <p className="mt-3">
        Comparação com a mediana e a média da amostra do Benchmarking Confina Brasil 2026. Machos e fêmeas são
        comparados separadamente.
      </p>
      <Resumo {...placar(itens)} />

      {GRUPOS.map(({ grupo, titulo }) => {
        const doGrupo = itens.filter(({ item }) => item.grupo === grupo);
        if (doGrupo.length === 0) return null;
        const idTitulo = `${prefixo}-${grupo}`;
        return (
          <section key={grupo} aria-labelledby={idTitulo} className="mt-8">
            <h3 id={idTitulo} className={TITULO_GRUPO}>
              {titulo}
            </h3>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {doGrupo.map(({ item, comparacao }) => (
                <Cartao key={item.id} item={item} comparacao={comparacao} depreciacao={estado.depreciacao} />
              ))}
            </ul>
          </section>
        );
      })}

      <div className="mt-10 flex flex-wrap items-center gap-3 border-t-2 border-fundo-2 pt-6">
        <button type="button" onClick={() => despachar({ tipo: 'irParaEtapa', etapa: 2 })} className={BOTAO_SECUNDARIO}>
          Voltar e editar
        </button>
        <button type="button" onClick={() => despachar({ tipo: 'irParaEtapa', etapa: 4 })} className={BOTAO_PRINCIPAL}>
          Ver comparação
        </button>
      </div>
    </section>
  );
}

import { useId } from 'react';
import { base2026, estatisticaDaAmostra } from '../data/base';
import { indicadorPorId } from '../data/indicadores';
import type { Grupo } from '../data/tipos';
import { compararComAmostra, type Julgamento } from '../lib/comparacao';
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

const FRASE_SEM_JULGAMENTO = 'Nenhum dos indicadores preenchidos tem julgamento de melhor ou pior.';

function plural(n: number, singular: string, formaPlural: string): string {
  // Espaço sem quebra: a faixa nunca separa o número da palavra ao pular de linha.
  return `${n}\u00a0${n === 1 ? singular : formaPlural}`;
}

function frasePlacar(julgamentos: Julgamento[]): string {
  const conta = (j: Julgamento) => julgamentos.filter((x) => x === j).length;
  const favoraveis = conta('favoravel');
  const intermediarios = conta('intermediario');
  const desfavoraveis = conta('desfavoravel');
  if (favoraveis + intermediarios + desfavoraveis === 0) return FRASE_SEM_JULGAMENTO;
  return [
    plural(favoraveis, 'favorável', 'favoráveis'),
    plural(intermediarios, 'intermediário', 'intermediários'),
    plural(desfavoraveis, 'desfavorável', 'desfavoráveis'),
  ].join(' · ');
}

function Cartao({ item, depreciacao }: { item: Preenchido; depreciacao: EstadoFormulario['depreciacao'] }) {
  const idTitulo = useId();
  const ind = indicadorPorId(item.id);
  const comparacao = compararComAmostra(item.valor, ind, estatisticaDaAmostra(base2026, item.grupo, item.id));
  return (
    <li aria-labelledby={idTitulo} className="rounded-chip border-2 border-fundo-2 p-4">
      <h4 id={idTitulo} className="text-lg leading-tight font-bold">
        {ind.nome}
      </h4>
      <div className="mt-3 flex flex-col items-start gap-2">
        <p className="text-base">
          <strong className="text-2xl">{formatarNumero(item.valor, casasParaExibir(item.valor, ind.casas))}</strong>{' '}
          <span className="font-medium">{ind.unidade}</span>
        </p>
        <Selo julgamento={comparacao.julgamento} />
      </div>
      <p className="mt-3 text-base font-bold">{comparacao.titulo}</p>
      {comparacao.apoio && <p className="mt-1 text-base">{comparacao.apoio}</p>}
      {ind.nota && <p className="mt-2 text-sm">{ind.nota}</p>}
      {comparacao.foraDoIntervalo && (
        <p className="mt-3 border-l-4 border-cobre pl-2 text-sm font-medium">{MSG_AVISO}</p>
      )}
      {item.id === 'custo_operacional' && <NotaDepreciacao resposta={depreciacao} />}
    </li>
  );
}

export default function Passo3Resumo({ estado, despachar }: Props) {
  const prefixo = useId();
  const preenchidos = indicadoresPreenchidos(estado);
  const julgamentos = preenchidos
    .filter((p) => indicadorPorId(p.id).direcao !== 'neutro')
    .map((p) =>
      compararComAmostra(p.valor, indicadorPorId(p.id), estatisticaDaAmostra(base2026, p.grupo, p.id)).julgamento,
    );

  return (
    <section className={CARTAO}>
      <h2 tabIndex={-1} className={TITULO_ETAPA}>
        Seus resultados
      </h2>
      <p className="mt-3">
        Comparação com a mediana e a média da amostra do Benchmarking Confina Brasil 2026. Machos e fêmeas são
        comparados separadamente.
      </p>
      <p className="mt-4 text-lg font-bold">{frasePlacar(julgamentos)}</p>

      {GRUPOS.map(({ grupo, titulo }) => {
        const itens = preenchidos.filter((p) => p.grupo === grupo);
        if (itens.length === 0) return null;
        const idTitulo = `${prefixo}-${grupo}`;
        return (
          <section key={grupo} aria-labelledby={idTitulo} className="mt-8">
            <h3 id={idTitulo} className={TITULO_GRUPO}>
              {titulo}
            </h3>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {itens.map((item) => (
                <Cartao key={item.id} item={item} depreciacao={estado.depreciacao} />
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

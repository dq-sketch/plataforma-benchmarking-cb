import { useId, useState, type KeyboardEvent } from 'react';
import { base2026, estatisticaDaAmostra } from '../data/base';
import { indicadorPorId } from '../data/indicadores';
import type { Categoria, IndicadorId } from '../data/tipos';
import { contagem, type Acao, type Depreciacao, type EstadoFormulario } from '../state/formulario';
import Campo from './Campo';
import { BOTAO_PRINCIPAL, BOTAO_SECUNDARIO, CARTAO, TITULO_ETAPA, TITULO_GRUPO } from './estilos';
import OpcaoRadio from './OpcaoRadio';

type Props = {
  estado: EstadoFormulario;
  despachar: (a: Acao) => void;
};

const GRUPOS_ZOOTECNICOS: { titulo: string; ids: IndicadorId[] }[] = [
  { titulo: 'Pesos e prazos', ids: ['peso_entrada', 'peso_saida', 'dias_cocho'] },
  { titulo: 'Desempenho', ids: ['gmd', 'gmc', 'rc'] },
  { titulo: 'Alimentação', ids: ['cms', 'ca', 'eb'] },
];

const IDS_CUSTOS: IndicadorId[] = ['custo_nutricional', 'custo_operacional', 'diaria', 'custo_arroba'];

const ROTULO_CATEGORIA: Record<Categoria, string> = { machos: 'Machos', femeas: 'Fêmeas' };

const DEPRECIACOES: { valor: Depreciacao; rotulo: string }[] = [
  { valor: 'sim', rotulo: 'Sim' },
  { valor: 'nao', rotulo: 'Não' },
  { valor: 'nao_sei', rotulo: 'Não sei' },
];

export default function Passo2Indicadores({ estado, despachar }: Props) {
  const prefixo = useId();
  const categorias: Categoria[] = [
    ...(estado.categorias.machos ? (['machos'] as const) : []),
    ...(estado.categorias.femeas ? (['femeas'] as const) : []),
  ];
  const [escolhida, setEscolhida] = useState<Categoria>(categorias[0] ?? 'machos');
  // Se a categoria escolhida deixou de existir, cai na primeira que sobrou.
  const ativa: Categoria = categorias.includes(escolhida) ? escolhida : (categorias[0] ?? 'machos');

  const { preenchidos, total } = contagem(estado);
  const idAba = (c: Categoria) => `${prefixo}-aba-${c}`;
  const idPainel = `${prefixo}-painel`;

  function teclaNaAba(e: KeyboardEvent<HTMLButtonElement>) {
    const i = categorias.indexOf(ativa);
    let destino: number | null = null;
    if (e.key === 'ArrowRight') destino = (i + 1) % categorias.length;
    else if (e.key === 'ArrowLeft') destino = (i - 1 + categorias.length) % categorias.length;
    else if (e.key === 'Home') destino = 0;
    else if (e.key === 'End') destino = categorias.length - 1;
    if (destino === null) return;
    e.preventDefault();
    setEscolhida(categorias[destino]);
    document.getElementById(idAba(categorias[destino]))?.focus();
  }

  function campo(grupo: Categoria | 'custos', id: IndicadorId) {
    return (
      <Campo
        key={id}
        indicador={indicadorPorId(id)}
        estatistica={estatisticaDaAmostra(base2026, grupo, id)}
        valor={estado.valores[grupo][id] ?? ''}
        aoMudar={(texto) => despachar({ tipo: 'definirValor', grupo, id, texto })}
      />
    );
  }

  return (
    <section className={CARTAO}>
      <h2 tabIndex={-1} className={TITULO_ETAPA}>
        Digite os indicadores da sua operação
      </h2>
      <p className="mt-3">
        Preencha só o que você souber. Campo vazio não entra na comparação, e você não precisa preencher tudo.
      </p>

      <div role="tablist" aria-label="Categoria" className="mt-6 flex gap-3">
        {categorias.map((c) => {
          const selecionada = c === ativa;
          return (
            <button
              key={c}
              id={idAba(c)}
              type="button"
              role="tab"
              aria-selected={selecionada}
              aria-controls={idPainel}
              tabIndex={selecionada ? 0 : -1}
              onClick={() => setEscolhida(c)}
              onKeyDown={teclaNaAba}
              className={`min-h-12 min-w-12 cursor-pointer rounded-chip border-2 border-fundo-2 px-4 text-base font-bold sm:px-8 ${categorias.length > 1 ? 'grow sm:grow-0' : ''} ${selecionada ? 'bg-verde text-texto' : 'text-texto-escuro hover:bg-fundo-2 hover:text-texto'}`}
            >
              {ROTULO_CATEGORIA[c]}
            </button>
          );
        })}
      </div>

      <div id={idPainel} role="tabpanel" aria-labelledby={idAba(ativa)} className="mt-6 flex flex-col gap-8">
        {GRUPOS_ZOOTECNICOS.map((g) => {
          const idTitulo = `${prefixo}-${ativa}-${g.ids[0]}`;
          return (
            <div key={g.titulo} role="group" aria-labelledby={idTitulo}>
              <h3 id={idTitulo} className={TITULO_GRUPO}>
                {g.titulo}
              </h3>
              <div className="mt-4 grid gap-6 sm:grid-cols-2">{g.ids.map((id) => campo(ativa, id))}</div>
            </div>
          );
        })}
      </div>

      <section aria-labelledby={`${prefixo}-custos`} className="mt-10 border-t-2 border-fundo-2 pt-6">
        <h3 id={`${prefixo}-custos`} className={TITULO_GRUPO}>
          Custos da operação
        </h3>
        <p className="mt-1 text-sm">Valem para toda a operação, sem separar machos e fêmeas.</p>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">{IDS_CUSTOS.map((id) => campo('custos', id))}</div>

        <fieldset className="mt-6">
          <legend className="text-base font-bold">Seu custo operacional inclui depreciação?</legend>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            {DEPRECIACOES.map((d) => (
              <OpcaoRadio
                key={d.valor}
                nome={`${prefixo}-depreciacao`}
                valor={d.valor}
                rotulo={d.rotulo}
                marcado={estado.depreciacao === d.valor}
                aoMarcar={() => despachar({ tipo: 'definirDepreciacao', valor: d.valor })}
              />
            ))}
          </div>
        </fieldset>
      </section>

      <div className="mt-10 border-t-2 border-fundo-2 pt-6">
        <p aria-live="polite" className="text-lg font-bold">
          {preenchidos} de {total} indicadores preenchidos
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => despachar({ tipo: 'irParaEtapa', etapa: 1 })} className={BOTAO_SECUNDARIO}>
            Voltar
          </button>
          <button
            type="button"
            disabled={preenchidos === 0}
            onClick={() => despachar({ tipo: 'irParaEtapa', etapa: 3 })}
            className={BOTAO_PRINCIPAL}
          >
            Ver resultados
          </button>
        </div>
        {preenchidos === 0 && <p className="mt-2 text-sm">Preencha pelo menos um indicador para ver os resultados.</p>}
      </div>
    </section>
  );
}

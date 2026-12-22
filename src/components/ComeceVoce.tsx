import { useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { CAMPOS, type GrupoCampo } from '../data/campos';
import type { Divergencia } from '../lib/consistencia';
import { criarDecisao, divergenciasPendentes, resolverConferencia, type Decisao, type TipoDecisao } from '../lib/decisoes';
import { derivadosDoEstado, reduzir, type Acao, type Depreciacao, type EstadoPagina } from '../state/pagina';
import AvisoDivergencias from './AvisoDivergencias';
import AvisoPrivacidade from './AvisoPrivacidade';
import BotoesEstados from './BotoesEstados';
import CaixaMarcar from './CaixaMarcar';
import CampoNumero from './CampoNumero';
import DiariaTotalSugerida from './DiariaTotalSugerida';
import { BOTAO_PRINCIPAL, BOTAO_SECUNDARIO } from './estilos';
import LimparDados from './LimparDados';
import MemoriaCalculo from './MemoriaCalculo';
import MetodologiaCalculos from './MetodologiaCalculos';
import NotaDepreciacao from './NotaDepreciacao';
import OpcaoRadio from './OpcaoRadio';
import Recolhivel from './Recolhivel';

type Props = {
  estado: EstadoPagina;
  despachar: (a: Acao) => void;
};

const DEPRECIACOES: { valor: Depreciacao; rotulo: string }[] = [
  { valor: 'sim', rotulo: 'Sim' },
  { valor: 'nao', rotulo: 'Não' },
  { valor: 'nao_sei', rotulo: 'Não sei' },
];

/** Há algo do produtor já guardado (número digitado ou depreciação respondida)? Então a parte opcional já abre aberta. */
function temDadosProprios(e: EstadoPagina): boolean {
  return e.depreciacao !== null || e.calcularAuto || Object.values(e.valores).some((texto) => texto !== '');
}

// Sem espaço entre linhas: cada campo (`CampoNumero`) ocupa 4 linhas da grade por subgrade e leva o próprio respiro embaixo;
// `-mb-6` tira o respiro da última fileira.
const GRADE = '-mb-6 mt-4 grid gap-x-4 gap-y-0 sm:grid-cols-2 lg:grid-cols-3';

/**
 * Painel "Comece por você": 1) estados em destaque (sempre à vista: comparar estados é função dos resultados);
 * 2) os números do produtor (machos, fêmeas, custos, operação), numa parte opcional que começa fechada, a menos que já
 * haja dado guardado. Fechada, a parte opcional não é desenhada; os valores vivem no reducer da página e nada se perde.
 */
export default function ComeceVoce({ estado, despachar }: Props) {
  const prefixo = useId();
  const [aberto, setAberto] = useState(() => temDadosProprios(estado));
  const titulo = useRef<HTMLHeadingElement>(null);
  // Só com a caixa marcada; nunca vira texto de campo (os campos recebem o calculado só para mostrar sob eles).
  const calculados = useMemo(() => derivadosDoEstado(estado), [estado]);
  // Conferência (GMD, CA, EB) e decisões, uma vez por mudança de estado; só com a caixa ligada.
  const conferencia = useMemo(() => resolverConferencia(estado), [estado]);

  // Aviso consolidado: aberto por "Conferir meus números" ou por "Ver meus índices técnicos"; nunca a cada tecla.
  const [aviso, setAviso] = useState<{ lista: Divergencia[]; origem: 'conferir' | 'indices' } | null>(null);
  // Campos que o produtor foi revisar ("Confira este campo") até conferir de novo.
  const [aRevisar, setARevisar] = useState<ReadonlySet<string>>(() => new Set());
  // Estado em que a conferência não achou nada relevante (a nota some assim que qualquer coisa muda).
  const [semDivergencia, setSemDivergencia] = useState<EstadoPagina | null>(null);
  const gatilho = useRef<HTMLElement | null>(null);
  const linkIndices = useRef<HTMLAnchorElement>(null);
  const seguindoParaIndices = useRef(false);
  const algoPreenchido = Object.values(estado.valores).some((t) => t.trim() !== '');

  function pendentes(): Divergencia[] {
    return divergenciasPendentes(estado, conferencia);
  }

  function abrirAviso(origem: 'conferir' | 'indices', lista: Divergencia[], origemDoFoco: HTMLElement) {
    gatilho.current = origemDoFoco;
    setAviso({ lista, origem });
  }

  function conferirAgora(e: MouseEvent<HTMLButtonElement>) {
    setARevisar(new Set());
    const lista = pendentes();
    if (lista.length === 0) setSemDivergencia(estado);
    else abrirAviso('conferir', lista, e.currentTarget);
  }

  // "Ver meus índices técnicos" confere antes de navegar: com pendências, o aviso abre e a ida espera ele fechar.
  function verIndices(e: MouseEvent<HTMLAnchorElement>) {
    if (seguindoParaIndices.current) {
      seguindoParaIndices.current = false;
      return;
    }
    const lista = pendentes();
    if (lista.length === 0) return;
    e.preventDefault();
    abrirAviso('indices', lista, e.currentTarget);
  }

  function fecharAviso() {
    const origem = aviso?.origem;
    setAviso(null);
    queueMicrotask(() => {
      gatilho.current?.focus();
      if (origem === 'indices') {
        seguindoParaIndices.current = true;
        linkIndices.current?.click();
      }
    });
  }

  function revisar(divergencias: readonly Divergencia[]) {
    const campos = new Set(divergencias.flatMap((d) => [d.chave, ...d.entradas.map((x) => x.chave)]));
    setARevisar(campos);
    setAviso(null);
    const primeiro = divergencias[0]?.entradas[0]?.chave ?? divergencias[0]?.chave;
    queueMicrotask(() => document.querySelector<HTMLElement>(`[data-campo="${primeiro}"]`)?.focus());
  }

  // As escolhas são aplicadas em ordem, cada uma sobre o resultado da anterior: aceitar o GMD calculado muda o cálculo do CA,
  // e a decisão sobre o CA tem de valer para o cálculo que passa a existir (senão o aviso voltaria na conferência seguinte).
  function decidir(itens: ReadonlyArray<{ divergencia: Divergencia; tipo: TipoDecisao }>): boolean {
    let simulado = estado;
    const decididos: Array<{ chave: string; decisao: Decisao }> = [];
    for (const { divergencia, tipo } of itens) {
      const atual = resolverConferencia(simulado).divergencias.find((d) => d.chave === divergencia.chave);
      if (!atual || atual.gravidade !== 'relevante') continue;
      const decisao = criarDecisao(atual, tipo, simulado.valores);
      decididos.push({ chave: atual.chave, decisao });
      simulado = reduzir(simulado, { tipo: 'decidir', chave: atual.chave, decisao });
    }
    if (decididos.length === 1) despachar({ tipo: 'decidir', ...decididos[0] });
    else if (decididos.length > 1) despachar({ tipo: 'decidirVarias', itens: decididos });
    return divergenciasPendentes(simulado).length > 0;
  }

  function aceitoDe(chave: string) {
    if (!Object.hasOwn(conferencia.aceitos, chave)) return undefined;
    const { decisao, divergencia } = conferencia.aceitos[chave];
    return { valor: decisao.calculado, casasExibicao: divergencia.casasExibicao, aproximado: divergencia.aproximado };
  }

  function grupo(g: GrupoCampo, nome: string, ajuda: string, extra?: ReactNode) {
    const idNome = `${prefixo}-${g}`;
    return (
      <section aria-labelledby={idNome} className="mt-8 border-t-2 border-trilha pt-6">
        <h4 id={idNome} className="text-xl leading-tight font-bold">
          {nome}
        </h4>
        <p className="mt-1 text-sm">{ajuda}</p>
        <div className={GRADE}>
          {CAMPOS.filter((c) => c.grupo === g).map((c) => (
            <CampoNumero
              key={c.chave}
              campo={c}
              valor={Object.hasOwn(estado.valores, c.chave) ? estado.valores[c.chave] : ''}
              aoMudar={(texto) => despachar({ tipo: 'definirValor', chave: c.chave, texto })}
              calculado={Object.hasOwn(calculados, c.chave) ? calculados[c.chave] : undefined}
              distinguirOrigem={estado.calcularAuto}
              aceito={aceitoDe(c.chave)}
              confira={aRevisar.has(c.chave)}
              memoria={<MemoriaCalculo chave={c.chave} estado={estado} despachar={despachar} conferencia={conferencia} calculados={calculados} />}
            />
          ))}
        </div>
        {extra}
      </section>
    );
  }

  return (
    <section id="comece" aria-labelledby={`${prefixo}-titulo`} className="area-clara alvo-ancora mt-8 rounded-chip border border-borda border-t-8 border-t-fundo p-4 sm:p-6">
      <h2 ref={titulo} id={`${prefixo}-titulo`} tabIndex={-1} className="text-3xl leading-tight outline-none sm:text-4xl">
        Comece por você
      </h2>
      <p className="mt-2 max-w-3xl">
        Escolha os estados que quer comparar e, se quiser, digite os seus números.
      </p>
      <AvisoPrivacidade />

      <div role="group" aria-labelledby={`${prefixo}-estados`} className="mt-6">
        <h3 id={`${prefixo}-estados`} className="text-2xl leading-tight font-bold">
          1. Estados
        </h3>
        <p className="mt-1 mb-4 max-w-3xl">
          Escolha um ou mais. Eles ficam em destaque (em vermelho) nos gráficos por estado, e os textos de conclusão passam a
          falar deles. Pode escolher qualquer estado, não precisa ser o da sua propriedade.
        </p>
        <BotoesEstados ufs={estado.ufs} aoAlternar={(uf) => despachar({ tipo: 'alternarUf', uf })} />
        <p aria-live="polite" className="mt-3 text-sm font-bold">
          {estado.ufs.length > 0 ? `Estados em destaque: ${estado.ufs.join(', ')}` : 'Nenhum estado escolhido.'}
        </p>
      </div>

      <div className="mt-10 border-t-2 border-trilha pt-6">
        <h3 className="text-2xl leading-tight font-bold">
          <Recolhivel aberto={aberto} aoAlternar={() => setAberto((a) => !a)} idRegiao={`${prefixo}-meus-indices`} bordaSinal="border-fundo-2">
            Quero comparar com o meu confinamento (opcional)
          </Recolhivel>
        </h3>
        <p className="mt-1 max-w-3xl">
          Não é preciso preencher nada para ver os resultados. Se quiser, digite os seus números: eles aparecem marcados como
          &quot;Você&quot; nos gráficos. Campo vazio não entra na comparação.
        </p>
        <div id={`${prefixo}-meus-indices`} hidden={!aberto}>
          {aberto && (
            <>
              <div className="mt-8 border-t-2 border-trilha pt-6">
                <CaixaMarcar
                  rotulo="Quero que a plataforma calcule automaticamente os indicadores que forem possíveis com os dados informados."
                  ajuda="Só calcula quando há dados suficientes e uma fórmula segura. O que você digitar nunca é apagado; só é substituído no benchmarking se você escolher usar o valor calculado. O resultado é tão exato quanto os números digitados. O resultado mostra só as casas que os números digitados sustentam e, quando fica menos exato que o relatório, vem marcado como aproximado."
                  marcado={estado.calcularAuto}
                  aoMudar={(ligado) => despachar({ tipo: 'definirCalculoAuto', ligado })}
                />
                <MetodologiaCalculos />
              </div>
              {grupo('machos', 'Machos', 'Indicadores do lote de machos.')}
              {grupo(
                'femeas',
                'Fêmeas',
                'Indicadores do lote de fêmeas. Machos e fêmeas nunca são misturados: cada um é comparado só com o seu grupo.',
              )}
              {grupo(
                'custos',
                'Custos da operação',
                'Valem para toda a operação, sem separar machos e fêmeas.',
                <>
                  <DiariaTotalSugerida
                    nutricional={Object.hasOwn(estado.valores, 'custos.custo_nutricional') ? estado.valores['custos.custo_nutricional'] : ''}
                    operacional={Object.hasOwn(estado.valores, 'custos.custo_operacional') ? estado.valores['custos.custo_operacional'] : ''}
                  />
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
                    <NotaDepreciacao resposta={estado.depreciacao} />
                  </fieldset>
                </>,
              )}
              {grupo('extras', 'Operação e outros', 'Dados gerais da sua operação (capacidade, giros, raio de reposição e outros). Aparecem marcados em alguns gráficos.')}

              <div className="mt-10 flex flex-wrap items-center gap-3 border-t-2 border-trilha pt-6">
                {estado.calcularAuto && algoPreenchido && (
                  <button type="button" className={BOTAO_SECUNDARIO} onClick={conferirAgora}>
                    Conferir meus números
                  </button>
                )}
                <a ref={linkIndices} href="#indices" className={BOTAO_PRINCIPAL} onClick={verIndices}>
                  Ver meus índices técnicos
                </a>
                <LimparDados
                  aoConfirmar={() => {
                    despachar({ tipo: 'limpar' });
                    setARevisar(new Set());
                    titulo.current?.focus();
                  }}
                />
                <AvisoPrivacidade curto />
                {/* Região viva sempre presente: a faixa de "revisar" e a nota "nada relevante" aparecem dentro dela. */}
                <div role="status" className="basis-full text-base font-bold empty:hidden">
                  {aRevisar.size > 0 ? (
                    <p data-faixa-revisar="" className="border-l-4 border-ouro-escuro pl-2">
                      Depois de revisar, toque em Conferir meus números.
                    </p>
                  ) : semDivergencia === estado ? (
                    <p className="border-l-4 border-ouro-escuro pl-2">Nenhuma divergência relevante encontrada</p>
                  ) : null}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {aviso && (
        <AvisoDivergencias
          divergencias={aviso.lista}
          estado={estado}
          despachar={despachar}
          conferencia={conferencia}
          aoDecidir={decidir}
          aoRevisar={revisar}
          aoFechar={fecharAviso}
        />
      )}
    </section>
  );
}

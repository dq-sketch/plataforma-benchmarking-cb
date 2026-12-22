import { useCallback, useDeferredValue, useEffect, useMemo, useReducer } from 'react';
import BarraTopo from './components/BarraTopo';
import Busca, { ID_BUSCA } from './components/Busca';
import Cabecalho from './components/Cabecalho';
import CartoesDestaque from './components/CartoesDestaque';
import ComeceVoce from './components/ComeceVoce';
import BotaoBenchmarkingCompleto from './components/BotaoBenchmarkingCompleto';
import Rodape from './components/Rodape';
import Tema from './components/Tema';
import VoltarAoTopo, { ID_INICIO } from './components/VoltarAoTopo';
import { DADOS } from './components/figuras/definir';
import { criarContexto } from './lib/selecao';
import { TEMAS, temaDoAlvo } from './lib/temas';
import { useCapituloAtivo } from './lib/useCapituloAtivo';
import { useRodapeNaJanela } from './lib/useRolagem';
import { useAbrirPeloEndereco, useTemasAbertos } from './lib/useTemasAbertos';
import { ESTADO_INICIAL, carregarEstado, reduzir, salvarEstado } from './state/pagina';

// Em modo privado ou com o armazenamento bloqueado, até ler `window.sessionStorage` pode lançar erro.
function armazenamento(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

const IDS_TEMAS = TEMAS.map((t) => t.id);

const BOTAO_DA_LISTA =
  'inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center rounded-chip border-2 border-fundo-2 px-4 text-base font-bold text-texto-pagina hover:bg-fundo-2 hover:text-texto';

export default function App() {
  const [estado, despachar] = useReducer(reduzir, undefined, () => {
    const storage = armazenamento();
    return storage ? carregarEstado(storage) : ESTADO_INICIAL;
  });

  useEffect(() => {
    const storage = armazenamento();
    if (storage) salvarEstado(storage, estado);
  }, [estado]);

  // As figuras são pesadas: o campo que o produtor digita responde primeiro, e os gráficos acompanham logo depois.
  const estadoDasFiguras = useDeferredValue(estado);
  const ctx = useMemo(() => criarContexto(estadoDasFiguras, DADOS.D), [estadoDasFiguras]);

  const { abertos, alternar, abrir, abrirTodos, fecharTodos } = useTemasAbertos();
  useAbrirPeloEndereco(abrir);
  const ativo = useCapituloAtivo('comece', IDS_TEMAS);
  const noRodape = useRodapeNaJanela();

  const irParaMeusDados = useCallback(() => {
    const painel = document.getElementById('comece');
    // A rolagem é suave só se a pessoa não pediu menos movimento (regra no index.css).
    painel?.scrollIntoView?.();
    painel?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, []);

  const irParaBusca = useCallback(() => {
    const secao = document.getElementById(ID_BUSCA);
    secao?.scrollIntoView?.();
    secao?.querySelector<HTMLElement>('input')?.focus({ preventScroll: true });
  }, []);

  // O gancho do endereço já abre o tema e rola; abrir aqui também é inofensivo (abrir um tema aberto não muda nada).
  const abrirTemaDoResultado = useCallback(
    (alvo: string) => {
      const tema = temaDoAlvo(alvo);
      if (tema) abrir(tema.id);
    },
    [abrir],
  );

  return (
    <>
      <Cabecalho />
      <BotaoBenchmarkingCompleto variante="flutuante" escondido={noRodape} />
      <BarraTopo temas={TEMAS} ativo={ativo} ufs={estado.ufs} aoAbrirTema={abrir} aoIrParaMeusDados={irParaMeusDados}
        aoBuscar={irParaBusca}
      />
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-16">
        <h1 id={ID_INICIO} tabIndex={-1} className="text-2xl leading-tight outline-none sm:text-4xl">
          Onde minha propriedade está posicionada em relação aos resultados do Confina Brasil?
        </h1>
        <p className="mt-3 max-w-3xl text-lg">
          Veja os resultados do Confina Brasil 2026 tema por tema. Se quiser, coloque os seus números abaixo e veja onde a sua
          propriedade se encaixa.
        </p>
        <CartoesDestaque />
        <Busca aoEscolher={abrirTemaDoResultado} />
        <ComeceVoce estado={estado} despachar={despachar} />
        <div id="temas" className="alvo-ancora mt-10 flex flex-wrap items-center gap-3">
          <p className="mr-auto max-w-xl text-lg">Toque num tema para ver os gráficos.</p>
          <button type="button" onClick={abrirTodos} className={BOTAO_DA_LISTA}>
            Abrir todos
          </button>
          <button type="button" onClick={fecharTodos} className={BOTAO_DA_LISTA}>
            Fechar todos
          </button>
        </div>
        {TEMAS.map((t) => (
          <Tema key={t.id} tema={t} aberto={abertos.has(t.id)} aoAlternar={() => alternar(t.id)} ctx={ctx} />
        ))}
      </main>
      <Rodape noRodape={noRodape} />
      <VoltarAoTopo />
    </>
  );
}

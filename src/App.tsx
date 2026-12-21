import { useCallback, useDeferredValue, useEffect, useMemo, useReducer } from 'react';
import BarraTopo from './components/BarraTopo';
import Cabecalho from './components/Cabecalho';
import Capitulo from './components/Capitulo';
import ComeceVoce from './components/ComeceVoce';
import Rodape from './components/Rodape';
import { DADOS } from './components/figuras/definir';
import { CAPITULOS } from './lib/capitulos';
import { criarContexto } from './lib/selecao';
import { useCapituloAtivo } from './lib/useCapituloAtivo';
import { ESTADO_INICIAL, carregarEstado, reduzir, salvarEstado } from './state/pagina';

// Em modo privado ou com o armazenamento bloqueado, até ler `window.sessionStorage` pode lançar erro.
function armazenamento(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

const IDS_CAPITULOS = CAPITULOS.map((c) => c.id);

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

  const ativo = useCapituloAtivo('comece', IDS_CAPITULOS);

  const irParaMeusDados = useCallback(() => {
    const painel = document.getElementById('comece');
    // A rolagem é suave só se a pessoa não pediu menos movimento (regra no index.css).
    painel?.scrollIntoView?.();
    painel?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <Cabecalho />
      <BarraTopo capitulos={CAPITULOS} ativo={ativo} ufs={estado.ufs} aoIrParaMeusDados={irParaMeusDados} />
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-16">
        <h1 className="text-2xl leading-tight sm:text-4xl">
          Onde minha propriedade está posicionada em relação aos resultados do Confina Brasil?
        </h1>
        <p className="mt-3 max-w-3xl text-lg">
          Veja os resultados do Confina Brasil 2026 tema por tema. Se quiser, coloque os seus números abaixo e veja onde a sua
          propriedade se encaixa.
        </p>
        <ComeceVoce estado={estado} despachar={despachar} />
        {CAPITULOS.map((c) => (
          <Capitulo key={c.id} capitulo={c} ctx={ctx} />
        ))}
      </main>
      <Rodape />
    </>
  );
}

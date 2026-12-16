import { useEffect, useReducer, useRef, useState } from 'react';
import Cabecalho from './components/Cabecalho';
import ComecarDeNovo from './components/ComecarDeNovo';
import EmConstrucao from './components/EmConstrucao';
import Etapas from './components/Etapas';
import Passo1Categorias from './components/Passo1Categorias';
import Passo2Indicadores from './components/Passo2Indicadores';
import Passo3Resumo from './components/Passo3Resumo';
import { etapaMaximaDe } from './lib/etapaMaxima';
import { ESTADO_INICIAL, carregarEstado, reduzir, salvarEstado } from './state/formulario';

// Em modo privado ou com o armazenamento bloqueado, até ler `window.sessionStorage` pode lançar erro.
function armazenamento(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export default function App() {
  const [estado, despachar] = useReducer(reduzir, undefined, () => {
    const storage = armazenamento();
    return storage ? carregarEstado(storage) : ESTADO_INICIAL;
  });

  useEffect(() => {
    const storage = armazenamento();
    if (storage) salvarEstado(storage, estado);
  }, [estado]);

  // Ao trocar de etapa, leva o foco ao título dela (o botão que o usuário apertou deixa de existir).
  const principal = useRef<HTMLElement>(null);
  const etapaAnterior = useRef(estado.etapa);
  useEffect(() => {
    if (etapaAnterior.current === estado.etapa) return;
    etapaAnterior.current = estado.etapa;
    principal.current?.querySelector('h2')?.focus();
  }, [estado.etapa]);

  // "Começar de novo" na etapa 1 não troca de etapa; mesmo assim o foco vai ao título.
  const [apagadas, setApagadas] = useState(0);
  useEffect(() => {
    if (apagadas === 0) return;
    principal.current?.querySelector('h2')?.focus();
  }, [apagadas]);

  return (
    <>
      <Cabecalho />
      <Etapas
        etapa={estado.etapa}
        etapaMaxima={etapaMaximaDe(estado)}
        aoIr={(etapa) => despachar({ tipo: 'irParaEtapa', etapa })}
      />
      <main ref={principal} className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-2xl leading-tight sm:text-4xl">
          Onde minha propriedade está posicionada em relação aos resultados do Confina Brasil?
        </h1>
        <div className="mt-6">
          {estado.etapa === 1 && <Passo1Categorias estado={estado} despachar={despachar} />}
          {estado.etapa === 2 && <Passo2Indicadores estado={estado} despachar={despachar} />}
          {estado.etapa === 3 && <Passo3Resumo estado={estado} despachar={despachar} />}
          {estado.etapa >= 4 && <EmConstrucao />}
        </div>
        <div className="mt-6">
          <ComecarDeNovo
            aoConfirmar={() => {
              despachar({ tipo: 'limpar' });
              setApagadas((n) => n + 1);
            }}
          />
        </div>
      </main>
    </>
  );
}

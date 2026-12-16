import { useState } from 'react';
import Cabecalho from './components/Cabecalho';
import Etapas, { type Etapa } from './components/Etapas';

export default function App() {
  // Provisório: a Tarefa 9 liga o estado real das etapas.
  const [etapa, setEtapa] = useState<Etapa>(1);
  const etapaMaxima: Etapa = 1;

  return (
    <>
      <Cabecalho />
      <Etapas etapa={etapa} etapaMaxima={etapaMaxima} aoIr={setEtapa} />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-2xl leading-tight sm:text-4xl">
          Onde minha propriedade está posicionada em relação aos resultados do Confina Brasil?
        </h1>
      </main>
    </>
  );
}

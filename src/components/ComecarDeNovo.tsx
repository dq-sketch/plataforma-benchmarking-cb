import { useRef, useState } from 'react';

const BOTAO_TEXTO =
  'inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center rounded-chip px-3 text-base font-medium underline underline-offset-4';

type Props = {
  aoConfirmar: () => void;
};

/** Link "Começar de novo" com confirmação na própria página (sem janela do navegador). */
export default function ComecarDeNovo({ aoConfirmar }: Props) {
  const [perguntando, setPerguntando] = useState(false);
  const gatilho = useRef<HTMLButtonElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);

  if (!perguntando) {
    return (
      <button
        ref={gatilho}
        type="button"
        onClick={() => {
          setPerguntando(true);
          // O botão some do DOM; o foco vai para a opção segura.
          queueMicrotask(() => cancelar.current?.focus());
        }}
        className={`${BOTAO_TEXTO} text-dourado`}
      >
        Começar de novo
      </button>
    );
  }

  return (
    <div role="group" aria-label="Confirmar" className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <p>Apagar tudo o que você digitou?</p>
      <button
        type="button"
        onClick={() => {
          setPerguntando(false);
          aoConfirmar();
        }}
        className={`${BOTAO_TEXTO} text-dourado`}
      >
        Sim, apagar
      </button>
      <button
        ref={cancelar}
        type="button"
        onClick={() => {
          setPerguntando(false);
          queueMicrotask(() => gatilho.current?.focus());
        }}
        className={`${BOTAO_TEXTO} text-dourado`}
      >
        Cancelar
      </button>
    </div>
  );
}

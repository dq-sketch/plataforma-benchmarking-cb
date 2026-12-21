import { useRef, useState } from 'react';
import { BOTAO_PRINCIPAL, BOTAO_SECUNDARIO } from './estilos';

type Props = {
  aoConfirmar: () => void;
};

/** "Limpar meus dados" com confirmação em duas etapas, na própria página (sem janela do navegador). */
export default function LimparDados({ aoConfirmar }: Props) {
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
        className={BOTAO_SECUNDARIO}
      >
        Limpar meus dados
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Confirmar"
      className="flex flex-wrap items-center gap-x-4 gap-y-2"
      onKeyDown={(e) => {
        // Esc cancela a pergunta (sem apagar nada) e devolve o foco ao botão inicial.
        if (e.key === 'Escape') {
          setPerguntando(false);
          queueMicrotask(() => gatilho.current?.focus());
        }
      }}
    >
      <p className="font-bold">Apagar os números e os estados que você escolheu?</p>
      <button
        type="button"
        onClick={() => {
          setPerguntando(false);
          aoConfirmar();
        }}
        className={BOTAO_PRINCIPAL}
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
        className={BOTAO_SECUNDARIO}
      >
        Cancelar
      </button>
    </div>
  );
}

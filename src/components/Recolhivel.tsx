import type { ReactNode } from 'react';

type Props = {
  aberto: boolean;
  aoAlternar: () => void;
  /** Id da região que o botão abre e fecha (o botão aponta para ela por `aria-controls`). */
  idRegiao: string;
  /** O que o botão diz (o título da seção). */
  children: ReactNode;
  /** Classe da borda do quadrado do sinal. Padrão: a linha dourada (fundo escuro); em área clara use `border-fundo-2`. */
  bordaSinal?: string;
};

/**
 * Botão de seção que abre e fecha (disclosure): `aria-expanded` e `aria-controls`, alvo de toque de pelo menos 48 px e,
 * ao lado do texto, um símbolo de aberto ("−") ou fechado ("+") para que o estado nunca dependa só de cor.
 * Quem usa desenha a região (`id={idRegiao}`) e decide o que há dentro.
 */
export default function Recolhivel({ aberto, aoAlternar, idRegiao, children, bordaSinal = 'border-linha' }: Props) {
  return (
    <button
      type="button"
      aria-expanded={aberto}
      aria-controls={idRegiao}
      onClick={aoAlternar}
      className="recolhivel flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 text-left"
    >
      <span className="min-w-0 break-words">{children}</span>
      <span aria-hidden="true" className={`recolhivel-sinal flex min-h-12 min-w-12 flex-none items-center justify-center rounded-chip border ${bordaSinal} text-3xl leading-none`}>
        {aberto ? '−' : '+'}
      </span>
    </button>
  );
}

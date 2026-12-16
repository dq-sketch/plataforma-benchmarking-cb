import type { ReactElement } from 'react';
import type { Julgamento } from '../lib/comparacao';

/** 'conferir': valor fora do que a amostra observou. Substitui o julgamento, que pode ser efeito de um erro de digitação. */
export type TipoDeSelo = Julgamento | 'conferir';

type Props = { julgamento: TipoDeSelo };

// Cada julgamento tem texto, forma e moldura próprios: o significado nunca depende só da cor.
// Cores só do tema: verde cheio (favorável), contorno escuro (intermediário), contorno de erro
// (desfavorável) e contornos tracejado/pontilhado neutros (sem julgamento / sem referência).
const ROTULO: Record<TipoDeSelo, string> = {
  favoravel: 'Favorável',
  intermediario: 'Intermediário',
  desfavoravel: 'Desfavorável',
  neutro: 'Sem julgamento',
  sem_referencia: 'Sem referência',
  conferir: 'Confira o valor',
};

const MOLDURA: Record<TipoDeSelo, string> = {
  favoravel: 'border-verde bg-verde text-texto',
  intermediario: 'border-fundo-2 text-texto-escuro',
  desfavoravel: 'border-erro text-erro',
  neutro: 'border-dashed border-fundo-2 text-texto-escuro',
  sem_referencia: 'border-dotted border-fundo-2 text-texto-escuro',
  conferir: 'border-dashed border-fundo-2 text-texto-escuro',
};

type Forma = 'cheio' | 'metade' | 'anel' | 'traco' | 'pontilhado' | 'alerta';

const FORMA: Record<TipoDeSelo, Forma> = {
  favoravel: 'cheio',
  intermediario: 'metade',
  desfavoravel: 'anel',
  neutro: 'traco',
  sem_referencia: 'pontilhado',
  conferir: 'alerta',
};

// Ícones em currentColor (herdam a cor do texto do selo), numa grade 16×16.
const DESENHO: Record<Forma, ReactElement> = {
  cheio: <circle cx="8" cy="8" r="6" fill="currentColor" />,
  metade: (
    <>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 2a6 6 0 0 0 0 12z" fill="currentColor" />
    </>
  ),
  anel: <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" />,
  traco: <path d="M3 8h10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />,
  alerta: (
    <>
      <path d="M8 2.5v6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="8" cy="12.5" r="1.4" fill="currentColor" />
    </>
  ),
  pontilhado: (
    <circle
      cx="8"
      cy="8"
      r="6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeDasharray="1.5 3.5"
      strokeLinecap="round"
    />
  ),
};

export default function Selo({ julgamento }: Props) {
  const forma = FORMA[julgamento];
  return (
    <span
      className={`inline-flex min-h-8 items-center gap-2 rounded-chip border-2 px-3 text-base font-bold ${MOLDURA[julgamento]}`}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" data-forma={forma} className="size-4 shrink-0">
        {DESENHO[forma]}
      </svg>
      {ROTULO[julgamento]}
    </span>
  );
}

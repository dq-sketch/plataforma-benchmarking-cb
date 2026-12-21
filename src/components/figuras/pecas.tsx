import type { ReactNode } from 'react';

/** Subtítulo de um bloco dentro do cartão ("Cocho", "Baia", "Por terço de GMC"): o `<p class=fg>` do HTML do cliente. */
export function Subtitulo({ children }: { children: ReactNode }) {
  return <h5 className="text-base font-bold">{children}</h5>;
}

import { useEffect, useState } from 'react';

/**
 * Id do capítulo que está na faixa do meio da tela (ou `null` enquanto o painel "Comece por você" está ali).
 * `ids` = painel + capítulos, na ordem da página. Usa IntersectionObserver; sem ele, ouve a rolagem.
 */
export function useCapituloAtivo(painel: string, capitulos: readonly string[]): string | null {
  const [ativo, setAtivo] = useState<string | null>(null);
  const chave = [painel, ...capitulos].join('|');

  useEffect(() => {
    const ids = chave.split('|');
    const elementos = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => e !== null);
    const escolher = (id: string) => setAtivo(id === ids[0] ? null : id);

    if (typeof IntersectionObserver === 'undefined') {
      // Sem IntersectionObserver: o último bloco cujo topo já passou de 45% da altura da tela.
      const aoRolar = () => {
        const limite = window.innerHeight * 0.45;
        let atual = ids[0];
        for (const el of elementos) if (el.getBoundingClientRect().top <= limite) atual = el.id;
        escolher(atual);
      };
      window.addEventListener('scroll', aoRolar, { passive: true });
      return () => window.removeEventListener('scroll', aoRolar);
    }

    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) escolher((e.target as HTMLElement).id);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    for (const el of elementos) observador.observe(el);
    return () => observador.disconnect();
  }, [chave]);

  return ativo;
}

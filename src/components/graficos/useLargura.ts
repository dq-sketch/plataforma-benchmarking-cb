import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Largura (em pixels) que o elemento ocupa na tela, atualizada quando a janela muda. O gráfico de linha desenha em
 * pixels reais (texto sempre do mesmo tamanho), como o HTML do cliente. Sem medida (testes, primeiro desenho),
 * usa `padrao`.
 */
export function useLargura<T extends HTMLElement>(padrao: number) {
  const ref = useRef<T>(null);
  const [largura, setLargura] = useState(padrao);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ler = () => {
      const w = el.clientWidth;
      if (w > 0) setLargura(w);
    };
    ler();
    if (typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(ler);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, largura] as const;
}

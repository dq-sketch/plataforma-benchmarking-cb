import { useCallback, useEffect, useRef, useState } from 'react';
import { TEMAS, temaDoAlvo } from './temas';

const TODOS = TEMAS.map((t) => t.id);

/** Quais temas estão abertos (todos fechados ao carregar). As funções são estáveis. */
export function useTemasAbertos(): {
  abertos: ReadonlySet<string>;
  alternar: (temaId: string) => void;
  abrir: (temaId: string) => void;
  abrirTodos: () => void;
  fecharTodos: () => void;
} {
  const [abertos, setAbertos] = useState<ReadonlySet<string>>(() => new Set());

  const alternar = useCallback((temaId: string) => {
    setAbertos((anterior) => {
      const novo = new Set(anterior);
      if (!novo.delete(temaId)) novo.add(temaId);
      return novo;
    });
  }, []);
  // Abrir um tema que já está aberto não muda nada (devolve o mesmo conjunto, sem desenhar de novo).
  const abrir = useCallback((temaId: string) => {
    setAbertos((anterior) => (anterior.has(temaId) ? anterior : new Set(anterior).add(temaId)));
  }, []);
  const abrirTodos = useCallback(() => setAbertos(new Set(TODOS)), []);
  const fecharTodos = useCallback(() => setAbertos(new Set()), []);

  return { abertos, alternar, abrir, abrirTodos, fecharTodos };
}

/** Quantos quadros esperar o alvo aparecer (o tema acabou de abrir e os capítulos são desenhados em seguida). */
const QUADROS_DE_ESPERA = 60;

function alvoDoEndereco(): string | null {
  const bruto = window.location.hash.slice(1);
  if (bruto === '') return null;
  try {
    return decodeURIComponent(bruto);
  } catch {
    return bruto;
  }
}

/**
 * Ao carregar, a cada `hashchange` e a cada clique num link `#…`: se o endereço aponta para um alvo dentro de um tema
 * (o tema, um capítulo ou uma figura `fig-<capítulo>-<n>`), abre o tema e, depois de desenhar, rola até o alvo.
 * O clique cobre o caso de o endereço já ser o mesmo (o navegador não avisa `hashchange` nem rola, e o tema pode estar fechado).
 */
export function useAbrirPeloEndereco(abrir: (temaId: string) => void): void {
  const quadro = useRef<number | null>(null);

  useEffect(() => {
    const cancelar = () => {
      if (quadro.current !== null) window.cancelAnimationFrame(quadro.current);
      quadro.current = null;
    };
    const ir = (alvoId: string | null) => {
      if (alvoId === null) return;
      const tema = temaDoAlvo(alvoId);
      if (!tema) return;
      abrir(tema.id);
      cancelar();
      const tentar = (restantes: number) => {
        const alvo = document.getElementById(alvoId);
        if (alvo) {
          quadro.current = null;
          alvo.scrollIntoView?.();
        } else if (restantes > 0) {
          quadro.current = window.requestAnimationFrame(() => tentar(restantes - 1));
        } else {
          quadro.current = null;
        }
      };
      quadro.current = window.requestAnimationFrame(() => tentar(QUADROS_DE_ESPERA));
    };

    const aoMudarEndereco = () => ir(alvoDoEndereco());
    const aoClicar = (e: MouseEvent) => {
      // Quem já tratou o clique (por exemplo, o aviso de divergências antes de "Ver meus índices técnicos") segura a ida.
      if (e.defaultPrevented) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      if (!link) return;
      const id = link.getAttribute('href')?.slice(1) ?? '';
      if (id !== '') ir(id);
    };

    aoMudarEndereco();
    window.addEventListener('hashchange', aoMudarEndereco);
    document.addEventListener('click', aoClicar);
    return () => {
      window.removeEventListener('hashchange', aoMudarEndereco);
      document.removeEventListener('click', aoClicar);
      cancelar();
    };
  }, [abrir]);
}

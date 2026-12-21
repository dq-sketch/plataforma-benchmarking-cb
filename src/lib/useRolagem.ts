import { useEffect, useState } from 'react';

/** O botão "Voltar para o topo" aparece depois de rolar mais de 1,5 altura de tela... */
export const DISTANCIA_EM_TELAS = 1.5;
/** ...ou mais de 800 px, o que for MENOR (numa tela alta, 1,5 tela seria longe demais). */
export const DISTANCIA_MAXIMA_PX = 800;

/** Distância rolada (em px) a partir da qual o botão aparece, para uma tela dessa altura. */
export function distanciaParaMostrar(alturaDaTela: number): number {
  return Math.min(alturaDaTela * DISTANCIA_EM_TELAS, DISTANCIA_MAXIMA_PX);
}

/**
 * `true` quando a página já rolou MAIS que `distancia` (px; ou uma função que a calcula a cada rolagem, para acompanhar a altura
 * da tela). Ouve `scroll` de forma passiva e só atualiza o estado quando a resposta muda, não a cada rolagem.
 */
export function useRolouAlem(distancia: number | (() => number)): boolean {
  const [alem, setAlem] = useState(false);

  useEffect(() => {
    const limite = () => (typeof distancia === 'function' ? distancia() : distancia);
    let atual = false;
    const conferir = () => {
      const agora = window.scrollY > limite();
      if (agora !== atual) {
        atual = agora;
        setAlem(agora);
      }
    };
    conferir(); // página recarregada no meio: já nasce certo
    window.addEventListener('scroll', conferir, { passive: true });
    window.addEventListener('resize', conferir, { passive: true });
    return () => {
      window.removeEventListener('scroll', conferir);
      window.removeEventListener('resize', conferir);
    };
  }, [distancia]);

  return alem;
}

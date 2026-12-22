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

/** Id do `<footer>` (a faixa verde do fim da página): é a geometria dele que decide qual das duas versões do botão do benchmarking completo aparece. */
export const ID_RODAPE = 'rodape-da-pagina';

/**
 * O conteúdo do rodapé já entrou na janela? `topoDoRodape` é onde ele começa (relativo à janela: topo do recipiente + `padding-top`,
 * ver `inicioDoConteudoDoRodape`) e `alturaDaJanela` o `innerHeight`. Só a geometria importa: vale com os temas abertos ou fechados e se a página mudar de altura.
 */
export function rodapeVisivel(topoDoRodape: number, alturaDaJanela: number): boolean {
  return topoDoRodape < alturaDaJanela;
}

/**
 * Onde começa o CONTEÚDO do rodapé (relativo à janela): topo do primeiro filho + o `padding-top` dele, que é onde fica o botão. Mede
 * o recipiente, nunca o `<a>` (o `translateY` do botão escondido criaria histerese): assim a troca só acontece quando o botão do
 * rodapé está prestes a aparecer, sem faixa de rolagem em que nenhum dos dois botões esteja à vista.
 */
function inicioDoConteudoDoRodape(rodape: HTMLElement): number {
  const miolo = rodape.firstElementChild ?? rodape;
  const recuo = parseFloat(window.getComputedStyle(miolo).paddingTop) || 0;
  return miolo.getBoundingClientRect().top + recuo;
}

/**
 * `true` enquanto o conteúdo do rodapé (`#rodape-da-pagina`) está na janela. Reavalia ao rolar, ao redimensionar a janela e
 * quando a altura da página muda (abrir/fechar temas, resultado calculado que aparece) por meio de `ResizeObserver`, quando existe.
 * Só atualiza o estado quando a resposta muda.
 */
export function useRodapeNaJanela(): boolean {
  const [naJanela, setNaJanela] = useState(false);

  useEffect(() => {
    let atual = false;
    const conferir = () => {
      const rodape = document.getElementById(ID_RODAPE);
      const agora = rodape !== null && rodapeVisivel(inicioDoConteudoDoRodape(rodape), window.innerHeight);
      if (agora !== atual) {
        atual = agora;
        setNaJanela(agora);
      }
    };
    conferir(); // página recarregada no fim: já nasce certo
    window.addEventListener('scroll', conferir, { passive: true });
    window.addEventListener('resize', conferir, { passive: true });
    const observador = typeof ResizeObserver === 'function' ? new ResizeObserver(conferir) : null;
    observador?.observe(document.body);
    return () => {
      window.removeEventListener('scroll', conferir);
      window.removeEventListener('resize', conferir);
      observador?.disconnect();
    };
  }, []);

  return naJanela;
}

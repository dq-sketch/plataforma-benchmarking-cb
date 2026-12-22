import { distanciaParaMostrar, useRolouAlem } from '../lib/useRolagem';

/** Id do início da página (o título principal, com `tabIndex={-1}`): é para onde o foco vai depois de voltar ao topo. */
export const ID_INICIO = 'inicio-da-pagina';

const NOME = 'Voltar ao topo da página';

/** Rolagem suave só para quem não pediu menos movimento; sem `matchMedia`, imediata. */
function comportamento(): ScrollBehavior {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: no-preference)').matches
    ? 'smooth'
    : 'auto';
}

const distanciaAtual = () => distanciaParaMostrar(window.innerHeight);

/**
 * Botão fixo no canto inferior direito que leva ao topo. Só existe no DOM depois de rolar uma distância relevante (no topo não
 * entra na ordem do Tab nem na leitura da tela). Ao ativar, rola ao topo e leva o foco ao título principal, para que o próximo Tab
 * e o leitor de tela recomecem dali. Posição, tamanho (menor no celular), cor e anel de foco: `.botao-topo` em src/index.css.
 */
export default function VoltarAoTopo() {
  const visivel = useRolouAlem(distanciaAtual);
  if (!visivel) return null;

  function voltar() {
    window.scrollTo({ top: 0, behavior: comportamento() });
    document.getElementById(ID_INICIO)?.focus({ preventScroll: true });
  }

  return (
    <button type="button" aria-label={NOME} onClick={voltar} className="botao-topo font-bold">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-6 shrink-0 max-sm:size-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20V5M5 12l7-7 7 7" />
      </svg>
      {/* No celular o texto quebra em "Voltar" / "ao topo" (largura mínima do conteúdo), para os dois botões fixos caberem lado a lado. */}
      <span className="max-sm:w-min">
        Voltar <span className="whitespace-nowrap">ao topo</span>
      </span>
    </button>
  );
}

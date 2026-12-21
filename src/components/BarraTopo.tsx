import { useEffect, useRef } from 'react';
import { UFS } from '../data/indicadores';
import type { TemaInfo } from '../lib/temas';

type Props = {
  temas: readonly TemaInfo[];
  /** Id do tema que está na tela agora; `null` enquanto o painel "Comece por você" está ali. */
  ativo: string | null;
  /** Siglas dos estados em destaque. */
  ufs: readonly string[];
  /** Chamado ao tocar num tema, para abrir o tema (a âncora leva até ele). */
  aoAbrirTema: (id: string) => void;
  aoIrParaMeusDados: () => void;
  /** Chamado ao tocar em "Buscar": leva o foco ao campo de busca. */
  aoBuscar: () => void;
};

/**
 * Nome falado do chip de um tema: o título completo (que contém o texto visível quando o curto é um começo dele) ou, quando o
 * texto curto não está dentro do título ("Reposição e venda"), o curto seguido do título completo. Assim o nome acessível
 * sempre contém o texto visível.
 */
export function nomeDoTema(t: TemaInfo): string {
  return t.titulo.startsWith(t.curto) ? t.titulo : `${t.curto}: ${t.titulo}`;
}

/**
 * Barra fixa no topo: um link por tema, com o título curto (e ele abre o tema; a lista rola na horizontal dentro da barra, a
 * página não), o botão "Buscar" e, no fim, o botão que leva de volta ao painel: "Meus dados" ou "2 estados" (curto, para caber no celular; a lista
 * completa fica no nome acessível e no `title`). Em largura estreita (celular, ou letra do sistema grande) a lista de temas some
 * e entra um só link "Temas", que leva à linha "Abrir todos / Fechar todos" (`#temas`), onde estão os cinco temas.
 */
export default function BarraTopo({ temas, ativo, ufs, aoAbrirTema, aoIrParaMeusDados, aoBuscar }: Props) {
  const lista = useRef<HTMLUListElement>(null);

  // Mantém o tema atual visível dentro da lista (rola só a lista, nunca a página).
  useEffect(() => {
    const nav = lista.current;
    const atual = nav?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!nav || !atual || typeof nav.scrollTo !== 'function') return;
    // Posição do botão dentro da lista (não `offsetLeft`, que conta a partir da barra e erra pelo recuo da lista).
    const noConteudo = atual.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
    nav.scrollTo({ left: noConteudo - nav.clientWidth / 2 + atual.getBoundingClientRect().width / 2 });
  }, [ativo]);

  const rotuloEstados = ufs.length > 0 ? `${ufs.length} ${ufs.length === 1 ? 'estado' : 'estados'}` : 'Meus dados';
  // O nome falado começa pelo texto visível e traz a lista toda: "2 estados selecionados: Goiás, Tocantins".
  const nomes = ufs.map((u) => UFS.find((x) => x.sigla === u)?.nome ?? u).join(', ');
  const descricao =
    ufs.length > 0 ? `${rotuloEstados} ${ufs.length === 1 ? 'selecionado' : 'selecionados'}: ${nomes}` : 'Meus dados';

  return (
    <div className="barra-topo area-verde sticky top-0 z-20 border-b-2 border-linha">
      <div className="mx-auto flex h-full max-w-5xl items-center gap-2 px-2 sm:px-4 @container">
        <nav aria-label="Temas" className="min-w-0 flex-1 @max-estreito:hidden">
          <ul ref={lista} className="barra-temas flex gap-2 overflow-x-auto">
            {temas.map((t) => (
              <li key={t.id} className="flex-none">
                <a
                  href={`#${t.id}`}
                  onClick={() => aoAbrirTema(t.id)}
                  aria-label={nomeDoTema(t)}
                  aria-current={ativo === t.id ? 'true' : undefined}
                  className="inline-flex min-h-12 items-center rounded-chip border border-linha px-3 text-base font-bold whitespace-nowrap text-texto hover:bg-fundo-2 aria-[current=true]:border-dourado aria-[current=true]:bg-dourado aria-[current=true]:text-texto-escuro"
                >
                  {t.curto}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a
          href="#temas"
          className="hidden min-h-12 min-w-12 flex-none items-center rounded-chip border border-linha px-3 text-base font-bold text-texto hover:bg-fundo-2 @max-estreito:inline-flex @max-estreito:min-w-0 @max-estreito:px-1 @max-estreito:text-xs"
        >
          Temas
        </a>
        <button
          type="button"
          onClick={aoBuscar}
          className="inline-flex min-h-12 min-w-12 flex-none cursor-pointer items-center rounded-chip border border-linha px-3 text-base font-bold text-texto hover:bg-fundo-2 @max-estreito:min-w-0 @max-estreito:px-1 @max-estreito:text-xs"
        >
          Buscar
        </button>
        <button
          type="button"
          onClick={aoIrParaMeusDados}
          title={descricao}
          aria-label={descricao}
          className={`inline-flex min-h-12 max-w-2/5 flex-none cursor-pointer items-center rounded-chip border-2 px-3 text-base font-bold @max-estreito:max-w-1/3 @max-estreito:px-1 @max-estreito:text-xs @max-estreito:leading-tight ${ufs.length > 0 ? 'border-destaque-estado bg-destaque-estado text-rotulo-claro' : 'border-dourado text-texto'}`}
        >
          <span className="truncate @max-estreito:overflow-visible @max-estreito:text-center @max-estreito:whitespace-normal">{rotuloEstados}</span>
        </button>
      </div>
    </div>
  );
}

import { useId, type ReactNode } from 'react';

export const FONTE_DA_FIGURA = 'Fonte: Confina Brasil / elaborado por Scot Consultoria.';

interface CartaoFiguraProps {
  /** Rótulo da figura, por exemplo "Figura 34" ou "Tabela 18". */
  fig: string;
  titulo: string;
  /** Texto de conclusão (dependente dos estados em destaque). Vazio = sem parágrafo. */
  conclusao: ReactNode;
  children?: ReactNode;
  /** Nota da figura, impressa antes da fonte ("Múltipla resposta.", "* Estados com amostra reduzida: ..."). */
  nota?: string;
}

/**
 * Cartão de uma figura do relatório, como o `.card` do HTML do cliente: rótulo, título (h3), conclusão, gráfico e a
 * linha de nota + fonte. É um `<article>` nomeado pelo rótulo e pelo título.
 */
export function CartaoFigura({ fig, titulo, conclusao, children, nota }: CartaoFiguraProps) {
  const base = useId();
  const idFig = `${base}-fig`;
  const idTitulo = `${base}-titulo`;
  const temConclusao = conclusao !== null && conclusao !== undefined && conclusao !== false && conclusao !== '';
  return (
    <article aria-labelledby={`${idFig} ${idTitulo}`} className="area-clara @container rounded-chip border border-trilha p-4 sm:p-5">
      <p id={idFig} className="text-sm font-semibold">
        {fig}
      </p>
      <h3 id={idTitulo} className="mt-1 mb-3 font-titulo text-2xl leading-tight font-normal tracking-wide break-words sm:text-3xl">
        {titulo}
      </h3>
      {temConclusao && <p className="mb-4 text-lg">{conclusao}</p>}
      {children}
      <p className="mt-4 border-t border-trilha pt-2 text-sm">
        {nota ? `${nota} ` : ''}
        {FONTE_DA_FIGURA}
      </p>
    </article>
  );
}

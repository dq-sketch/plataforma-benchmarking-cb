import { createElement, Fragment, type ReactNode } from 'react';
import { linhaDoEstado } from './selecao';

/** "GO", "GO e TO", "GO, TO e MT": a lista do HTML do cliente (`list`). */
export function listaPt(a: readonly string[]): string {
  return a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} e ${a[a.length - 1]}`;
}

/** Estado ou número citado no texto: negrito na cor de destaque (`--cor-destaque-estado`), como `.tk .h` do HTML. */
export function Destaque({ children }: { children?: ReactNode }): ReactNode {
  return createElement('span', { className: 'font-bold text-destaque-estado' }, children);
}

/**
 * Frases por estado selecionado (`perUF` do HTML): sem seleção, `nenhum` (ou nada); selecionados sem nenhuma linha na
 * tabela, " **GO e TO** não aparecem neste recorte."; senão cada frase precedida de um espaço, na ordem da seleção.
 * Estado selecionado sem linha, entre outros que têm, é simplesmente omitido.
 */
export function porEstado<T extends readonly [string, ...unknown[]]>(
  arr: readonly T[],
  ufs: readonly string[],
  f: (uf: string, linha: T) => ReactNode,
  nenhum?: ReactNode,
): ReactNode {
  if (ufs.length === 0) return nenhum ?? '';
  const achados = ufs.flatMap((uf) => {
    const linha = linhaDoEstado(arr, uf);
    return linha ? [{ uf, linha }] : [];
  });
  if (achados.length === 0) {
    return createElement(
      Fragment,
      null,
      ' ',
      createElement(Destaque, null, listaPt(ufs)),
      ` não ${ufs.length > 1 ? 'aparecem' : 'aparece'} neste recorte.`,
    );
  }
  return createElement(Fragment, null, ...achados.flatMap(({ uf, linha }) => [' ', f(uf, linha)]));
}

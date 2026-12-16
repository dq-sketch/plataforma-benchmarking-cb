import { render } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import figurasJson from '../src/data/relatorio/figuras.json';
import type { ChamadaMotor, DadosBrutos } from '../src/data/relatorio/tipos';
import { desenharChamadas } from '../src/components/figuras/desenhar';
import { CHAVE_DO_HTML, criarContexto, type ContextoFigura } from '../src/lib/selecao';
import { ESTADO_INICIAL } from '../src/state/pagina';
import gabarito from './fixtures/html-textos.json';

/** Dados do HTML do cliente (`figuras.json`): as figuras e os números que os testes usam como verdade. */
export const dados = figurasJson as unknown as DadosBrutos;

/** As 4 seleções do gabarito (ordem do clique, como no HTML) e os dois estados dos números do produtor. */
export const SELECOES: string[][] = [[], ['GO'], ['GO', 'TO', 'MT'], ['AC', 'RJ']];
export const ME: ('vazio' | 'preenchido')[] = ['vazio', 'preenchido'];

const mePreenchido = (gabarito as unknown as { mePreenchido: Record<string, string> }).mePreenchido;

/** Contexto da página: estados selecionados e, em `preenchido`, os números do produtor do gabarito (como digitados). */
export function contexto(ufs: string[], me: 'vazio' | 'preenchido'): ContextoFigura {
  const valores: Record<string, string> = {};
  if (me === 'preenchido') for (const [k, texto] of Object.entries(mePreenchido)) valores[CHAVE_DO_HTML[k]] = texto;
  return criarContexto({ ...ESTADO_INICIAL, ufs, valores }, dados.D);
}

export const normalizar = (t: string) => t.replace(/\s+/g, ' ').trim();

/** Um texto por nó de texto, na ordem do documento (como o gabarito do HTML). */
export function textosDe(no: ReactNode): string {
  const { container } = render(createElement('div', null, no));
  const andador = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const partes: string[] = [];
  for (let n = andador.nextNode(); n; n = andador.nextNode()) {
    const t = normalizar(n.textContent ?? '');
    if (t !== '') partes.push(t);
  }
  return partes.join(' ');
}

/** Desenha só uma chamada de motor e devolve o contêiner do DOM. */
export function desenhar(c: ChamadaMotor, ctx: ContextoFigura, semNota = true): HTMLElement {
  return render(createElement('div', null, desenharChamadas([c], ctx, { semNota }))).container;
}

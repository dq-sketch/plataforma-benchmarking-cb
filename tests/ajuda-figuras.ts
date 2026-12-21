import { fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import figurasJson from '../src/data/relatorio/figuras.json';
import type { ChamadaMotor, DadosBrutos } from '../src/data/relatorio/tipos';
import App from '../src/App';
import { desenharChamadas } from '../src/components/figuras/desenhar';
import { corrigirTexto } from '../src/data/relatorio/correcoes-texto';
import { DADOS } from '../src/data/relatorio/dados';
import { CHAVE_DO_HTML, criarContexto, type ContextoFigura } from '../src/lib/selecao';
import { ESTADO_INICIAL, type EstadoPagina } from '../src/state/pagina';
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
  if (me === 'preenchido') for (const [k, texto] of Object.entries(mePreenchido)) if (Object.hasOwn(CHAVE_DO_HTML, k)) valores[CHAVE_DO_HTML[k]] = texto;
  return criarContexto({ ...ESTADO_INICIAL, ufs, valores }, dados.D);
}

/** Desenha a página inteira e abre os 5 temas ("Abrir todos"), como os testes que precisam das figuras na tela. */
export function renderizarAppAberto(): ReturnType<typeof render> {
  const resultado = render(createElement(App));
  fireEvent.click(screen.getByRole('button', { name: 'Abrir todos' }));
  return resultado;
}

/** Abre a parte opcional do painel ("Quero comparar com o meu confinamento") se estiver fechada, como a pessoa faz com um clique. */
export function abrirMeusIndices(): void {
  const botao = screen.getByRole('button', { name: 'Quero comparar com o meu confinamento (opcional)' });
  if (botao.getAttribute('aria-expanded') !== 'true') fireEvent.click(botao);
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

// ---------------------------------------------------------------------------------------------------------------
// Gabarito do HTML por cenário (usado pelos testes de paridade dos capítulos das Tasks 8 a 12)
// ---------------------------------------------------------------------------------------------------------------

export interface Cenario {
  id: string;
  ufs: string[];
  me: 'vazio' | 'preenchido';
  m24: string;
  lot: number;
  completo: boolean;
  cartoes: Record<string, { tk: string; grafico: string[] }>;
}

export const CENARIOS = (gabarito as unknown as { cenarios: Cenario[] }).cenarios;
export const COMPLETOS = CENARIOS.filter((c) => c.completo);
export const PARCIAIS = CENARIOS.filter((c) => !c.completo);

/** Estado da página equivalente ao estado do HTML do gabarito: os números do produtor entram como digitados. */
export function estadoDoCenario(c: Cenario): EstadoPagina {
  const valores: Record<string, string> = {};
  for (const [k, texto] of Object.entries(c.me === 'preenchido' ? mePreenchido : {})) if (texto !== '') if (Object.hasOwn(CHAVE_DO_HTML, k)) valores[CHAVE_DO_HTML[k]] = texto;
  return { ...ESTADO_INICIAL, ufs: c.ufs, valores };
}

/** Contexto com estados e números do produtor dados por chave de campo ("machos.gmd", "extras.capacidade"...). */
export function ctxCom(ufs: string[], valores: Record<string, string> = {}, depreciacao: EstadoPagina['depreciacao'] = null): ContextoFigura {
  return criarContexto({ ...ESTADO_INICIAL, ufs, valores, depreciacao }, dados.D);
}

/** Texto de um elemento do DOM, um trecho por nó de texto (como o gabarito do HTML). */
export function textosDoElemento(el: Element): string {
  const andador = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const partes: string[] = [];
  for (let n = andador.nextNode(); n; n = andador.nextNode()) {
    const t = normalizar(n.textContent ?? '');
    if (t !== '') partes.push(t);
  }
  return partes.join(' ');
}

export const textoCorrido = (no: ReactNode): string => normalizar(render(createElement('div', null, no)).container.textContent ?? '');

/** Dados do HTML com a lista de correções de texto aplicada (o que o aplicativo usa): títulos, notas e aberturas. */
export const dadosCorrigidos = DADOS;

/** Texto do gabarito do HTML como deve sair do aplicativo: espaços normalizados e lista de correções aplicada. */
export const doHtml = (texto: string): string => corrigirTexto(normalizar(texto));

/**
 * Para GMD e GMC: o HTML imprimia 2 casas ("1,60"); o relatório e a ferramenta usam 1 ("1,6", revisão 2, item 3). Tira o
 * zero a mais depois da correção de texto. Vale só para os gabaritos dessas duas métricas.
 * As casas que a ferramenta mostra (1 nos indicadores técnicos, 2 nos custos) são fixadas, uma a uma e contra o relatório
 * oficial, por tests/casas-relatorio.test.tsx; esta função só alinha o gabarito do HTML a elas.
 */
export const doHtmlComCasasDoRelatorio = (texto: string): string => doHtml(texto).replace(/(\d,\d)0(?!\d)/g, '$1');

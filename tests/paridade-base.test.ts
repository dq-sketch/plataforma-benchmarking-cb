import { render } from '@testing-library/react';
import { createElement, Fragment, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import figurasJson from '../src/data/relatorio/figuras.json';
import type { DadosBrutos } from '../src/data/relatorio/tipos';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { CHAVE_DO_HTML, criarContexto, type ContextoFigura } from '../src/lib/selecao';
import { ESTADO_INICIAL, type EstadoPagina } from '../src/state/pagina';
import { corrigirTexto } from '../src/data/relatorio/correcoes-texto';
import { DADOS } from '../src/data/relatorio/dados';
import gabarito from './fixtures/html-textos.json';

const dados = figurasJson as unknown as DadosBrutos;

interface Cenario {
  id: string;
  ufs: string[];
  me: 'vazio' | 'preenchido';
  completo: boolean;
  cartoes: Record<string, { tk: string; grafico: string[] }>;
}
const { cenarios: todos, mePreenchido } = gabarito as unknown as { cenarios: Cenario[]; mePreenchido: Record<string, string> };
const cenarios = todos.filter((c) => c.completo);

const normalizar = (t: string) => t.replace(/\s+/g, ' ').trim();

/** Estado da página equivalente ao estado do HTML do gabarito (os números do produtor entram como digitados). */
export function estadoDoCenario(c: Cenario): EstadoPagina {
  const valores: Record<string, string> = {};
  for (const [k, texto] of Object.entries(c.me === 'preenchido' ? mePreenchido : {})) if (texto !== '') if (Object.hasOwn(CHAVE_DO_HTML, k)) valores[CHAVE_DO_HTML[k]] = texto;
  return { ...ESTADO_INICIAL, ufs: c.ufs, valores };
}

function textoCorrido(no: ReactNode): string {
  return normalizar(render(createElement('div', null, no)).container.textContent ?? '');
}

/** Textos do gráfico (rótulos e valores) na ordem do documento, um por nó de texto, como o gabarito do HTML. */
function textosDoGrafico(no: ReactNode): string {
  const { container } = render(createElement(Fragment, null, no));
  const andador = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const partes: string[] = [];
  for (let n = andador.nextNode(); n; n = andador.nextNode()) {
    const t = normalizar(n.textContent ?? '');
    if (t !== '') partes.push(t);
  }
  return partes.join(' ');
}

const FIGURAS = ['Figura 27', 'Figura 28', 'Figura 32', 'Figura 34'];

describe('paridade com o HTML do cliente: capítulo manejo', () => {
  const manejo = figurasDoCapitulo('manejo');

  it('registra as 4 figuras do capítulo, na ordem do HTML, com título e nota do figuras.json', () => {
    expect(manejo.map((f) => f.fig)).toEqual(FIGURAS);
    for (const f of manejo) {
      const bruta = DADOS.figuras.find((b) => b.capitulo === 'manejo' && b.fig === f.fig);
      expect(f.capitulo).toBe('manejo');
      expect(f.titulo).toBe(bruta?.titulo);
      expect(f.nota).toBe(bruta?.nota ?? undefined);
    }
  });

  it('o gabarito cobre as 4 seleções, com e sem números do produtor', () => {
    expect(cenarios.map((c) => c.id)).toEqual([
      'ufs=nenhum|me=vazio',
      'ufs=nenhum|me=preenchido',
      'ufs=GO|me=vazio',
      'ufs=GO|me=preenchido',
      'ufs=GO+TO+MT|me=vazio',
      'ufs=GO+TO+MT|me=preenchido',
      'ufs=AC+RJ|me=vazio',
      'ufs=AC+RJ|me=preenchido',
    ]);
  });

  for (const c of cenarios) {
    describe(c.id, () => {
      const ctx: ContextoFigura = criarContexto(estadoDoCenario(c), dados.D);
      for (const fig of FIGURAS) {
        const alvo = c.cartoes[`manejo:${fig}`];

        it(`${fig}: conclusão igual ao texto do HTML`, () => {
          const f = manejo.find((x) => x.fig === fig);
          expect(textoCorrido(f?.conclusao(ctx))).toBe(corrigirTexto(normalizar(alvo.tk)));
        });

        it(`${fig}: rótulos e valores do gráfico iguais aos do HTML`, () => {
          const f = manejo.find((x) => x.fig === fig);
          expect(textosDoGrafico(f?.grafico(ctx))).toBe(corrigirTexto(normalizar(alvo.grafico.join(' '))));
        });
      }
    });
  }

  it('a conclusão da Figura 34 não menciona o produtor, nem com os números preenchidos', () => {
    const f = manejo.find((x) => x.fig === 'Figura 34');
    const cheio = cenarios.find((c) => c.id === 'ufs=GO|me=preenchido');
    if (!cheio) throw new Error('cenário ausente');
    expect(textoCorrido(f?.conclusao(criarContexto(estadoDoCenario(cheio), dados.D)))).not.toMatch(/você|sua |seu /i);
  });

  it('Figura 34: os três ramos de comparação com a média (acima, em linha, abaixo), com asterisco na tabela', () => {
    // O gabarito não tem estado exatamente na média (PR*, 2,1); o HTML diz "em linha com da média" (corrigido na lista).
    const f = manejo.find((x) => x.fig === 'Figura 34');
    const ctx = criarContexto({ ...ESTADO_INICIAL, ufs: ['PR', 'MT', 'RJ'] }, dados.D);
    expect(textoCorrido(f?.conclusao(ctx))).toBe(
      'A média nacional é de 2,1 giros por ano. PR roda 2,1 giros, em linha com a média. MT roda 2,2 giros, acima da média. RJ roda 0,9 giros, abaixo da média: 57% menos uso anual da mesma estrutura.',
    );
  });

  it('estado fora da tabela: a Figura 34 avisa que não aparece neste recorte', () => {
    const f = manejo.find((x) => x.fig === 'Figura 34');
    const ctx = criarContexto({ ...ESTADO_INICIAL, ufs: ['AC', 'AL'] }, dados.D);
    expect(textoCorrido(f?.conclusao(ctx))).toBe('A média nacional é de 2,1 giros por ano. AC e AL não aparecem neste recorte.');
  });
});

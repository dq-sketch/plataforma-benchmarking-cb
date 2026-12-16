import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { desenharChamadas, notaExplicaAsterisco } from '../src/components/figuras/desenhar';
import figurasJson from '../src/data/relatorio/figuras.json';
import type { DadosBrutos, Motor } from '../src/data/relatorio/tipos';
import { criarContexto } from '../src/lib/selecao';
import { ESTADO_INICIAL } from '../src/state/pagina';
import gabarito from './fixtures/html-textos.json';

const dados = figurasJson as unknown as DadosBrutos;
const normalizar = (t: string) => t.replace(/\s+/g, ' ').trim();

interface Cenario {
  id: string;
  ufs: string[];
  me: 'vazio' | 'preenchido';
  completo: boolean;
  cartoes: Record<string, { tk: string; grafico: string[] }>;
}
const cenarios = (gabarito as unknown as { cenarios: Cenario[] }).cenarios.filter(
  (c) => c.completo && c.me === 'vazio' && (c.ufs.length === 0 || c.ufs.length === 3),
);

function textos(no: ReturnType<typeof desenharChamadas>): string {
  const { container } = render(<>{no}</>);
  const andador = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const partes: string[] = [];
  for (let n = andador.nextNode(); n; n = andador.nextNode()) {
    const t = normalizar(n.textContent ?? '');
    if (t !== '') partes.push(t);
  }
  return partes.join(' ');
}

// Réguas e faixas têm legenda e rótulos próprios (Task 5) e não repetem a do HTML (que traz o selo "melhor que ~N%").
const SEM_PARIDADE_DE_TEXTO: Motor[] = ['custom', 'ranges', 'spans'];

describe('desenharChamadas: o mapeador genérico reproduz o texto do gráfico do HTML', () => {
  const figuras = dados.figuras.filter((f) => !f.chamadas.some((c) => SEM_PARIDADE_DE_TEXTO.includes(c.motor)));

  it('cobre barras, grupos, empilhado, linha e rosca', () => {
    const motores = new Set(figuras.flatMap((f) => f.chamadas.map((c) => c.motor)));
    expect([...motores].sort()).toEqual(['bars', 'donut', 'groups', 'line', 'stack']);
  });

  for (const c of cenarios) {
    describe(c.id, () => {
      const ctx = criarContexto({ ...ESTADO_INICIAL, ufs: c.ufs }, dados.D);
      for (const f of figuras) {
        it(`${f.capitulo}: ${f.fig}`, () => {
          const alvo = normalizar(c.cartoes[`${f.capitulo}:${f.fig}`].grafico.join(' '));
          const no = desenharChamadas(f.chamadas, ctx, { semNota: notaExplicaAsterisco(f.nota) });
          expect(textos(no)).toBe(alvo);
        });
      }
    });
  }
});

describe('desenharChamadas: casos de borda do mapeamento', () => {
  const barras = (opcoes: object) => [
    { motor: 'bars' as const, args: [[{ l: 'A', v: 2, uf: 'GO' }, { l: 'B', v: 4, uf: 'TO' }], { unit: '', dec: 1, ...opcoes }] },
  ];
  const ctxCom = (valores: Record<string, string>, ufs: string[] = []) =>
    criarContexto({ ...ESTADO_INICIAL, ufs, valores }, dados.D);

  it('meKey: a barra "Você" só entra com número válido', () => {
    const sem = render(<>{desenharChamadas(barras({ meKey: 'giros' }), ctxCom({}))}</>).container;
    expect(sem.textContent).not.toContain('Você');
    const zero = render(<>{desenharChamadas(barras({ meKey: 'giros' }), ctxCom({ 'extras.giros': '0' }))}</>).container;
    expect(zero.textContent).not.toContain('Você');
    const com = render(<>{desenharChamadas(barras({ meKey: 'giros' }), ctxCom({ 'extras.giros': '3' }))}</>).container;
    expect(com.textContent).toContain('Você');
  });

  it('meKey com `max` gravado: produtor acima do máximo estica o eixo (a barra dele não passa do limite)', () => {
    const { container } = render(<>{desenharChamadas(barras({ meKey: 'giros', max: 4.16 }), ctxCom({ 'extras.giros': '8' }))}</>);
    const frac = [...container.querySelectorAll<HTMLElement>('[data-preenchimento]')].map((i) => Number(i.style.getPropertyValue('--frac')));
    expect(Math.max(...frac)).toBeLessThanOrEqual(1);
    expect(frac).toContain(Number((4 / (8 * 1.04)).toFixed(4)));
  });

  it('estados selecionados ganham destaque nas barras e nos grupos', () => {
    const { container } = render(<>{desenharChamadas(barras({}), ctxCom({}, ['GO']))}</>);
    expect(container.querySelectorAll('[data-destaque]')).toHaveLength(1);
    const grupos = [{ motor: 'groups' as const, args: [[{ l: 'A', v: [1, 2], uf: 'TO' }, { l: 'B', v: [3, null], uf: 'GO' }], ['S1', 'S2'], {}] }];
    const g = render(<>{desenharChamadas(grupos, ctxCom({}, ['TO']))}</>).container;
    expect(g.querySelectorAll('[data-destaque]')).toHaveLength(1);
  });

  it('rótulo do HTML vira texto puro (nada de marcação)', () => {
    const itens = [{ motor: 'bars' as const, args: [[{ l: 'Água<br><small style="x">(m²)</small> &amp; &lt;b&gt;', v: 1 }], {}] }];
    const { container } = render(<>{desenharChamadas(itens, ctxCom({}))}</>);
    expect(container.querySelector('small')).toBeNull();
    expect(container.querySelector('[data-rotulo]')?.getAttribute('data-rotulo')).toBe('Água\n(m²) & <b>');
  });

  it('chamada `custom` não desenha nada aqui', () => {
    const { container } = render(<>{desenharChamadas([{ motor: 'custom', args: ['<p>x</p>'] }], ctxCom({}))}</>);
    expect(container.textContent).toBe('');
  });

  it('nota que explica o asterisco: sem legenda padrão repetida', () => {
    expect(notaExplicaAsterisco('* Base amostral menor que quatro propriedades.')).toBe(true);
    expect(notaExplicaAsterisco('Múltipla resposta.')).toBe(false);
    expect(notaExplicaAsterisco(null)).toBe(false);
  });
});

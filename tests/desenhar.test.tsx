import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { desenharChamadas, notaExplicaAsterisco } from '../src/components/figuras/desenhar';
import type { Motor } from '../src/data/relatorio/tipos';
import { criarContexto } from '../src/lib/selecao';
import { ESTADO_INICIAL } from '../src/state/pagina';
import { contexto, dados, ME, normalizar, SELECOES, textosDe } from './ajuda-figuras';
import gabarito from './fixtures/html-textos.json';

interface Cenario {
  id: string;
  ufs: string[];
  me: 'vazio' | 'preenchido';
  completo: boolean;
  cartoes: Record<string, { tk: string; grafico: string[] }>;
}
const completos = (gabarito as unknown as { cenarios: Cenario[] }).cenarios.filter((c) => c.completo);

// Réguas e faixas têm legenda e rótulos próprios (Task 5) e não repetem a do HTML (que traz o selo "melhor que ~N%");
// a estrutura delas é conferida em desenhar-estrutura.test.tsx.
const SEM_PARIDADE_DE_TEXTO: Motor[] = ['custom', 'ranges', 'spans'];

// Com os números do produtor preenchidos, estas três figuras do HTML acrescentam a linha "Você" no código do próprio
// cartão (não vem do `figuras.json`): precisam de `grafico` próprio nas Tasks 10-12 e o mapeador genérico não a desenha.
const PRECISA_DE_GRAFICO_PROPRIO_COM_PRODUTOR = new Set(['custos:Figura 60', 'nutricao:Figura 72', 'pessoas:Figura 129']);

describe('desenharChamadas: o mapeador genérico reproduz o texto do gráfico do HTML', () => {
  const figuras = dados.figuras.filter((f) => !f.chamadas.some((c) => SEM_PARIDADE_DE_TEXTO.includes(c.motor)));

  it('cobre barras, grupos, empilhado, linha e rosca', () => {
    const motores = new Set(figuras.flatMap((f) => f.chamadas.map((c) => c.motor)));
    expect([...motores].sort()).toEqual(['bars', 'donut', 'groups', 'line', 'stack']);
  });

  it('o gabarito tem as 4 seleções com e sem números do produtor', () => {
    expect(completos.map((c) => `${c.ufs.join('+')}|${c.me}`).sort()).toEqual(
      SELECOES.flatMap((u) => ME.map((m) => `${u.join('+')}|${m}`)).sort(),
    );
  });

  for (const c of completos) {
    describe(c.id, () => {
      const ctx = contexto(c.ufs, c.me);
      for (const f of figuras) {
        const chave = `${f.capitulo}:${f.fig}`;
        if (c.me === 'preenchido' && PRECISA_DE_GRAFICO_PROPRIO_COM_PRODUTOR.has(chave)) continue;
        it(chave, () => {
          const alvo = normalizar(c.cartoes[chave].grafico.join(' '));
          const no = desenharChamadas(f.chamadas, ctx, { semNota: notaExplicaAsterisco(f.nota) });
          expect(textosDe(no)).toBe(alvo);
        });
      }
    });
  }

  it('as três exclusões existem mesmo e só diferem do HTML por causa da linha "Você"', () => {
    for (const chave of PRECISA_DE_GRAFICO_PROPRIO_COM_PRODUTOR) {
      const f = dados.figuras.find((x) => `${x.capitulo}:${x.fig}` === chave);
      expect(f, chave).toBeDefined();
      expect(f?.meKeys?.length, chave).toBeGreaterThan(0);
      const vazio = completos.find((c) => c.ufs.length === 0 && c.me === 'vazio');
      const cheio = completos.find((c) => c.ufs.length === 0 && c.me === 'preenchido');
      // sem produtor a figura bate; com produtor, o HTML mostra mais texto do que o mapeador sabe desenhar
      expect(textosDe(desenharChamadas(f!.chamadas, contexto([], 'vazio'), { semNota: notaExplicaAsterisco(f!.nota) }))).toBe(
        normalizar(vazio!.cartoes[chave].grafico.join(' ')),
      );
      expect(normalizar(cheio!.cartoes[chave].grafico.join(' '))).not.toBe(normalizar(vazio!.cartoes[chave].grafico.join(' ')));
    }
  });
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

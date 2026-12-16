import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import BarraTopo from '../src/components/BarraTopo';
import figurasJson from '../src/data/relatorio/figuras.json';
import { CAPITULOS } from '../src/lib/capitulos';

const IDS_DO_HTML = [
  'indices',
  'iep',
  'custos',
  'manejo',
  'reposicao',
  'venda',
  'gestao',
  'nutricao',
  'sanidade',
  'infra',
  'pessoas',
];

describe('CAPITULOS', () => {
  it('são os 11 do HTML do cliente, na ordem, com título e abertura do figuras.json', () => {
    expect(CAPITULOS.map((c) => c.id)).toEqual(IDS_DO_HTML);
    expect(CAPITULOS).toEqual(
      figurasJson.capitulos.map((c) => ({ id: c.id, titulo: c.titulo, abertura: c.abertura })),
    );
    for (const c of CAPITULOS) {
      expect(c.titulo).not.toBe('');
      expect(c.abertura).not.toBe('');
    }
  });
});

function montar(props: Partial<Parameters<typeof BarraTopo>[0]> = {}) {
  const aoIrParaMeusDados = vi.fn();
  render(<BarraTopo capitulos={CAPITULOS} ativo={null} ufs={[]} aoIrParaMeusDados={aoIrParaMeusDados} {...props} />);
  return { aoIrParaMeusDados, nav: screen.getByRole('navigation', { name: 'Temas' }) };
}

describe('BarraTopo', () => {
  it('é a navegação "Temas" com os 11 capítulos, na ordem do HTML, como âncoras para a seção', () => {
    const { nav } = montar();
    const itens = within(nav).getAllByRole('link');
    expect(itens).toHaveLength(11);
    expect(itens.map((a) => a.textContent)).toEqual(CAPITULOS.map((c) => c.titulo));
    expect(itens.map((a) => a.getAttribute('href'))).toEqual(IDS_DO_HTML.map((id) => `#${id}`));
  });

  it('marca só o capítulo atual com aria-current="true"', () => {
    const { nav } = montar({ ativo: 'custos' });
    const marcados = within(nav)
      .getAllByRole('link')
      .filter((a) => a.getAttribute('aria-current') === 'true');
    expect(marcados.map((a) => a.textContent)).toEqual(['Custos']);
  });

  it('sem capítulo atual (ainda no começo da página), nenhum é marcado', () => {
    const { nav } = montar({ ativo: null });
    for (const a of within(nav).getAllByRole('link')) expect(a).not.toHaveAttribute('aria-current');
  });

  it('os botões e as âncoras têm alvo de toque de pelo menos 48 px (min-h-12)', () => {
    const { nav } = montar();
    for (const a of within(nav).getAllByRole('link')) expect(a).toHaveClass('min-h-12');
    expect(screen.getByRole('button', { name: 'Meus dados' })).toHaveClass('min-h-12');
  });

  it('sem estados escolhidos, o botão do fim diz "Meus dados"', async () => {
    const { aoIrParaMeusDados } = montar();
    const botao = screen.getByRole('button', { name: 'Meus dados' });
    await userEvent.setup().click(botao);
    expect(aoIrParaMeusDados).toHaveBeenCalledTimes(1);
  });

  it('com estados escolhidos, o botão do fim diz "Estados: GO, TO" e leva ao mesmo lugar', async () => {
    const { aoIrParaMeusDados } = montar({ ufs: ['GO', 'TO'] });
    expect(screen.queryByRole('button', { name: 'Meus dados' })).toBeNull();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Estados: GO, TO' }));
    expect(aoIrParaMeusDados).toHaveBeenCalledTimes(1);
  });

  it('o botão do fim fica fora da lista de temas (a lista rola; ele não)', () => {
    const { nav } = montar({ ufs: ['GO'] });
    expect(within(nav).queryByRole('button')).toBeNull();
  });
});

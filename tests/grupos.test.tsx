import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Grupos } from '../src/components/graficos/Grupos';
import { Legenda } from '../src/components/graficos/Legenda';
import type { DadosBrutos } from '../src/data/relatorio/tipos';
import figurasJson from '../src/data/relatorio/figuras.json';
import { corrigirDados } from '../src/data/relatorio/correcoes-texto';
import { larguraBarra, NOTA_AMOSTRA_REDUZIDA, type ItemGrupo } from '../src/lib/graficos';

// Os mesmos dados que a página usa (com a lista nomeada de correções de texto aplicada).
const dados = corrigirDados(figurasJson as unknown as DadosBrutos);

/** Figura 27 (critérios de escolha de lote), com `cls` e `max` do HTML: 2 séries. */
const fig27 = dados.figuras.find((f) => f.capitulo === 'manejo' && f.fig === 'Figura 27');
if (!fig27) throw new Error('Figura 27 não encontrada em figuras.json');
const [itensHtml, SERIES, opcoes] = fig27.chamadas[0].args as [
  { l: string; v: (number | null)[] }[],
  string[],
  { cls: number[]; max: number },
];
const ITENS: ItemGrupo[] = itensHtml.map((x) => ({ rotulo: x.l, valores: x.v }));

describe('Legenda', () => {
  it('lista as séries na ordem, com a cor de cada uma', () => {
    const { container } = render(<Legenda series={['A', 'B', 'C']} classes={[1, 0, 3]} />);
    expect(screen.getAllByRole('listitem').map((l) => l.textContent)).toEqual(['A', 'B', 'C']);
    const amostras = [...container.querySelectorAll('[data-amostra]')];
    expect(amostras.map((a) => a.className.match(/bg-serie-\d/)?.[0])).toEqual(['bg-serie-1', 'bg-serie-0', 'bg-serie-3']);
  });

  it('sem `classes`, a série i usa a cor i', () => {
    const { container } = render(<Legenda series={['A', 'B']} />);
    expect([...container.querySelectorAll('[data-amostra]')].map((a) => a.className.match(/bg-serie-\d/)?.[0])).toEqual([
      'bg-serie-0',
      'bg-serie-1',
    ]);
  });
});

describe('Grupos com a Figura 27 real', () => {
  it('desenha uma barra por série e por item, com valor formatado em pt-BR e legenda', () => {
    const { container } = render(
      <Grupos itens={ITENS} series={SERIES} classes={opcoes.cls} ufsDestaque={[]} unidade="%" casas={1} max={opcoes.max} />,
    );
    expect(container.querySelectorAll('[role="img"]')).toHaveLength(14);
    expect(screen.getByRole('img', { name: 'Peso inicial, Citado como critério: 91,2%' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Peso inicial, Principal critério: 48,2%' })).toBeInTheDocument();
    expect(screen.getByText('Citado como critério', { selector: 'li' })).toBeInTheDocument();
  });

  it('usa classes de cor do HTML (cls [1,0]): primeira série na cor 1, segunda na cor 0', () => {
    const { container } = render(
      <Grupos itens={ITENS} series={SERIES} classes={opcoes.cls} ufsDestaque={[]} unidade="%" casas={1} max={100} />,
    );
    const barras = container.querySelectorAll('[data-preenchimento]');
    expect(barras[0]).toHaveClass('bg-serie-1');
    expect(barras[1]).toHaveClass('bg-serie-0');
  });

  it('largura relativa ao `max` informado', () => {
    const { container } = render(
      <Grupos itens={ITENS} series={SERIES} ufsDestaque={[]} unidade="%" casas={1} max={100} />,
    );
    const primeira = container.querySelector('[data-preenchimento]') as HTMLElement;
    expect(primeira.style.getPropertyValue('--frac')).toBe(larguraBarra(91.2, 100).toFixed(4));
  });

  it('valor null não desenha barra nem texto, e a outra série continua', () => {
    const { container } = render(
      <Grupos
        itens={[{ rotulo: 'SP', uf: 'SP', valores: [10, null] }]}
        series={['A', 'B']}
        ufsDestaque={[]}
        unidade="%"
        casas={0}
      />,
    );
    expect(container.querySelectorAll('[role="img"]')).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'SP, A: 10%' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /SP, B/ })).not.toBeInTheDocument();
  });

  it('todos os valores null: não quebra e não desenha barras', () => {
    const { container } = render(
      <Grupos itens={[{ rotulo: 'SP', valores: [null, null] }]} series={['A', 'B']} ufsDestaque={[]} unidade="%" casas={0} />,
    );
    expect(container.querySelectorAll('[role="img"]')).toHaveLength(0);
  });

  it('estado selecionado: o grupo todo ganha a marca de destaque e "selecionado" no nome', () => {
    const { container } = render(
      <Grupos
        itens={[
          { rotulo: 'GO', uf: 'GO', valores: [1, 2] },
          { rotulo: 'SP', uf: 'SP', valores: [3, 4] },
        ]}
        series={['A', 'B']}
        ufsDestaque={['GO']}
        unidade="%"
        casas={0}
      />,
    );
    const marcados = container.querySelectorAll('[data-destaque]');
    expect(marcados).toHaveLength(1);
    expect(marcados[0]).toHaveAttribute('role', 'group');
    expect(marcados[0]).toHaveAttribute('aria-label', 'GO, selecionado');
    expect(within(marcados[0] as HTMLElement).getAllByRole('img')).toHaveLength(2);
    expect(container.querySelector('[data-rotulo="GO"]')).toHaveClass('font-bold');
  });

  it('item com `destaque: true` é marcado mesmo sem UF', () => {
    const { container } = render(
      <Grupos itens={[{ rotulo: 'X', valores: [1], destaque: true }]} series={['A']} ufsDestaque={[]} unidade="" casas={0} />,
    );
    expect(container.querySelectorAll('[data-destaque]')).toHaveLength(1);
  });

  it('nota de amostra reduzida só quando há rótulo com asterisco', () => {
    const { rerender } = render(
      <Grupos itens={[{ rotulo: 'RO*', uf: 'RO*', valores: [1] }]} series={['A']} ufsDestaque={[]} unidade="" casas={0} />,
    );
    expect(screen.getByText(NOTA_AMOSTRA_REDUZIDA)).toBeInTheDocument();
    rerender(<Grupos itens={[{ rotulo: 'SP', valores: [1] }]} series={['A']} ufsDestaque={[]} unidade="" casas={0} />);
    expect(screen.queryByText(NOTA_AMOSTRA_REDUZIDA)).not.toBeInTheDocument();
  });

  it('sem itens: só a legenda, sem quebrar', () => {
    const { container } = render(<Grupos itens={[]} series={['A']} ufsDestaque={[]} unidade="" casas={0} />);
    expect(container.querySelectorAll('[role="img"]')).toHaveLength(0);
  });
});

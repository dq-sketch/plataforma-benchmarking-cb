import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Rosca } from '../src/components/graficos/Rosca';
import figurasJson from '../src/data/relatorio/figuras.json';
import type { DadosBrutos } from '../src/data/relatorio/tipos';

const dados = figurasJson as unknown as DadosBrutos;

function partesDe(capitulo: string, fig: string, indice = 0) {
  const f = dados.figuras.find((x) => x.capitulo === capitulo && x.fig === fig);
  if (!f) throw new Error(`${capitulo}:${fig} não encontrada em figuras.json`);
  const args = f.chamadas.filter((c) => c.motor === 'donut')[indice].args as [{ l: string; v: number; c: number }[]];
  return args[0].map((p) => ({ rotulo: p.l, valor: p.v, classe: p.c }));
}

const arcos = (c: HTMLElement) => [...c.querySelectorAll('[data-arco]')] as SVGElement[];

describe('Rosca com a Figura 48 real (parceria com a indústria, 82,5 / 17,5)', () => {
  const partes = partesDe('venda', 'Figura 48');

  it('mostra na lista o rótulo e o percentual de cada fatia, com vírgula', () => {
    render(<Rosca partes={partes} />);
    const itens = screen.getAllByRole('listitem', { hidden: true });
    expect(itens.map((i) => i.textContent)).toEqual(['Possui algum tipo de parceria82,5%', 'Sem parceria17,5%']);
    expect(screen.getByText('82,5%')).toBeInTheDocument();
    expect(screen.getByText('17,5%')).toBeInTheDocument();
  });

  it('desenha uma fatia por parte, na cor da série, com comprimento proporcional', () => {
    const { container } = render(<Rosca partes={partes} />);
    const a = arcos(container);
    expect(a).toHaveLength(2);
    expect(a.map((x) => x.getAttribute('class')?.match(/stroke-serie-\d/)?.[0])).toEqual(['stroke-serie-0', 'stroke-serie-1']);
    const comp = a.map((x) => Number(x.getAttribute('stroke-dasharray')?.split(' ')[0]));
    expect(comp[0] / comp[1]).toBeGreaterThan(4); // 82,5 / 17,5 ≈ 4,7 (folga entre fatias incluída)
    expect(comp[0] / comp[1]).toBeLessThan(5);
  });

  it('o SVG é uma imagem com todas as fatias no nome; a lista visível não é lida duas vezes', () => {
    const { container } = render(<Rosca partes={partes} />);
    expect(screen.getByRole('img', { name: 'Possui algum tipo de parceria 82,5%, Sem parceria 17,5%' })).toBeInTheDocument();
    expect(container.querySelector('ul')).toHaveAttribute('aria-hidden', 'true');
  });

  it('cada item da lista tem amostra de cor igual à da fatia (e o texto que a identifica)', () => {
    const { container } = render(<Rosca partes={partes} />);
    const amostras = [...container.querySelectorAll('[data-amostra]')];
    expect(amostras.map((x) => x.className.match(/bg-serie-\d/)?.[0])).toEqual(['bg-serie-0', 'bg-serie-1']);
  });
});

describe('Rosca: outros casos reais e limites', () => {
  it('três fatias (Figura 103) mantêm a cor de cada `classe`, mesmo fora de ordem (Figuras 109/111)', () => {
    const f103 = render(<Rosca partes={partesDe('sanidade', 'Figura 103')} />).container;
    expect(arcos(f103)).toHaveLength(3);
    const baia = render(<Rosca partes={partesDe('infra', 'Figuras 109 e 111', 1)} />).container;
    expect(arcos(baia).map((x) => x.getAttribute('class')?.match(/stroke-serie-\d/)?.[0])).toEqual([
      'stroke-serie-0',
      'stroke-serie-2',
      'stroke-serie-1',
    ]);
  });

  it('valores que não somam 100 usam o total: a lista soma 100%', () => {
    render(<Rosca partes={[{ rotulo: 'A', valor: 30, classe: 0 }, { rotulo: 'B', valor: 10, classe: 1 }]} />);
    expect(screen.getByText('75,0%')).toBeInTheDocument();
    expect(screen.getByText('25,0%')).toBeInTheDocument();
  });

  it('fatia de zero fica na lista, sem arco; valor inválido sai; tudo zero não gera NaN', () => {
    const { container } = render(
      <Rosca partes={[{ rotulo: 'Sim', valor: 100, classe: 0 }, { rotulo: 'Não', valor: 0, classe: 1 }, { rotulo: 'Lixo', valor: Number.NaN, classe: 2 }]} />,
    );
    expect(arcos(container)).toHaveLength(1);
    expect(within(container.querySelector('ul') as HTMLElement).queryByText('Lixo')).toBeNull();
    expect(screen.getByText('0,0%')).toBeInTheDocument();
    const tudoZero = render(<Rosca partes={[{ rotulo: 'A', valor: 0, classe: 0 }]} />).container;
    expect(tudoZero.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it('uma fatia de 100% fecha o círculo; lista vazia não desenha nada', () => {
    const { container } = render(<Rosca partes={[{ rotulo: 'Todos', valor: 100, classe: 0 }]} />);
    const comp = Number(arcos(container)[0].getAttribute('stroke-dasharray')?.split(' ')[0]);
    expect(comp).toBeCloseTo(2 * Math.PI * 44, 1);
    const vazio = render(<Rosca partes={[]} />);
    expect(vazio.container).toBeEmptyDOMElement();
  });

  it('nenhuma cor, fonte ou valor visual em atributos (só classes do tema)', () => {
    const { container } = render(<Rosca partes={partesDe('sanidade', 'Figura 91')} />);
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|font-family|var\(--/);
  });
});

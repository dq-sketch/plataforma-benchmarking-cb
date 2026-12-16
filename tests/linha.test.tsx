import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Linha } from '../src/components/graficos/Linha';
import figurasJson from '../src/data/relatorio/figuras.json';
import type { DadosBrutos } from '../src/data/relatorio/tipos';

const dados = figurasJson as unknown as DadosBrutos;

function chamada(capitulo: string, fig: string) {
  const f = dados.figuras.find((x) => x.capitulo === capitulo && x.fig === fig);
  if (!f) throw new Error(`${capitulo}:${fig} não encontrada em figuras.json`);
  return f.chamadas[0].args;
}

type SerieHtml = { n: string; c: number; v: number[]; below?: boolean[] };
/** Figura 58 (GMD por edição): uma série, com `aria` do próprio HTML. */
const [xs58, series58, op58] = chamada('indices', 'Figura 58') as [
  string[],
  SerieHtml[],
  { min: number; max: number; dec: number; aria: string },
];
/** Figura 66 (proteção de preços): duas séries, a segunda com rótulos abaixo dos pontos. */
const [xs66, series66, op66] = chamada('venda', 'Figura 66') as [
  string[],
  SerieHtml[],
  { min: number; max: number; dec: number; unit: string },
];
const paraSeries = (s: SerieHtml[]) =>
  s.map((x) => ({ nome: x.n, classe: x.c, valores: x.v, abaixo: x.below ? x.below : undefined }));

const svgDe = (c: HTMLElement) => c.querySelector('svg[role="img"]') as SVGSVGElement;
const pontosTexto = (c: HTMLElement) => [...c.querySelectorAll('[data-ponto-rotulo]')].map((t) => t.textContent);

describe('Linha com a Figura 58 real (GMD médio por edição)', () => {
  const props = { eixoX: xs58, series: paraSeries(series58), min: op58.min, max: op58.max, casas: op58.dec, descricao: op58.aria };

  it('o SVG é uma imagem com a descrição como nome acessível', () => {
    render(<Linha {...props} />);
    expect(screen.getByRole('img', { name: 'GMD de 1,55 em 2020 a 1,59 em 2026' })).toBeInTheDocument();
  });

  it('rotula cada ponto com o valor em vírgula e cada edição no eixo', () => {
    const { container } = render(<Linha {...props} />);
    expect(pontosTexto(container)).toEqual(['1,55', '1,50', '1,50', '1,60', '1,59', '1,60', '1,59']);
    expect([...container.querySelectorAll('[data-eixo-x]')].map((t) => t.textContent)).toEqual(xs58);
  });

  it('grade de 5 linhas, uma linha de série e um marcador por ponto; uma série não tem legenda', () => {
    const { container } = render(<Linha {...props} />);
    expect(container.querySelectorAll('[data-grade]')).toHaveLength(5);
    expect(container.querySelectorAll('[data-serie-linha]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-marcador]')).toHaveLength(7);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('o traçado usa a cor da série por classe do tema (nada de cor em .tsx) e nenhum atributo vira NaN', () => {
    const { container } = render(<Linha {...props} />);
    expect(container.querySelector('[data-serie-linha]')?.getAttribute('class')).toMatch(/stroke-serie-1/);
    expect(container.innerHTML).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('unidade acompanha o valor ("55,6%")', () => {
    const [xs, s, o] = chamada('indices', 'Figura 59') as [string[], SerieHtml[], { min: number; max: number; dec: number; unit: string; aria: string }];
    const { container } = render(
      <Linha eixoX={xs} series={paraSeries(s)} min={o.min} max={o.max} casas={o.dec} unidade={o.unit} descricao={o.aria} />,
    );
    expect(pontosTexto(container)[0]).toBe('55,6%');
  });
});

describe('Linha com a Figura 66 real (duas séries)', () => {
  const props = { eixoX: xs66, series: paraSeries(series66), min: op66.min, max: op66.max, casas: op66.dec, unidade: op66.unit, descricao: 'Proteção de preços' };

  it('mostra a legenda com o nome e a forma de cada série, e rotula os dois conjuntos de pontos', () => {
    const { container } = render(<Linha {...props} />);
    expect(screen.getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Boi gordo', 'Grãos']);
    expect(container.querySelectorAll('li [data-forma]')).toHaveLength(2);
    expect(pontosTexto(container)).toContain('54,9%');
    expect(pontosTexto(container)).toContain('41,0%');
    expect(svgDe(container).querySelectorAll('[data-marcador]')).toHaveLength(10);
  });

  it('as séries se distinguem por forma de marcador, não só por cor', () => {
    const { container } = render(<Linha {...props} />);
    const formas = [...container.querySelectorAll('[data-serie-marcadores]')].map((g) => g.getAttribute('data-forma'));
    expect(formas).toHaveLength(2);
    expect(formas[0]).not.toBe(formas[1]);
    const legenda = [...container.querySelectorAll('li [data-forma]')].map((e) => e.getAttribute('data-forma'));
    expect(legenda).toEqual(formas);
  });

  it('`abaixo` (lista por ponto do HTML ou um booleano) põe o rótulo abaixo do ponto', () => {
    const { container } = render(<Linha {...props} />);
    const grupos = [...container.querySelectorAll('[data-serie-marcadores]')];
    const y = (g: Element, i: number) => Number(g.querySelectorAll('[data-ponto-rotulo]')[i].getAttribute('y'));
    const cy = (g: Element, i: number) => Number(g.querySelectorAll('[data-marcador]')[i].getAttribute('data-cy'));
    expect(y(grupos[0], 0)).toBeLessThan(cy(grupos[0], 0)); // boi gordo: acima
    expect(y(grupos[1], 0)).toBeGreaterThan(cy(grupos[1], 0)); // grãos: abaixo
    const { container: c2 } = render(
      <Linha {...props} series={[{ nome: 'X', classe: 0, valores: [40, 45, 50, 45, 40], abaixo: true }]} />,
    );
    const g = c2.querySelector('[data-serie-marcadores]') as Element;
    expect(y(g, 2)).toBeGreaterThan(cy(g, 2));
  });
});

describe('Linha: casos limite', () => {
  it('um único ponto não lança, não divide por zero e desenha o ponto no meio', () => {
    expect(() => render(<Linha eixoX={['2026']} series={[{ nome: 'GMD', classe: 0, valores: [1.59] }]} min={1.4} max={1.7} casas={2} descricao="GMD de 1,59 em 2026" />)).not.toThrow();
    const { container } = render(<Linha eixoX={['2026']} series={[{ nome: 'GMD', classe: 0, valores: [1.59] }]} min={1.4} max={1.7} casas={2} descricao="GMD" />);
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(pontosTexto(container)).toEqual(['1,59']);
    expect(container.querySelectorAll('[data-marcador]')).toHaveLength(1);
    expect(container.querySelector('[data-serie-linha]')).toBeNull(); // um ponto não faz traço
  });

  it('valor fora de [mín, máx] estica a escala: o ponto fica dentro da área do gráfico', () => {
    const { container } = render(
      <Linha eixoX={['a', 'b', 'c']} series={[{ nome: 'S', classe: 0, valores: [1, 5, 9] }]} min={4} max={6} casas={0} altura={200} descricao="d" />,
    );
    for (const m of container.querySelectorAll('[data-marcador]')) {
      const cy = Number(m.getAttribute('data-cy'));
      expect(cy).toBeGreaterThanOrEqual(0);
      expect(cy).toBeLessThanOrEqual(200);
    }
  });

  it('min = max, séries vazias, eixo vazio e valor não finito não quebram nem geram NaN', () => {
    const { container } = render(
      <Linha eixoX={['a', 'b', 'c']} series={[{ nome: 'S', classe: 0, valores: [5, Number.NaN, 5] }]} min={5} max={5} casas={1} descricao="d" />,
    );
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(container.querySelectorAll('[data-marcador]')).toHaveLength(2);
    const vazio = render(<Linha eixoX={[]} series={[]} min={0} max={1} casas={1} descricao="d" />);
    expect(vazio.container).toBeEmptyDOMElement();
  });

  it('classe de cor inválida cai na série 0', () => {
    const { container } = render(<Linha eixoX={['a', 'b']} series={[{ nome: 'S', classe: 9, valores: [1, 2] }]} min={0} max={3} casas={0} descricao="d" />);
    expect(container.querySelector('[data-serie-linha]')?.getAttribute('class')).toMatch(/stroke-serie-0/);
  });

  it('não há cor, fonte nem valor visual em atributos do SVG (só classes do tema)', () => {
    const { container } = render(
      <Linha eixoX={xs66} series={paraSeries(series66)} min={30} max={60} casas={1} unidade="%" descricao="d" />,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|font-family|var\(--/);
    expect(svgDe(container)).toHaveAttribute('viewBox');
  });
});

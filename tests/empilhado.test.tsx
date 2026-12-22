import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Empilhado } from '../src/components/graficos/Empilhado';
import figurasJson from '../src/data/relatorio/figuras.json';
import type { DadosBrutos } from '../src/data/relatorio/tipos';
import { NOTA_AMOSTRA_REDUZIDA, type LinhaEmpilhada } from '../src/lib/graficos';

const dados = figurasJson as unknown as DadosBrutos;

function chamada(capitulo: string, fig: string) {
  const f = dados.figuras.find((x) => x.capitulo === capitulo && x.fig === fig);
  if (!f) throw new Error(`${capitulo}:${fig} não encontrada em figuras.json`);
  return f.chamadas[0].args;
}

type LinhaHtml = { l: string; uf?: string; v: number[]; hl?: boolean | null };
const paraLinhas = (rows: LinhaHtml[]): LinhaEmpilhada[] =>
  rows.map((r) => ({ rotulo: r.l, uf: r.uf, valores: r.v, destaque: r.hl === true ? true : undefined }));

/** Figura 36 (vias de reposição por estado). */
const [rows36, SERIES36, op36] = chamada('reposicao', 'Figura 36') as [LinhaHtml[], string[], { cls: number[] }];
const VIAS = paraLinhas(rows36);
/** Figura 60 (diária por estado, valores absolutos com total à direita). */
const [rows60, SERIES60, op60] = chamada('custos', 'Figura 60') as [
  LinhaHtml[],
  string[],
  { cls: number[]; abs: number; dec: number; min: number },
];
const DIARIA = paraLinhas(rows60);
/** Figura 37 (como se compra o bezerro): sem estados, detalhe em todas as linhas. */
const [rows37, SERIES37, op37] = chamada('reposicao', 'Figura 37') as [LinhaHtml[], string[], { cls: number[]; lw: string }];

const linhaDe = (container: HTMLElement, rotulo: string) => {
  const el = [...container.querySelectorAll('[data-rotulo]')].find((e) => e.getAttribute('data-rotulo') === rotulo);
  if (!el) throw new Error(`linha "${rotulo}" não encontrada`);
  return el.parentElement as HTMLElement;
};
const barraDe = (container: HTMLElement, rotulo: string) => linhaDe(container, rotulo).querySelector('[role="img"]') as HTMLElement;
const segmentos = (barra: HTMLElement) => [...barra.querySelectorAll('[data-segmento]')] as HTMLElement[];

describe('Empilhado com a Figura 36 real (vias de reposição)', () => {
  it('desenha uma linha por estado, na ordem recebida, com legenda das três vias', () => {
    const { container } = render(<Empilhado linhas={VIAS} series={SERIES36} classes={op36.cls} ufsDestaque={[]} />);
    expect([...container.querySelectorAll('[data-rotulo]')].map((e) => e.getAttribute('data-rotulo'))).toEqual(
      rows36.map((r) => r.l),
    );
    expect(screen.getAllByRole('listitem').map((l) => l.textContent)).toEqual(SERIES36);
  });

  it('segmento de valor 0 não aparece: RJ* (0/100/0) tem um segmento só', () => {
    const { container } = render(<Empilhado linhas={VIAS} series={SERIES36} classes={op36.cls} ufsDestaque={[]} />);
    const segs = segmentos(barraDe(container, 'RJ*'));
    expect(segs).toHaveLength(1);
    expect(segs[0]).toHaveAttribute('data-valor', '100');
    expect(segs[0].className).toMatch(/bg-serie-1\b/);
    expect(segmentos(barraDe(container, 'SC*'))).toHaveLength(1);
    expect(segmentos(barraDe(container, 'GO'))).toHaveLength(3);
  });

  it('segmentos são proporcionais ao valor (flex-grow = valor) e usam a cor da série pela ordem de `classes`', () => {
    const { container } = render(<Empilhado linhas={VIAS} series={SERIES36} classes={op36.cls} ufsDestaque={[]} />);
    const segs = segmentos(barraDe(container, 'MT'));
    expect(segs.map((s) => s.style.flexGrow)).toEqual(['47.8', '25.9', '26.3']);
    expect(segs.map((s) => s.className.match(/bg-serie-\d/)?.[0])).toEqual(['bg-serie-0', 'bg-serie-1', 'bg-serie-2']);
  });

  it('estado selecionado: só a linha dele é marcada (também com asterisco), com "selecionado" no nome acessível', () => {
    const { container } = render(<Empilhado linhas={VIAS} series={SERIES36} classes={op36.cls} ufsDestaque={['RJ']} />);
    const marcadas = container.querySelectorAll('[data-destaque]');
    expect(marcadas).toHaveLength(1);
    expect(marcadas[0]).toHaveAttribute('role', 'img');
    expect(marcadas[0]).toHaveAttribute('aria-label', 'RJ*: Compra de bezerro 100,0%, selecionado');
    // rótulo em negrito e na cor de destaque (não só cor: também a faixa e o anel)
    expect(linhaDe(container, 'RJ*').querySelector('[data-rotulo]')?.className).toMatch(/font-bold/);
    expect(linhaDe(container, 'RJ*').className).toMatch(/bg-destaque-estado-suave/);
    expect(marcadas[0].className).toMatch(/anel-destaque/);
  });

  it('maiúsculas/minúsculas na seleção não importam; sem seleção nada é marcado; todos os estados marcam todos', () => {
    const { container, rerender } = render(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={['go']} />);
    expect(container.querySelectorAll('[data-destaque]')).toHaveLength(1);
    rerender(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={[]} />);
    expect(container.querySelectorAll('[data-destaque]')).toHaveLength(0);
    const todos = ['AC', 'BA', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PI', 'PR', 'RJ', 'RO', 'RS', 'SC', 'SP', 'TO'];
    rerender(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={todos} />);
    expect(container.querySelectorAll('[data-destaque]')).toHaveLength(VIAS.length);
  });

  it('rótulo curto some abaixo do mínimo (13%), mas o nome acessível mantém todos os valores', () => {
    const { container } = render(<Empilhado linhas={VIAS} series={SERIES36} classes={op36.cls} ufsDestaque={[]} />);
    const barra = barraDe(container, 'PR'); // 5,5 / 94,1 / 0,4
    const textos = segmentos(barra).map((s) => s.textContent);
    expect(textos).toEqual(['', '94,1%', '']);
    expect(barra).toHaveAttribute(
      'aria-label',
      'PR: Compra de boi magro 5,5%, Compra de bezerro 94,1%, Boitel 0,4%',
    );
  });

  it('rótulo que passa do filtro por fração fica no DOM, dentro de um segmento que esconde o que não cabe (medido pelo navegador)', () => {
    const { container } = render(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={[]} minimoRotulo={5} />);
    const [curto, longo] = segmentos(barraDe(container, 'PR'));
    // O número continua como texto do segmento (e no `title`), mesmo quando a tela estreita não tem espaço para mostrá-lo.
    expect(curto.textContent).toBe('5,5%');
    expect(curto).toHaveAttribute('title', 'Compra de boi magro 5,5%');
    expect(longo.textContent).toBe('94,1%');
    for (const seg of [curto, longo]) {
      expect(seg).toHaveClass('segmento-rotulado', 'flex-wrap', 'content-start', 'overflow-hidden');
    }
  });

  it('a regra que esconde o rótulo mais largo que o segmento existe no CSS e não usa largura fixa em pixels', () => {
    const css = readFileSync('src/index.css', 'utf8');
    const regra = css.match(/\.segmento-rotulado::before\s*\{([^}]*)\}/);
    expect(regra).not.toBeNull();
    // Item de largura 0 e altura toda do segmento: empurra o número para uma 2ª linha (cortada) quando ele é mais largo que o segmento.
    expect(regra![1]).toMatch(/width:\s*0\s*;/);
    expect(regra![1]).toMatch(/height:\s*100%/);
    expect(regra![1]).not.toMatch(/\d\s*px/);
  });

  it('`minimoRotulo` muda o corte', () => {
    const { container } = render(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={[]} minimoRotulo={5} />);
    expect(segmentos(barraDe(container, 'PR')).map((s) => s.textContent)).toEqual(['5,5%', '94,1%', '']);
  });

  it('não repete o texto dos segmentos para o leitor de tela (a barra é uma imagem com nome)', () => {
    render(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={[]} />);
    expect(screen.getByRole('img', { name: 'SC*: Compra de boi magro 100,0%' })).toBeInTheDocument();
  });

  it('nota de amostra reduzida quando há asterisco; `semNota` a suprime', () => {
    const { rerender } = render(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={[]} />);
    expect(screen.getByText(NOTA_AMOSTRA_REDUZIDA)).toBeInTheDocument();
    rerender(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={[]} semNota />);
    expect(screen.queryByText(NOTA_AMOSTRA_REDUZIDA)).not.toBeInTheDocument();
    rerender(<Empilhado linhas={[{ rotulo: 'SP', uf: 'SP', valores: [50, 50] }]} series={['a', 'b', 'c']} ufsDestaque={[]} />);
    expect(screen.queryByText(NOTA_AMOSTRA_REDUZIDA)).not.toBeInTheDocument();
  });
});

describe('detalhe textual dos segmentos', () => {
  it('padrão: só a linha selecionada mostra o detalhe, sem os valores zero', () => {
    const { container } = render(<Empilhado linhas={VIAS} series={SERIES36} classes={op36.cls} ufsDestaque={['PR']} />);
    const detalhes = container.querySelectorAll('[data-detalhe]');
    expect(detalhes).toHaveLength(1);
    expect(linhaDe(container, 'PR').contains(detalhes[0])).toBe(true);
    expect(detalhes[0].textContent).toBe('Compra de boi magro 5,5%Compra de bezerro 94,1%Boitel 0,4%');
    const rj = render(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={['RJ']} />).container;
    expect(rj.querySelector('[data-detalhe]')?.textContent).toBe('Compra de bezerro 100,0%');
  });

  it('`todos` mostra em todas as linhas; `nenhum` em nenhuma; `destaque` é o padrão', () => {
    const t = render(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={[]} detalhe="todos" />).container;
    expect(t.querySelectorAll('[data-detalhe]')).toHaveLength(VIAS.length);
    const n = render(<Empilhado linhas={VIAS} series={SERIES36} ufsDestaque={['PR']} detalhe="nenhum" />).container;
    expect(n.querySelectorAll('[data-detalhe]')).toHaveLength(0);
  });

  it('figura 37 (sem estados): detalhe em todas as linhas e largura de rótulo informada', () => {
    const linhas = rows37.map((r) => ({ rotulo: r.l, valores: r.v }));
    const { container } = render(
      <Empilhado linhas={linhas} series={SERIES37} classes={op37.cls} ufsDestaque={[]} detalhe="todos" larguraRotulo={op37.lw.replace(/^(\d)/, '$1')} />,
    );
    expect(container.querySelectorAll('[data-detalhe]')).toHaveLength(3);
    expect(container.querySelector('.grafico-empilhado > div')?.getAttribute('style')).toContain('--lw: 4.6em');
  });
});

describe('linha "Você"', () => {
  const comVoce: LinhaEmpilhada[] = [
    { rotulo: 'Geral', valores: [17.2, 82.8] },
    { rotulo: 'Você', valores: [30, 70], voce: true },
    { rotulo: 'BA', uf: 'BA', valores: [23.4, 76.6] },
  ];

  it('tem o losango, o rótulo em negrito, o anel próprio e o detalhe mesmo com detalhe="nenhum"', () => {
    const { container } = render(
      <Empilhado linhas={comVoce} series={['Volumoso', 'Concentrado']} classes={[1, 0]} ufsDestaque={[]} detalhe="nenhum" />,
    );
    const linha = linhaDe(container, 'Você');
    expect(linha.querySelector('.marcador-voce')).not.toBeNull();
    expect(linha.querySelector('[data-rotulo]')?.className).toMatch(/font-bold/);
    expect(barraDe(container, 'Você')).toHaveAttribute('data-voce');
    expect(barraDe(container, 'Você').className).toMatch(/anel-voce/);
    expect(linha.className).toMatch(/\blinha-voce\b/);
    expect(linha.querySelector('[data-detalhe]')?.textContent).toBe('Volumoso 30,0%Concentrado 70,0%');
    expect(container.querySelectorAll('[data-detalhe]')).toHaveLength(1);
    // as cores das séries seguem `classes`
    expect(segmentos(barraDe(container, 'Você')).map((s) => s.className.match(/bg-serie-\d/)?.[0])).toEqual(['bg-serie-1', 'bg-serie-0']);
  });

  it('linha "Você" sem nenhum valor válido (vazio, zero, negativo, NaN) nunca aparece', () => {
    for (const valores of [[], [0, 0], [-5, 0], [Number.NaN, Number.NaN]]) {
      const { container, unmount } = render(
        <Empilhado linhas={[{ rotulo: 'BA', uf: 'BA', valores: [20, 80] }, { rotulo: 'Você', valores, voce: true }]} series={['a', 'b']} ufsDestaque={[]} />,
      );
      expect(container.querySelectorAll('[data-rotulo]')).toHaveLength(1);
      expect(screen.queryByText('Você')).not.toBeInTheDocument();
      unmount();
    }
  });

  it('o rótulo do produtor quebra por palavras na coluna estreita', () => {
    const { container } = render(
      <Empilhado linhas={[{ rotulo: 'Sua propriedade', valores: [40, 60], voce: true }]} series={['a', 'b']} ufsDestaque={[]} larguraRotulo="3.4em" />,
    );
    const rotulo = container.querySelector('[data-rotulo]') as HTMLElement;
    expect(rotulo.className).toMatch(/break-words/);
    expect(rotulo.textContent).toBe('Sua propriedade');
  });
});

describe('modo absoluto (Figura 60: diária por estado)', () => {
  const dec = op60.dec;
  it('mostra o total à direita e a barra proporcional ao máximo informado', () => {
    const { container } = render(
      <Empilhado linhas={DIARIA} series={SERIES60} classes={op60.cls} ufsDestaque={[]} absoluto={op60.abs} casas={dec} prefixo="" minimoRotulo={op60.min} />,
    );
    const linha = linhaDe(container, 'MA');
    expect(linha.querySelector('[data-total]')?.textContent).toBe('15,96');
    const barra = linha.querySelector('[data-barra]') as HTMLElement;
    expect(Number(barra.style.getPropertyValue('--frac'))).toBeCloseTo(15.96 / 16.2, 3);
    expect(barraDe(container, 'MA')).toHaveAttribute('aria-label', 'MA: Nutricional 13,27, Operacional 2,69');
  });

  it('rótulo dentro do segmento só se o valor for ≥ mínimo % do absoluto e não leva "%"', () => {
    const { container } = render(
      <Empilhado linhas={DIARIA} series={SERIES60} ufsDestaque={[]} absoluto={op60.abs} casas={dec} minimoRotulo={op60.min} />,
    );
    expect(segmentos(barraDe(container, 'MA')).map((s) => s.textContent)).toEqual(['13,27', '2,69']);
    expect(segmentos(barraDe(container, 'PR')).map((s) => s.textContent)).toEqual(['13,08', '']); // 1,70 = 10,5% de 16,2
  });

  it('prefixo (R$) entra nos rótulos, no total e no detalhe', () => {
    const { container } = render(
      <Empilhado linhas={[{ rotulo: 'MA', uf: 'MA', valores: [13.27, 2.69] }]} series={SERIES60} ufsDestaque={['MA']} absoluto={16.2} casas={2} prefixo="R$ " />,
    );
    expect(container.querySelector('[data-total]')?.textContent).toBe('R$ 15,96');
    expect(container.querySelector('[data-detalhe]')?.textContent).toBe('Nutricional R$ 13,27Operacional R$ 2,69');
  });

  it('absoluto zero, negativo ou NaN é ignorado (vira percentual) e não gera NaN em estilo nenhum', () => {
    for (const absoluto of [0, -3, Number.NaN]) {
      const { container, unmount } = render(
        <Empilhado linhas={[{ rotulo: 'MA', valores: [60, 40] }]} series={['a', 'b']} ufsDestaque={[]} absoluto={absoluto} />,
      );
      expect(container.querySelector('[data-total]')).toBeNull();
      expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
      expect(segmentos(barraDe(container, 'MA')).map((s) => s.textContent)).toEqual(['60,0%', '40,0%']);
      unmount();
    }
  });
});

describe('robustez', () => {
  it('valores não finitos ou negativos viram segmento nenhum; linha toda zerada fica com barra vazia e nome claro', () => {
    const { container } = render(
      <Empilhado
        linhas={[
          { rotulo: 'A', uf: 'A', valores: [Number.NaN, -2, 50, Number.POSITIVE_INFINITY] },
          { rotulo: 'B', uf: 'B', valores: [0, 0] },
        ]}
        series={['a', 'b']}
        ufsDestaque={[]}
      />,
    );
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(segmentos(barraDe(container, 'A'))).toHaveLength(1);
    expect(barraDe(container, 'A')).toHaveAttribute('aria-label', 'A: Série 3 50,0%');
    expect(segmentos(barraDe(container, 'B'))).toHaveLength(0);
    expect(barraDe(container, 'B')).toHaveAttribute('aria-label', 'B: sem valores');
  });

  it('lista vazia não desenha nada; total menor que 1 ainda enche a barra', () => {
    const { container, rerender } = render(<Empilhado linhas={[]} series={['a']} ufsDestaque={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Empilhado linhas={[{ rotulo: 'x', valores: [0.2, 0.3] }]} series={['a', 'b']} ufsDestaque={[]} />);
    expect(segmentos(barraDe(container, 'x')).map((s) => s.style.flexGrow)).toEqual(['0.4', '0.6']);
  });

  it('rótulo de HTML limpo pelo auxiliar vira texto; a quebra de linha é preservada na tela e some no nome acessível', () => {
    const { container } = render(
      <Empilhado linhas={[{ rotulo: 'EB melhor · 133,6\ndieta R$ 12,80/dia', valores: [40, 60] }]} series={['a', 'b']} ufsDestaque={[]} />,
    );
    expect(container.querySelector('[data-rotulo]')?.className).toMatch(/whitespace-pre-line/);
    expect(screen.getByRole('img', { name: 'EB melhor · 133,6 dieta R$ 12,80/dia: a 40,0%, b 60,0%' })).toBeInTheDocument();
  });
});

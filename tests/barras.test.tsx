import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Barras } from '../src/components/graficos/Barras';
import { Grupos } from '../src/components/graficos/Grupos';
import type { DadosBrutos } from '../src/data/relatorio/tipos';
import figurasJson from '../src/data/relatorio/figuras.json';
import {
  ehDestaque,
  larguraBarra,
  NOTA_AMOSTRA_REDUZIDA,
  prepararBarras,
  textoDoRotulo,
  ufDoRotulo,
  ufsSemDado,
  valorProdutorValido,
  type ItemBarra,
} from '../src/lib/graficos';

const dados = figurasJson as unknown as DadosBrutos;

/** Figura 34 (giros por ano), exatamente como o HTML do cliente a desenha. */
const fig34 = dados.figuras.find((f) => f.capitulo === 'manejo' && f.fig === 'Figura 34');
if (!fig34) throw new Error('Figura 34 não encontrada em figuras.json');
const [itensHtml, opcoesHtml] = fig34.chamadas[0].args as [
  { l: string; v: number; uf: string }[],
  { avg: { v: number; l: string }; sort: 1 | -1 },
];
const GIROS: ItemBarra[] = itensHtml.map((x) => ({ rotulo: x.l, valor: x.v, uf: x.uf }));
const MEDIA = { valor: opcoesHtml.avg.v, rotulo: opcoesHtml.avg.l };

function rotulos(container: HTMLElement): string[] {
  return [...container.querySelectorAll('[data-rotulo]')].map((e) => e.getAttribute('data-rotulo') ?? '');
}

describe('funções de apoio (src/lib/graficos.ts)', () => {
  it('ufDoRotulo tira o asterisco de amostra reduzida', () => {
    expect(ufDoRotulo('RO*')).toBe('RO');
    expect(ufDoRotulo('SP')).toBe('SP');
  });

  it('ehDestaque compara a UF sem asterisco e aceita uf ausente', () => {
    expect(ehDestaque('GO', ['GO', 'MT'])).toBe(true);
    expect(ehDestaque('RO*', ['RO'])).toBe(true);
    expect(ehDestaque('SP', ['GO'])).toBe(false);
    expect(ehDestaque(undefined, ['GO'])).toBe(false);
    expect(ehDestaque('GO', [])).toBe(false);
  });

  it('larguraBarra devolve fração entre 0 e 1', () => {
    expect(larguraBarra(2, 4)).toBe(0.5);
    expect(larguraBarra(5, 4)).toBe(1);
    expect(larguraBarra(-1, 4)).toBe(0);
    expect(larguraBarra(Number.NaN, 4)).toBe(0);
    expect(larguraBarra(1, 0)).toBe(0);
    expect(larguraBarra(1, Number.NaN)).toBe(0);
    expect(larguraBarra(Number.POSITIVE_INFINITY, 4)).toBe(1);
  });

  it('ufsSemDado lista os estados escolhidos que não aparecem nos itens', () => {
    expect(ufsSemDado(GIROS, ['GO', 'AC', 'RO'])).toEqual(['AC']);
    expect(ufsSemDado(GIROS, [])).toEqual([]);
  });

  it('prepararBarras: ordem de HTML (maior primeiro), produtor depois dos iguais, máximo com folga de 4%', () => {
    const { linhas, max } = prepararBarras(GIROS, { ordenar: 1, valorProdutor: 2.0, media: MEDIA });
    const nomes = linhas.map((l) => l.rotulo);
    expect(nomes.indexOf('Sua propriedade')).toBe(nomes.indexOf('PI*') + 1);
    expect(max).toBeCloseTo(2.6 * 1.04, 10);
  });

  it('prepararBarras: o máximo inclui a média e o valor do produtor, e `max` informado prevalece', () => {
    expect(prepararBarras(GIROS, { media: { valor: 9, rotulo: 'm' } }).max).toBeCloseTo(9 * 1.04, 10);
    expect(prepararBarras(GIROS, { valorProdutor: 5 }).max).toBeCloseTo(5 * 1.04, 10);
    expect(prepararBarras(GIROS, { valorProdutor: 5, max: 3 }).max).toBe(3);
  });

  it('prepararBarras: sem itens nem produtor o máximo é 1 (nunca infinito)', () => {
    expect(prepararBarras([], {}).max).toBe(1);
  });
});

describe('Barras com a Figura 34 real (giros por ano)', () => {
  it('desenha RO* primeiro, com o rótulo preservado e o valor 2,6', () => {
    const { container } = render(
      <Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} ordenar={1} media={MEDIA} larguraRotulo="3.4em" />,
    );
    const nomes = rotulos(container);
    expect(nomes).toHaveLength(15);
    expect(nomes[0]).toBe('RO*');
    expect(nomes[14]).toBe('RJ*');
    expect(screen.getByRole('img', { name: 'RO*: 2,6' })).toBeInTheDocument();
    expect(within(screen.getByRole('img', { name: 'RO*: 2,6' })).getByText('2,6')).toBeInTheDocument();
  });

  it('mostra a nota de amostra reduzida quando algum rótulo tem asterisco, e não quando nenhum tem', () => {
    const { rerender } = render(<Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} />);
    expect(screen.getByText(NOTA_AMOSTRA_REDUZIDA)).toBeInTheDocument();
    expect(NOTA_AMOSTRA_REDUZIDA).toBe('* Estados com amostra reduzida: leia como indicativo.');
    rerender(<Barras itens={[{ rotulo: 'SP', valor: 1, uf: 'SP' }]} ufsDestaque={[]} unidade="" casas={1} />);
    expect(screen.queryByText(NOTA_AMOSTRA_REDUZIDA)).not.toBeInTheDocument();
  });

  it('`semNota` suprime a nota (a figura já a traz no texto)', () => {
    render(<Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} semNota />);
    expect(screen.queryByText(NOTA_AMOSTRA_REDUZIDA)).not.toBeInTheDocument();
  });

  it('com ufsDestaque=[GO] só a barra de GO tem a marca de destaque', () => {
    const { container } = render(<Barras itens={GIROS} ufsDestaque={['GO']} unidade="" casas={1} />);
    const marcadas = container.querySelectorAll('[data-destaque]');
    expect(marcadas).toHaveLength(1);
    expect(marcadas[0]).toHaveAttribute('aria-label', 'GO: 1,8, selecionado');
    expect(marcadas[0]).toHaveAttribute('role', 'img');
  });

  it('o destaque vale para estado com asterisco (RO* quando RO está selecionado)', () => {
    const { container } = render(<Barras itens={GIROS} ufsDestaque={['RO']} unidade="" casas={1} />);
    const marcadas = container.querySelectorAll('[data-destaque]');
    expect(marcadas).toHaveLength(1);
    expect(marcadas[0]).toHaveAttribute('aria-label', 'RO*: 2,6, selecionado');
  });

  it('todos os 17 estados selecionados: marca todas as barras, sem quebrar', () => {
    const todos = ['AC', 'BA', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PI', 'PR', 'RJ', 'RO', 'RS', 'SC', 'SP', 'TO'];
    const { container } = render(<Barras itens={GIROS} ufsDestaque={todos} unidade="" casas={1} />);
    expect(container.querySelectorAll('[data-destaque]')).toHaveLength(15);
  });

  it('valorProdutor=2,0 insere a barra entre 2,1 e 1,9, depois dos iguais, com o rótulo informado', () => {
    const { container } = render(
      <Barras
        itens={GIROS}
        ufsDestaque={[]}
        unidade=""
        casas={1}
        ordenar={1}
        valorProdutor={2.0}
        rotuloProdutor="Sua propriedade"
      />,
    );
    const nomes = rotulos(container);
    expect(nomes).toHaveLength(16);
    expect(nomes.slice(6, 10)).toEqual(['PR*', 'PI*', 'Sua propriedade', 'MA*']);
    const voce = screen.getByRole('img', { name: 'Sua propriedade: 2,0' });
    expect(voce).toHaveAttribute('data-voce');
    expect(container.querySelectorAll('[data-voce]')).toHaveLength(1);
  });

  it('a barra do "Você" é dourada com contorno preto, com losango, rótulo em negrito e faixa suave na linha', () => {
    const { container } = render(
      <Barras itens={GIROS} ufsDestaque={['PR']} unidade="" casas={1} valorProdutor={2} rotuloProdutor="Você" />,
    );
    const barra = container.querySelector('[data-voce]') as HTMLElement;
    const preenchimento = barra.querySelector('[data-preenchimento]') as HTMLElement;
    expect(preenchimento.className).toMatch(/\bbg-voce\b/);
    expect(preenchimento.className).toMatch(/\bbarra-voce\b/);
    const linha = barra.parentElement as HTMLElement;
    expect(linha.className).toMatch(/\blinha-voce\b/);
    expect(linha.querySelector('.marcador-voce')).not.toBeNull();
    expect(linha.querySelector('[data-rotulo]')?.className).toMatch(/font-bold/);
    // as outras linhas (inclusive a do estado em destaque) não ganham a cor nem a faixa do "Você"
    const outras = [...container.querySelectorAll('[data-preenchimento]')].filter((p) => p !== preenchimento);
    for (const o of outras) expect(o.className).not.toMatch(/bg-voce|barra-voce/);
    expect(container.querySelectorAll('.linha-voce')).toHaveLength(1);
  });

  it('rotuloProdutor personalizado aparece no rótulo e no aria-label', () => {
    render(<Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} valorProdutor={2} rotuloProdutor="Minha fazenda" />);
    expect(screen.getByRole('img', { name: 'Minha fazenda: 2,0' })).toBeInTheDocument();
  });

  it('valorProdutor null, ausente ou não finito não insere "Você"', () => {
    for (const v of [null, undefined, Number.NaN]) {
      const { container, unmount } = render(
        <Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} valorProdutor={v} />,
      );
      expect(rotulos(container)).toHaveLength(15);
      expect(container.querySelector('[data-voce]')).toBeNull();
      unmount();
    }
  });

  it.each([0, -1, -3, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN, null, undefined])(
    'valorProdutor=%s não desenha "Você": sem barra, sem losango, sem texto',
    (v) => {
      const { container } = render(
        <Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} ordenar={1} media={MEDIA} valorProdutor={v} />,
      );
      expect(rotulos(container)).toHaveLength(15);
      expect(container.querySelector('[data-voce]')).toBeNull();
      expect(container.querySelector('.marcador-voce')).toBeNull();
      expect(screen.queryByText('Sua propriedade')).not.toBeInTheDocument();
      expect(screen.queryByRole('img', { name: /Sua propriedade/ })).not.toBeInTheDocument();
    },
  );

  it('valor ignorado do produtor não muda o máximo nem a posição da média', () => {
    const base = render(<Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} media={MEDIA} />);
    const esperado = (base.container.querySelector('[data-media]') as HTMLElement).style.getPropertyValue('--frac');
    base.unmount();
    for (const v of [0, -1, Number.POSITIVE_INFINITY]) {
      const { container, unmount } = render(
        <Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} media={MEDIA} valorProdutor={v} />,
      );
      expect((container.querySelector('[data-media]') as HTMLElement).style.getPropertyValue('--frac')).toBe(esperado);
      unmount();
    }
    expect(prepararBarras(GIROS, { valorProdutor: 0 }).max).toBeCloseTo(2.6 * 1.04, 10);
    expect(prepararBarras(GIROS, { valorProdutor: -50 }).max).toBeCloseTo(2.6 * 1.04, 10);
    expect(prepararBarras(GIROS, { valorProdutor: Number.POSITIVE_INFINITY }).max).toBeCloseTo(2.6 * 1.04, 10);
  });

  it('valor positivo pequeno do produtor continua desenhando a barra', () => {
    const { container } = render(<Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={2} valorProdutor={0.05} />);
    expect(container.querySelectorAll('[data-voce]')).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Sua propriedade: 0,05' })).toBeInTheDocument();
  });

  it('valorProdutorValido: só número finito e maior que zero', () => {
    expect([2, 0.01, 1e6].map(valorProdutorValido)).toEqual([true, true, true]);
    expect([0, -0, -1, Number.NaN, Infinity, -Infinity, null, undefined].map(valorProdutorValido)).toEqual(
      Array(8).fill(false),
    );
  });

  it('a linha da média fica na posição larguraBarra(2,1, max) em cada barra', () => {
    const { container } = render(<Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} media={MEDIA} />);
    const esperado = larguraBarra(2.1, 2.6 * 1.04).toFixed(4);
    const linhas = container.querySelectorAll('[data-media]');
    expect(linhas).toHaveLength(15);
    for (const l of linhas) expect((l as HTMLElement).style.getPropertyValue('--frac')).toBe(esperado);
    expect(screen.getByText('Média geral: 2,1')).toBeInTheDocument();
  });

  it('sem média não desenha linha nem legenda da média', () => {
    const { container } = render(<Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} />);
    expect(container.querySelector('[data-media]')).toBeNull();
  });

  it('a largura de cada barra segue larguraBarra(valor, max)', () => {
    const { container } = render(<Barras itens={GIROS} ufsDestaque={[]} unidade="" casas={1} max={5.2} />);
    const barra = container.querySelector('[data-rotulo="RO*"]')?.parentElement?.querySelector('[data-preenchimento]');
    expect((barra as HTMLElement).style.getPropertyValue('--frac')).toBe(larguraBarra(2.6, 5.2).toFixed(4));
  });

  it('usa formatarNumero + prefixo + unidade no valor impresso e no aria-label', () => {
    render(
      <Barras
        itens={[{ rotulo: 'SP', valor: 1234.5, uf: 'SP' }]}
        ufsDestaque={[]}
        unidade="/cab."
        casas={2}
        prefixo="R$ "
      />,
    );
    expect(screen.getByRole('img', { name: 'SP: R$ 1.234,50/cab.' })).toBeInTheDocument();
  });

  it('sem itens e sem produtor não quebra nem desenha barras', () => {
    const { container } = render(<Barras itens={[]} ufsDestaque={['GO']} unidade="%" casas={1} />);
    expect(container.querySelector('[role="img"]')).toBeNull();
  });

  it('só o produtor (sem itens) desenha uma barra', () => {
    render(<Barras itens={[]} ufsDestaque={[]} unidade="" casas={1} valorProdutor={2} />);
    expect(screen.getByRole('img', { name: 'Sua propriedade: 2,0' })).toBeInTheDocument();
  });

  it('item com `destaque: true` é marcado mesmo sem UF; item com serie usa a cor da série', () => {
    const { container } = render(
      <Barras
        itens={[
          { rotulo: 'A', valor: 1, destaque: true },
          { rotulo: 'B', valor: 2, serie: 2 },
        ]}
        ufsDestaque={[]}
        unidade=""
        casas={0}
      />,
    );
    expect(container.querySelectorAll('[data-destaque]')).toHaveLength(1);
    expect(container.querySelector('[data-rotulo="B"]')?.parentElement?.querySelector('[data-preenchimento]')).toHaveClass(
      'bg-serie-2',
    );
  });

  it('a barra de destaque e a do produtor não dependem só da cor: rótulo em negrito', () => {
    const { container } = render(
      <Barras itens={GIROS} ufsDestaque={['GO']} unidade="" casas={1} valorProdutor={2} />,
    );
    expect(container.querySelector('[data-rotulo="GO"]')).toHaveClass('font-bold');
    expect(container.querySelector('[data-rotulo="Sua propriedade"]')).toHaveClass('font-bold');
    expect(container.querySelector('[data-rotulo="SP"]')).not.toHaveClass('font-bold');
  });
});

describe('rótulo de várias linhas (vindo de textoDoRotulo)', () => {
  it('Barras e Grupos mantêm a quebra na tela e a tiram do nome acessível', () => {
    const rotulo = textoDoRotulo('EB melhor · 133,6<br><small style="color:var(--mut)">dieta R$ 12,80/dia</small>');
    const barras = render(<Barras itens={[{ rotulo, valor: 133.6 }]} ufsDestaque={[]} unidade="" casas={1} />);
    expect(barras.container.querySelector('[data-rotulo]')?.className).toMatch(/whitespace-pre-line/);
    expect(screen.getByRole('img', { name: 'EB melhor · 133,6 dieta R$ 12,80/dia: 133,6' })).toBeInTheDocument();
    barras.unmount();
    render(<Grupos itens={[{ rotulo, valores: [1, 2] }]} series={['a', 'b']} ufsDestaque={[]} unidade="" casas={1} />);
    expect(screen.getByRole('img', { name: 'EB melhor · 133,6 dieta R$ 12,80/dia, a: 1,0' })).toBeInTheDocument();
  });
});

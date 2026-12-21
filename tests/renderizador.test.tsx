import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CartaoFigura } from '../src/components/CartaoFigura';
import { Renderizador } from '../src/components/figuras/Renderizador';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import figurasJson from '../src/data/relatorio/figuras.json';
import type { DadosBrutos } from '../src/data/relatorio/tipos';
import { criarContexto, type ContextoFigura, type FiguraDef } from '../src/lib/selecao';
import { ESTADO_INICIAL } from '../src/state/pagina';

const dados = figurasJson as unknown as DadosBrutos;
const ctx: ContextoFigura = criarContexto(ESTADO_INICIAL, dados.D);

describe('CartaoFigura', () => {
  it('é um article nomeado pelo título (h3), com a conclusão, o gráfico, a nota e a fonte', () => {
    render(
      <CartaoFigura fig="Figura 99" titulo="Um título" conclusao={<>Conclusão <strong>aqui</strong>.</>} nota="Múltipla resposta.">
        <div data-testid="grafico">gráfico</div>
      </CartaoFigura>,
    );
    const artigo = screen.getByRole('article', { name: /Um título/ });
    expect(within(artigo).getByRole('heading', { level: 3, name: 'Um título' })).toBeInTheDocument();
    expect(artigo).toHaveAccessibleName(/Figura 99/);
    expect(artigo).toHaveTextContent('Conclusão aqui.');
    expect(within(artigo).getByTestId('grafico')).toBeInTheDocument();
    expect(artigo).toHaveTextContent('Múltipla resposta. Fonte: Confina Brasil / elaborado por Scot Consultoria.');
    expect(artigo).toHaveClass('area-clara');
  });

  it('sem nota, só a fonte; sem conclusão, não deixa parágrafo vazio', () => {
    const { container } = render(<CartaoFigura fig="Tabela 1" titulo="T" conclusao={null} />);
    expect(container.querySelector('article')).toHaveTextContent(/^Tabela 1TFonte: Confina Brasil \/ elaborado por Scot Consultoria\.$/);
    expect([...container.querySelectorAll('p')].every((p) => p.textContent !== '')).toBe(true);
  });

  it('dois cartões têm ids de título diferentes', () => {
    const { container } = render(
      <>
        <CartaoFigura fig="A" titulo="Um" conclusao={null} />
        <CartaoFigura fig="B" titulo="Dois" conclusao={null} />
      </>,
    );
    const ids = [...container.querySelectorAll('h3')].map((h) => h.id);
    expect(new Set(ids).size).toBe(2);
    expect(screen.getByRole('article', { name: /Dois/ })).toBeInTheDocument();
  });
});

describe('Renderizador', () => {
  it('desenha a figura: cartão com título, conclusão e gráfico', () => {
    const f = figurasDoCapitulo('manejo').find((x) => x.fig === 'Figura 27');
    if (!f) throw new Error('Figura 27 não registrada');
    render(<Renderizador figura={f} ctx={ctx} />);
    const artigo = screen.getByRole('article', { name: /Critérios para formar os lotes/ });
    expect(artigo).toHaveTextContent('O peso inicial é citado por 91,2% dos confinamentos');
    expect(within(artigo).getByText('Peso inicial')).toBeInTheDocument();
    expect(artigo).toHaveTextContent('Múltipla resposta. Fonte: Confina Brasil / elaborado por Scot Consultoria.');
  });

  describe('figura que lança erro', () => {
    let erros: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      // O React registra o erro capturado pela fronteira; aqui ele é esperado, então não polui a saída.
      erros = vi.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => erros.mockRestore());

    const base: FiguraDef = {
      capitulo: 'teste',
      fig: 'Figura X',
      titulo: 'Figura quebrada',
      conclusao: () => 'Texto',
      grafico: () => 'ok',
    };

    it('o gráfico quebrado mostra o aviso do HTML e o resto da página continua', () => {
      const quebrada: FiguraDef = {
        ...base,
        grafico: () => {
          throw new Error('dados inválidos');
        },
      };
      render(
        <>
          <Renderizador figura={quebrada} ctx={ctx} />
          <p>outra parte da página</p>
        </>,
      );
      const artigo = screen.getByRole('article', { name: /Figura quebrada/ });
      expect(artigo).toHaveTextContent('Não foi possível desenhar este gráfico.');
      expect(artigo).toHaveTextContent('Fonte: Confina Brasil / elaborado por Scot Consultoria.');
      expect(screen.getByText('outra parte da página')).toBeInTheDocument();
      expect(erros).toHaveBeenCalled();
    });

    it('conclusão que lança erro também vira o aviso, sem derrubar a página', () => {
      const quebrada: FiguraDef = {
        ...base,
        conclusao: () => {
          throw new Error('texto inválido');
        },
      };
      render(<Renderizador figura={quebrada} ctx={ctx} />);
      expect(screen.getByRole('article', { name: /Figura quebrada/ })).toHaveTextContent('Não foi possível desenhar este gráfico.');
    });

    it('volta a desenhar quando os dados mudam e o erro some', () => {
      let falha = true;
      const instavel: FiguraDef = {
        ...base,
        grafico: () => {
          if (falha) throw new Error('ainda não');
          return <span>desenhado</span>;
        },
      };
      const { rerender } = render(<Renderizador figura={instavel} ctx={ctx} />);
      expect(screen.getByRole('article')).toHaveTextContent('Não foi possível desenhar este gráfico.');
      falha = false;
      rerender(<Renderizador figura={instavel} ctx={{ ...ctx }} />);
      expect(screen.getByRole('article')).toHaveTextContent('desenhado');
      expect(screen.getByRole('article')).not.toHaveTextContent('Não foi possível');
    });
  });
});

describe('figurasDoCapitulo', () => {
  it('manejo, índices técnicos, custos, reposição, venda, gestão e nutrição têm figuras registradas por enquanto; os outros capítulos devolvem lista vazia', () => {
    expect(figurasDoCapitulo('manejo')).toHaveLength(4);
    expect(figurasDoCapitulo('indices')).toHaveLength(8);
    expect(figurasDoCapitulo('custos')).toHaveLength(3);
    expect(figurasDoCapitulo('reposicao')).toHaveLength(7);
    expect(figurasDoCapitulo('venda')).toHaveLength(4);
    expect(figurasDoCapitulo('gestao')).toHaveLength(4);
    expect(figurasDoCapitulo('nutricao')).toHaveLength(12);
    expect(figurasDoCapitulo('sanidade')).toHaveLength(6);
    expect(figurasDoCapitulo('infra')).toHaveLength(8);
    expect(figurasDoCapitulo('pessoas')).toHaveLength(4);
    for (const id of ['iep', 'nao-existe']) {
      expect(figurasDoCapitulo(id)).toEqual([]);
    }
  });
});

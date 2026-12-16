import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import NotaDepreciacao from '../src/components/NotaDepreciacao';
import Passo3Resumo, { Cartao } from '../src/components/Passo3Resumo';
import Selo from '../src/components/Selo';
import { indicadorPorId } from '../src/data/indicadores';
import { compararComAmostra, type Julgamento } from '../src/lib/comparacao';
import { ESTADO_INICIAL, type EstadoFormulario } from '../src/state/formulario';

const AVISO = 'Confira o valor: ele está fora do que o Confina Brasil observou.';
const CORRIJA = 'Se houve erro de digitação, corrija na etapa anterior.';
const SEM_JULGAMENTO = 'Nenhum dos indicadores preenchidos tem julgamento de melhor ou pior.';

type Parcial = Omit<Partial<EstadoFormulario>, 'valores'> & { valores?: Partial<EstadoFormulario['valores']> };

function estadoCom(parcial: Parcial): EstadoFormulario {
  const { valores, ...resto } = parcial;
  return {
    ...ESTADO_INICIAL,
    etapa: 3,
    categorias: { machos: true, femeas: true },
    ...resto,
    valores: { machos: {}, femeas: {}, custos: {}, ...valores },
  };
}

function montar(parcial: Parcial = {}) {
  const despachar = vi.fn();
  render(<Passo3Resumo estado={estadoCom(parcial)} despachar={despachar} />);
  return despachar;
}

function cartao(nome: string): HTMLElement {
  const h4 = screen.getByRole('heading', { level: 4, name: nome });
  const article = h4.closest('article');
  if (!article) throw new Error(`cartão sem <article>: ${nome}`);
  return article;
}

describe('Passo3Resumo', () => {
  it('tem h2 "Seus resultados", a frase de apoio honesta e níveis de título sem pular', () => {
    montar({ valores: { machos: { gmd: '1,8' } } });
    expect(screen.getByRole('heading', { level: 2, name: 'Seus resultados' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Comparação com a mediana e a média da amostra do Benchmarking Confina Brasil 2026. Machos e fêmeas são comparados separadamente.',
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Machos']);
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(1);
  });

  it('machos gmd 1,8: cartão com valor, unidade, selo Favorável e título/apoio da comparação', () => {
    montar({ valores: { machos: { gmd: '1,8' } } });
    const c = cartao('Ganho médio diário (GMD)');
    expect(within(c).getByText('1,8')).toBeInTheDocument();
    expect(within(c).getByText('kg/cab./dia')).toBeInTheDocument();
    expect(within(c).getByText('Favorável')).toBeInTheDocument();
    expect(within(c).getByText('Melhor que a mediana e a média')).toBeInTheDocument();
    expect(within(c).getByText('Melhor que pelo menos metade das propriedades da amostra')).toBeInTheDocument();
    expect(within(c).queryByText(AVISO)).toBeNull();
  });

  it('mostra o valor com as casas do indicador (1,8 em indicador de 2 casas vira "1,80")', () => {
    montar({ valores: { custos: { custo_nutricional: '12,5' } } });
    expect(within(cartao('Custo nutricional')).getByText('12,50')).toBeInTheDocument();
  });

  it('não arredonda o que o produtor digitou (1,837 continua 1,837)', () => {
    montar({ valores: { machos: { gmd: '1,837' } } });
    expect(within(cartao('Ganho médio diário (GMD)')).getByText('1,837')).toBeInTheDocument();
  });

  it('fêmeas eb 180: Desfavorável, com a nota da eficiência biológica', () => {
    montar({ valores: { femeas: { eb: '180' } } });
    const c = cartao('Eficiência biológica');
    expect(within(c).getByText('Desfavorável')).toBeInTheDocument();
    expect(within(c).getByText('Pior que a mediana e a média')).toBeInTheDocument();
    expect(
      within(c).getByText('Depende do peso, dos dias de cocho, da categoria e da genética; compare com a sua realidade.'),
    ).toBeInTheDocument();
  });

  it('machos peso_entrada 400: Sem julgamento, e nunca Favorável nem Desfavorável', () => {
    montar({ valores: { machos: { peso_entrada: '400' } } });
    const c = cartao('Peso de entrada');
    expect(within(c).getByText('Sem julgamento')).toBeInTheDocument();
    expect(within(c).getByText('Acima da mediana e da média')).toBeInTheDocument();
    expect(within(c).queryByText(/Favorável|Desfavorável|Intermediário/)).toBeNull();
    expect(within(c).queryByText(/Melhor|Pior/)).toBeNull();
  });

  it('custos diaria 14,44: Intermediário, com a nota da diária', () => {
    montar({ valores: { custos: { diaria: '14,44' } } });
    const c = cartao('Diária');
    expect(within(c).getByText('14,44')).toBeInTheDocument();
    expect(within(c).getByText('Intermediário')).toBeInTheDocument();
    expect(within(c).getByText('Entre a mediana e a média')).toBeInTheDocument();
    expect(
      within(c).getByText('Interprete junto com o desempenho: menor diária nem sempre é melhor.'),
    ).toBeInTheDocument();
  });

  it('valor exatamente na mediana: "Na mediana", Intermediário e nenhum apoio', () => {
    montar({ valores: { machos: { gmd: '1,6' } } });
    const c = cartao('Ganho médio diário (GMD)');
    expect(within(c).getByText('Na mediana')).toBeInTheDocument();
    expect(within(c).getByText('Intermediário')).toBeInTheDocument();
    expect(within(c).queryByText(/pelo menos metade/)).toBeNull();
  });

  it('fora do intervalo observado: mostra o aviso exato; dentro dele, não', () => {
    montar({ valores: { machos: { gmd: '2,5', gmc: '1,1' } } });
    expect(within(cartao('Ganho médio diário (GMD)')).getByText(AVISO)).toBeInTheDocument();
    expect(within(cartao('Ganho de carcaça médio (GMC)')).queryByText(AVISO)).toBeNull();
  });

  it('custo operacional mostra a nota de depreciação; os outros cartões não', () => {
    montar({ depreciacao: 'sim', valores: { custos: { custo_operacional: '2,17', diaria: '14,3' } } });
    expect(within(cartao('Custo operacional')).getByText('R$ 2,35', { selector: 'strong' })).toBeInTheDocument();
    expect(within(cartao('Diária')).queryByText(/depreciação/)).toBeNull();
  });

  it('só machos marcados, com valores de fêmeas digitados: nenhum cartão de fêmeas', () => {
    montar({
      categorias: { machos: true, femeas: false },
      valores: { machos: { gmd: '1,8' }, femeas: { eb: '180', gmd: '1,3' } },
    });
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Machos']);
    expect(screen.queryByRole('heading', { level: 4, name: 'Eficiência biológica' })).toBeNull();
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(1);
  });

  it('só fêmeas marcadas: nenhum cartão de machos', () => {
    montar({
      categorias: { machos: false, femeas: true },
      valores: { machos: { gmd: '1,8' }, femeas: { eb: '180' } },
    });
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Fêmeas']);
  });

  it('indicador vazio não gera cartão, e grupo sem nenhum indicador não gera título', () => {
    montar({ valores: { machos: { gmd: '1,8' } } });
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(1);
    expect(screen.queryByRole('heading', { level: 3, name: 'Fêmeas' })).toBeNull();
    expect(screen.queryByRole('heading', { level: 3, name: 'Custos da operação' })).toBeNull();
  });

  it('agrupa em Machos, Fêmeas e Custos da operação, nessa ordem', () => {
    montar({ valores: { machos: { gmd: '1,8' }, femeas: { gmd: '1,3' }, custos: { diaria: '14,3' } } });
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Machos',
      'Fêmeas',
      'Custos da operação',
    ]);
  });

  it('com valor inválido digitado, não gera cartão', () => {
    montar({ valores: { machos: { gmd: 'abc', gmc: '1,1' } } });
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(1);
  });

  describe('faixa de resumo', () => {
    it('conta só indicadores com direção: 1 favorável · 0 intermediários · 2 desfavoráveis', () => {
      montar({
        valores: {
          machos: { gmd: '1,8', peso_entrada: '400', dias_cocho: '120' }, // 1 favorável + 2 neutros
          femeas: { eb: '180', ca: '7,5' }, // 2 desfavoráveis
        },
      });
      expect(screen.getByText('1 favorável · 0 intermediários · 2 desfavoráveis')).toBeInTheDocument();
      expect(screen.getByText('Dos 3 indicadores comparados (machos, fêmeas e custos):')).toBeInTheDocument();
      expect(screen.queryByText(/não entrou|não entraram/)).toBeNull();
    });

    it('usa o plural certo: 2 favoráveis · 1 intermediário · 0 desfavoráveis', () => {
      montar({ valores: { machos: { gmd: '1,8', gmc: '1,3' }, custos: { diaria: '14,44' } } });
      expect(screen.getByText('2 favoráveis · 1 intermediário · 0 desfavoráveis')).toBeInTheDocument();
    });

    it('com um só indicador comparado, o singular: "1 indicador comparado"', () => {
      montar({ valores: { machos: { gmd: '1,8', peso_entrada: '400' } } });
      expect(screen.getByText('De 1 indicador comparado (machos, fêmeas e custos):')).toBeInTheDocument();
      expect(screen.getByText('1 favorável · 0 intermediários · 0 desfavoráveis')).toBeInTheDocument();
    });

    it('só indicadores neutros: mostra a frase alternativa', () => {
      montar({ valores: { machos: { peso_entrada: '400' } } });
      expect(screen.getByText(SEM_JULGAMENTO)).toBeInTheDocument();
      expect(screen.queryByText(/favoráve/)).toBeNull();
    });

    it('estado vazio: sem cartões e sem quebrar, com a frase alternativa', () => {
      montar();
      expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0);
      expect(screen.queryAllByRole('heading', { level: 4 })).toHaveLength(0);
      expect(screen.getByText(SEM_JULGAMENTO)).toBeInTheDocument();
    });

    it('valor fora do intervalo não entra na contagem, e a faixa avisa (singular)', () => {
      // gmd 2,5 (máx. 2,2) está fora; eb 180 das fêmeas está dentro e é desfavorável.
      montar({ valores: { machos: { gmd: '2,5' }, femeas: { eb: '180' } } });
      expect(screen.getByText('De 1 indicador comparado (machos, fêmeas e custos):')).toBeInTheDocument();
      expect(screen.getByText('0 favoráveis · 0 intermediários · 1 desfavorável')).toBeInTheDocument();
      expect(
        screen.getByText('1 valor fora do que o Confina Brasil observou não entrou nesta contagem.'),
      ).toBeInTheDocument();
    });

    it('vários fora do intervalo: plural na linha de exclusão', () => {
      montar({ valores: { machos: { gmd: '2,5', gmc: '3' }, custos: { diaria: '14,44' } } });
      expect(screen.getByText('De 1 indicador comparado (machos, fêmeas e custos):')).toBeInTheDocument();
      expect(
        screen.getByText('2 valores fora do que o Confina Brasil observou não entraram nesta contagem.'),
      ).toBeInTheDocument();
    });

    it('tudo fora do intervalo: "Nenhum indicador com julgamento entrou na contagem." e a linha de exclusão', () => {
      montar({ valores: { machos: { gmd: '2,5' } } });
      expect(screen.getByText('Nenhum indicador com julgamento entrou na contagem.')).toBeInTheDocument();
      expect(screen.queryByText(SEM_JULGAMENTO)).toBeNull();
      expect(
        screen.getByText('1 valor fora do que o Confina Brasil observou não entrou nesta contagem.'),
      ).toBeInTheDocument();
      expect(screen.queryByText(/favoráve/)).toBeNull();
    });

    it('neutro fora do intervalo não conta como excluído (nunca entraria na contagem)', () => {
      montar({ valores: { machos: { peso_entrada: '900' } } });
      expect(screen.getByText(SEM_JULGAMENTO)).toBeInTheDocument();
      expect(screen.queryByText(/não entrou|não entraram/)).toBeNull();
    });
  });

  describe('valor fora do intervalo observado', () => {
    it('o aviso vem logo depois do valor/selo e antes do título da comparação, com a frase extra', () => {
      montar({ valores: { custos: { custo_arroba: '1.250' } } });
      const c = cartao('Custo por @ produzida');
      const aviso = within(c).getByText(AVISO);
      const corrija = within(c).getByText(CORRIJA);
      const titulo = within(c).getByText('Melhor que a mediana e a média');
      const selo = within(c).getByText('Confira o valor');
      expect(selo.compareDocumentPosition(aviso) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(aviso.compareDocumentPosition(corrija) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(corrija.compareDocumentPosition(titulo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('o aviso é legível (texto base, negrito) e só aparece fora do intervalo', () => {
      montar({ valores: { machos: { gmd: '2,5', gmc: '1,1' } } });
      expect(within(cartao('Ganho médio diário (GMD)')).getByText(AVISO)).toHaveClass('text-base', 'font-bold');
      expect(within(cartao('Ganho de carcaça médio (GMC)')).queryByText(CORRIJA)).toBeNull();
    });

    it('o cartão fora do intervalo troca o selo de julgamento por "Confira o valor" (título e apoio ficam)', () => {
      montar({ valores: { machos: { gmd: '2,5' } } });
      const c = cartao('Ganho médio diário (GMD)');
      expect(within(c).getByText('Confira o valor')).toBeInTheDocument();
      for (const texto of ['Favorável', 'Intermediário', 'Desfavorável', 'Sem julgamento', 'Sem referência']) {
        expect(within(c).queryByText(texto)).toBeNull();
      }
      expect(within(c).getByText('Melhor que a mediana e a média')).toBeInTheDocument();
      expect(within(c).getByText('Melhor que pelo menos metade das propriedades da amostra')).toBeInTheDocument();
    });

    it('indicador neutro fora do intervalo também mostra "Confira o valor"', () => {
      montar({ valores: { machos: { peso_entrada: '900' } } });
      const c = cartao('Peso de entrada');
      expect(within(c).getByText('Confira o valor')).toBeInTheDocument();
      expect(within(c).queryByText('Sem julgamento')).toBeNull();
    });

    it('dentro do intervalo nunca aparece "Confira o valor" como selo', () => {
      montar({ valores: { machos: { gmd: '1,8' } } });
      expect(within(cartao('Ganho médio diário (GMD)')).queryByText('Confira o valor')).toBeNull();
    });

    it('"1.250" em custo por @ (lido como 1,25): o cartão sinaliza e a faixa não conta como favorável', () => {
      montar({ valores: { custos: { custo_arroba: '1.250' } } });
      const c = cartao('Custo por @ produzida');
      expect(within(c).getByText(AVISO)).toBeInTheDocument();
      expect(within(c).getByText(CORRIJA)).toBeInTheDocument();
      expect(screen.queryByText(/1 favorável/)).toBeNull();
      expect(screen.getByText('Nenhum indicador com julgamento entrou na contagem.')).toBeInTheDocument();
    });

    it('sem referência + fora do intervalo: mostra o selo "Sem referência" e o aviso', () => {
      const ind = indicadorPorId('gmd');
      const est = { min: 1.3, media: null, mediana: null, max: 2.2, q1: null, q3: null, n: null };
      const comparacao = compararComAmostra(2.5, ind, est);
      expect(comparacao.julgamento).toBe('sem_referencia');
      expect(comparacao.foraDoIntervalo).toBe('acima_max');
      render(
        <ul>
          <Cartao item={{ grupo: 'machos', id: 'gmd', valor: 2.5 }} comparacao={comparacao} depreciacao={null} />
        </ul>,
      );
      const c = cartao('Ganho médio diário (GMD)');
      expect(within(c).getByText('Confira o valor')).toBeInTheDocument();
      expect(within(c).queryByText('Sem referência')).toBeNull();
      expect(within(c).getByText('Sem referência disponível')).toBeInTheDocument();
      expect(within(c).getByText(AVISO)).toBeInTheDocument();
      expect(within(c).getByText(CORRIJA)).toBeInTheDocument();
    });
  });

  describe('semântica dos cartões', () => {
    it('cada cartão é um <article> nomeado pelo h4, dentro de um <li> de uma <ul>', () => {
      montar({ valores: { machos: { gmd: '1,8' }, custos: { diaria: '14,3' } } });
      const artigos = screen.getAllByRole('article');
      expect(artigos).toHaveLength(2);
      expect(artigos[0]).toHaveAccessibleName('Ganho médio diário (GMD)');
      expect(artigos[0].parentElement?.tagName).toBe('LI');
      expect(artigos[0].parentElement?.parentElement?.tagName).toBe('UL');
    });
  });

  describe('botões', () => {
    it('"Voltar e editar" vai para a etapa 2 e "Ver comparação" para a 4', async () => {
      const user = userEvent.setup();
      const despachar = montar({ valores: { machos: { gmd: '1,8' } } });
      await user.click(screen.getByRole('button', { name: 'Voltar e editar' }));
      expect(despachar).toHaveBeenLastCalledWith({ tipo: 'irParaEtapa', etapa: 2 });
      await user.click(screen.getByRole('button', { name: 'Ver comparação' }));
      expect(despachar).toHaveBeenLastCalledWith({ tipo: 'irParaEtapa', etapa: 4 });
    });

    it('os dois botões têm altura mínima de 48 px (min-h-12)', () => {
      montar({ valores: { machos: { gmd: '1,8' } } });
      expect(screen.getByRole('button', { name: 'Voltar e editar' })).toHaveClass('min-h-12');
      expect(screen.getByRole('button', { name: 'Ver comparação' })).toHaveClass('min-h-12');
    });
  });
});

describe('Selo', () => {
  const TEXTOS: Record<Julgamento, string> = {
    favoravel: 'Favorável',
    intermediario: 'Intermediário',
    desfavoravel: 'Desfavorável',
    neutro: 'Sem julgamento',
    sem_referencia: 'Sem referência',
  };

  it.each(Object.entries(TEXTOS))('%s mostra o texto "%s"', (julgamento, texto) => {
    render(<Selo julgamento={julgamento as Julgamento} />);
    expect(screen.getByText(texto)).toBeInTheDocument();
  });

  it('"Confira o valor" (valor fora do intervalo) tem texto e forma próprios, diferentes dos cinco julgamentos', () => {
    const formasDosJulgamentos = new Set<string | null>();
    for (const j of Object.keys(TEXTOS) as Julgamento[]) {
      const { container, unmount } = render(<Selo julgamento={j} />);
      formasDosJulgamentos.add(container.querySelector('svg')?.getAttribute('data-forma') ?? null);
      unmount();
    }
    const { container } = render(<Selo julgamento="conferir" />);
    expect(screen.getByText('Confira o valor')).toBeInTheDocument();
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg?.getAttribute('data-forma')).toBeTruthy();
    expect(formasDosJulgamentos.has(svg?.getAttribute('data-forma') ?? null)).toBe(false);
  });

  it('cada julgamento tem texto e forma (ícone) diferentes, e o ícone é decorativo', () => {
    const formas = new Set<string | null>();
    const textos = new Set<string | null>();
    for (const j of Object.keys(TEXTOS) as Julgamento[]) {
      const { container, unmount } = render(<Selo julgamento={j} />);
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      formas.add(svg?.getAttribute('data-forma') ?? null);
      textos.add(container.textContent);
      unmount();
    }
    expect(formas.size).toBe(5);
    expect(formas.has(null)).toBe(false);
    expect(textos.size).toBe(5);
  });
});

describe('NotaDepreciacao', () => {
  const TEXTO = 'Média de quem inclui depreciação: R$ 2,35 · de quem não inclui: R$ 1,82';

  it("'sim': texto exato, só R$ 2,35 em negrito", () => {
    const { container } = render(<NotaDepreciacao resposta="sim" />);
    expect(container.textContent).toBe(TEXTO);
    const fortes = container.querySelectorAll('strong');
    expect(fortes).toHaveLength(1);
    expect(fortes[0].textContent).toBe('R$ 2,35');
  });

  it("'nao': só R$ 1,82 em negrito", () => {
    const { container } = render(<NotaDepreciacao resposta="nao" />);
    expect(container.textContent).toBe(TEXTO);
    const fortes = container.querySelectorAll('strong');
    expect(fortes).toHaveLength(1);
    expect(fortes[0].textContent).toBe('R$ 1,82');
  });

  it.each([['nao_sei' as const], [null]])('%s: nenhum valor em negrito e sem afirmação extra', (resposta) => {
    const { container } = render(<NotaDepreciacao resposta={resposta} />);
    expect(container.textContent).toBe(TEXTO);
    expect(container.querySelectorAll('strong')).toHaveLength(0);
  });
});

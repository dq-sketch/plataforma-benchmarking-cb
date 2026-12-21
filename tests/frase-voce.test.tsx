import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FraseVoce } from '../src/components/FraseVoce';
import { base2026, estatisticaDaAmostra } from '../src/data/base';
import { indicadorPorId } from '../src/data/indicadores';

const gmd = indicadorPorId('gmd');
const eb = indicadorPorId('eb');
const rc = indicadorPorId('rc');
const pesoEntrada = indicadorPorId('peso_entrada');
const estGmd = estatisticaDaAmostra(base2026, 'machos', 'gmd')!;
const estEb = estatisticaDaAmostra(base2026, 'femeas', 'eb')!;
const estRc = estatisticaDaAmostra(base2026, 'machos', 'rc')!;
const estPeso = estatisticaDaAmostra(base2026, 'machos', 'peso_entrada')!;

const texto = (c: HTMLElement) => (c.textContent ?? '').replace(/\s+/g, ' ').trim();

const PALAVRAS_DE_JULGAMENTO = /Favorável|Desfavorável|Intermediário|Sem julgamento|Melhor|Pior/i;
const APOIO_MAIOR = 'Maior que o valor de pelo menos metade das propriedades da amostra';
const APOIO_MENOR = 'Menor que o valor de pelo menos metade das propriedades da amostra';

describe('FraseVoce', () => {
  it('GMD machos 1,7: valor, logo depois "6% acima da média", relação com a mediana e o apoio', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.7} estatistica={estGmd} />);
    expect(texto(container)).toBe(`Você: 1,7 kg/cab./dia · 6% acima da média · Acima da mediana — ${APOIO_MAIOR}`);
  });

  it('GMD machos 1,4: "13% abaixo da média", sem sinal e sem julgamento', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.4} estatistica={estGmd} />);
    expect(texto(container)).toBe(`Você: 1,4 kg/cab./dia · 13% abaixo da média · Abaixo da mediana — ${APOIO_MENOR}`);
    expect(texto(container)).not.toMatch(/[+\u2212]/);
  });

  it('na média (dentro da tolerância): "Igual à média" e "Na mediana" sem apoio', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.6} estatistica={estGmd} />);
    const t = texto(container);
    expect(t).toBe('Você: 1,6 kg/cab./dia · Igual à média · Na mediana');
    expect(t).not.toContain('%');
    expect(t).not.toContain('pelo menos metade');
  });

  it('acima/abaixo da média por muito pouco: "menos de 1% acima/abaixo da média", nunca "0%"', () => {
    const { container } = render(<FraseVoce indicador={eb} valor={174} estatistica={estEb} />);
    expect(texto(container)).toContain('· menos de 1% acima da média · ');
    expect(texto(container)).not.toMatch(/\b0%/);
    const { container: c2 } = render(<FraseVoce indicador={pesoEntrada} valor={380} estatistica={estPeso} />);
    expect(texto(c2)).toContain('· menos de 1% acima da média · ');
    expect(texto(c2)).not.toMatch(/\b0%/);
    const estSaida = estatisticaDaAmostra(base2026, 'machos', 'peso_saida')!;
    const { container: c3 } = render(<FraseVoce indicador={indicadorPorId('peso_saida')} valor={551} estatistica={estSaida} />);
    expect(texto(c3)).toContain('· menos de 1% abaixo da média · ');
    expect(texto(c3)).not.toMatch(/\b0%/);
  });

  it('com diferença de 1% o inteiro aparece', () => {
    const { container } = render(<FraseVoce indicador={pesoEntrada} valor={383.7} estatistica={estPeso} />);
    expect(texto(container)).toContain('1% acima da média');
  });

  it('a raiz da frase é área clara com a faixa dourada (.frase-voce)', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.7} estatistica={estGmd} />);
    expect(container.firstElementChild).toHaveClass('area-clara');
    expect(container.firstElementChild).toHaveClass('frase-voce');
  });

  it('"Você", o valor e o percentual têm destaque (negrito e chip dourado), o valor e a diferença lado a lado', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.7} estatistica={estGmd} />);
    const raiz = container.firstElementChild as HTMLElement;
    const fortes = [...raiz.querySelectorAll('strong')].map((e) => e.textContent);
    expect(fortes.slice(0, 3)).toEqual(['Você:', '1,7 kg/cab./dia', '6% acima da média']);
    const valor = raiz.querySelector('.chip-voce-valor') as HTMLElement;
    const pct = raiz.querySelector('.chip-voce-diferenca') as HTMLElement;
    expect(valor.textContent).toBe('1,7 kg/cab./dia');
    expect(pct.textContent).toBe('6% acima da média');
    // o percentual vem logo depois do valor (só o separador entre os dois)
    expect(valor.nextSibling?.textContent).toBe(' · ');
    expect(valor.nextSibling?.nextSibling).toBe(pct);
  });

  it('sem média (ou média 0): sem trecho de média, e a frase continua com o valor e a mediana', () => {
    for (const media of [null, 0]) {
      const { container } = render(<FraseVoce indicador={gmd} valor={1.8} estatistica={{ ...estGmd, media }} />);
      const t = texto(container);
      expect(t).not.toMatch(/média/);
      expect(t).not.toContain('%');
      expect(t).toBe(`Você: 1,8 kg/cab./dia · Acima da mediana — ${APOIO_MAIOR}`);
    }
  });

  it('a mesma frase para indicador neutro, "maior" e "menor" (só mudam os números)', () => {
    const base = { unidade: 'kg/cab./dia', casas: 1 };
    // a direção não é mais parâmetro da frase; passá-la como propriedade extra não pode mudar nada
    const comDirecao = (direcao: string) => ({ ...base, direcao });
    const frases = (['neutro', 'maior', 'menor'] as const).map((direcao) => {
      const { container, unmount } = render(<FraseVoce indicador={comDirecao(direcao)} valor={1.7} estatistica={estGmd} />);
      const t = texto(container);
      unmount();
      return t;
    });
    expect(new Set(frases).size).toBe(1);
  });

  it('indicador neutro (peso de entrada 400): mesma estrutura, sem "favorável" nem melhor/pior', () => {
    const { container } = render(<FraseVoce indicador={pesoEntrada} valor={400} estatistica={estPeso} />);
    const t = texto(container);
    expect(t).toContain('5% acima da média');
    expect(t).toContain('Acima da mediana');
    expect(t).toContain(APOIO_MAIOR);
    expect(t).not.toMatch(PALAVRAS_DE_JULGAMENTO);
  });

  it('nunca usa palavras de julgamento, em nenhum valor e direção', () => {
    for (const ind of [gmd, eb, pesoEntrada]) {
      for (const est of [estGmd, estEb, estPeso]) {
        for (const v of [0.2, 1.4, 1.6, 1.7, 174, 400, 9]) {
          const { container, unmount } = render(<FraseVoce indicador={ind} valor={v} estatistica={est} />);
          expect(texto(container)).not.toMatch(PALAVRAS_DE_JULGAMENTO);
          unmount();
        }
      }
    }
  });

  it('unidade % cola no número', () => {
    const { container } = render(<FraseVoce indicador={rc} valor={57} estatistica={estRc} />);
    expect(texto(container)).toContain('Você: 57,0% ·');
  });

  it('valor fora de [mín, máx]: frase normal, sem "Confira" nem alerta', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={3} estatistica={estGmd} />);
    expect(texto(container)).toContain('Você: 3,0 kg/cab./dia · 88% acima da média · Acima da mediana');
    expect(texto(container)).not.toMatch(/confira|digita|erro/i);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    const { container: c2 } = render(<FraseVoce indicador={gmd} valor={0.9} estatistica={estGmd} />);
    expect(texto(c2)).toContain('44% abaixo da média · Abaixo da mediana');
  });

  it('mantém as casas digitadas pelo produtor (1,75 não vira 1,8)', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.75} estatistica={estGmd} />);
    expect(texto(container)).toContain('Você: 1,75 kg/cab./dia');
  });

  it('sem estatística: "Sem referência disponível", sem percentual', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.8} estatistica={null} />);
    expect(texto(container)).toBe('Você: 1,8 kg/cab./dia · Sem referência disponível');
  });

  it('sem mediana mas com média: o percentual aparece e a relação diz "Sem referência disponível"', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.8} estatistica={{ ...estGmd, mediana: null }} />);
    expect(texto(container)).toBe('Você: 1,8 kg/cab./dia · 13% acima da média · Sem referência disponível');
  });

  it('não aparece sem valor (null, 0, negativo, NaN)', () => {
    for (const v of [null, undefined, 0, -1, Number.NaN]) {
      const { container, unmount } = render(<FraseVoce indicador={gmd} valor={v} estatistica={estGmd} />);
      expect(container.firstChild).toBeNull();
      unmount();
    }
  });

  it('nunca mostra percentil estimado, "25%" nem aviso de conferência', () => {
    for (const v of [1.2, 1.6, 1.7, 2.5]) {
      const { container, unmount } = render(<FraseVoce indicador={gmd} valor={v} estatistica={estGmd} />);
      const t = texto(container);
      expect(t).not.toMatch(/~|estimad|25% (melhores|piores)|confira|digita/i);
      unmount();
    }
  });
});

describe('FraseVoce: origem do número', () => {
  it('calculado: "Você (calculado):" em texto, o resto da frase é o mesmo', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.7} estatistica={estGmd} origem="calculado" />);
    expect(texto(container)).toBe(
      `Você (calculado): 1,7 kg/cab./dia · 6% acima da média · Acima da mediana — ${APOIO_MAIOR}`,
    );
  });

  it('digitado ou sem origem: nada muda', () => {
    for (const origem of ['digitado', null, undefined] as const) {
      const { container, unmount } = render(<FraseVoce indicador={gmd} valor={1.7} estatistica={estGmd} origem={origem} />);
      expect(texto(container)).toBe(`Você: 1,7 kg/cab./dia · 6% acima da média · Acima da mediana — ${APOIO_MAIOR}`);
      unmount();
    }
  });

  it('sem valor válido não mostra nada, mesmo marcado como calculado', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={null} estatistica={estGmd} origem="calculado" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('FraseVoce com valor calculado de 2 casas', () => {
  const gmc = indicadorPorId('gmc');
  const estGmc = estatisticaDaAmostra(base2026, 'machos', 'gmc')!;

  it('GMC calculado 1,16 contra média 1,1: "5% acima da média" (arredondar a 1 casa daria 1,2 e 9%)', () => {
    expect(estGmc.media).toBe(1.1);
    expect(Math.round(((1.16 / 1.1 - 1) * 100))).toBe(5);
    expect(Math.round(((1.2 / 1.1 - 1) * 100))).toBe(9);
    const { container } = render(<FraseVoce indicador={gmc} valor={1.16} estatistica={estGmc} origem="calculado" />);
    expect(texto(container)).toMatch(/^Você \(calculado\): 1,16 kg\/cab\.\/dia · 5% acima da média · /);
  });
});

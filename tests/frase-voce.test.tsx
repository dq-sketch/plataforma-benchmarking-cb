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

describe('FraseVoce', () => {
  it('GMD machos 1,7: acima da média (+6%), Favorável e a frase de apoio', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.7} estatistica={estGmd} />);
    expect(texto(container)).toBe(
      'Você: 1,7 kg/cab./dia · acima da média (+6%) · Favorável · Melhor que a mediana e a média — Melhor que pelo menos metade das propriedades da amostra',
    );
  });

  it('GMD machos 1,4: abaixo da média com sinal de menos U+2212, Desfavorável', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.4} estatistica={estGmd} />);
    expect(texto(container)).toContain('abaixo da média (−13%)');
    expect(texto(container)).toContain('Desfavorável');
    expect(texto(container)).toContain('Pior que a mediana e a média — Pior que pelo menos metade das propriedades da amostra');
  });

  it('na média (dentro da tolerância): "na média" sem percentual, "Na mediana" sem apoio', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.6} estatistica={estGmd} />);
    const t = texto(container);
    expect(t).toContain('· na média ·');
    expect(t).not.toContain('%');
    expect(t).toContain('Intermediário');
    expect(t).toContain('Na mediana');
    expect(t).not.toContain('pelo menos metade');
  });

  it('acima/abaixo da média por muito pouco: só a palavra, sem parêntese nem "+0%"/"−0%"', () => {
    const { container } = render(<FraseVoce indicador={eb} valor={174} estatistica={estEb} />);
    expect(texto(container)).toContain('· acima da média · ');
    expect(texto(container)).not.toMatch(/0%|\(/);
    const { container: c2 } = render(<FraseVoce indicador={pesoEntrada} valor={380} estatistica={estPeso} />);
    expect(texto(c2)).toContain('· acima da média · ');
    expect(texto(c2)).not.toMatch(/0%|\(/);
    const estSaida = estatisticaDaAmostra(base2026, 'machos', 'peso_saida')!;
    const { container: c3 } = render(<FraseVoce indicador={indicadorPorId('peso_saida')} valor={551} estatistica={estSaida} />);
    expect(texto(c3)).toContain('· abaixo da média · ');
    expect(texto(c3)).not.toMatch(/0%|\(/);
  });

  it('com diferença de 1% o parêntese aparece', () => {
    const { container } = render(<FraseVoce indicador={pesoEntrada} valor={383.7} estatistica={estPeso} />);
    expect(texto(container)).toContain('acima da média (+1%)');
  });

  it('a raiz da frase é área clara (o selo e o fundo dependem dela)', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.7} estatistica={estGmd} />);
    expect(container.firstElementChild).toHaveClass('area-clara');
    expect(container.firstElementChild).toHaveClass('frase-voce');
  });

  it('EB fêmeas 173,9: entre a mediana e a média, intermediário (média < mediana)', () => {
    const { container } = render(<FraseVoce indicador={eb} valor={173.9} estatistica={estEb} />);
    const t = texto(container);
    expect(t).toContain('Entre a mediana e a média');
    expect(t).toContain('Intermediário');
    expect(t).toContain('Melhor que pelo menos metade das propriedades da amostra');
  });

  it('indicador neutro (peso de entrada 400): "Sem julgamento", sem "favorável" e título neutro', () => {
    const { container } = render(<FraseVoce indicador={pesoEntrada} valor={400} estatistica={estPeso} />);
    const t = texto(container);
    expect(t).toContain('Sem julgamento');
    expect(t).toContain('acima da média (+5%)');
    expect(t).toContain('Acima da mediana e da média');
    expect(t.toLowerCase()).not.toContain('favor');
    expect(t).not.toMatch(/melhor|pior/i);
    expect(t).toContain('Maior que o valor de pelo menos metade das propriedades da amostra');
  });

  it('unidade % cola no número', () => {
    const { container } = render(<FraseVoce indicador={rc} valor={57} estatistica={estRc} />);
    expect(texto(container)).toContain('Você: 57,0% ·');
  });

  it('valor fora de [mín, máx]: frase normal, sem "Confira" nem alerta', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={3} estatistica={estGmd} />);
    expect(texto(container)).toContain('Você: 3,0 kg/cab./dia · acima da média (+88%) · Favorável');
    expect(texto(container)).not.toMatch(/confira|digita|erro/i);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    const { container: c2 } = render(<FraseVoce indicador={gmd} valor={0.9} estatistica={estGmd} />);
    expect(texto(c2)).toContain('abaixo da média (−44%) · Desfavorável');
  });

  it('mantém as casas digitadas pelo produtor (1,75 não vira 1,8)', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.75} estatistica={estGmd} />);
    expect(texto(container)).toContain('Você: 1,75 kg/cab./dia');
  });

  it('média ausente: sem trecho da média e título só pela mediana', () => {
    const { container } = render(
      <FraseVoce indicador={gmd} valor={1.8} estatistica={{ ...estGmd, media: null }} />,
    );
    const t = texto(container);
    expect(t).not.toMatch(/média/);
    expect(t).toContain('Melhor que a mediana —');
  });

  it('sem estatística: "Sem referência disponível"', () => {
    const { container } = render(<FraseVoce indicador={gmd} valor={1.8} estatistica={null} />);
    expect(texto(container)).toContain('Sem referência');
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

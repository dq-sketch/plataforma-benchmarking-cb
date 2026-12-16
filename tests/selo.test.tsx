import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Selo from '../src/components/Selo';
import type { Julgamento } from '../src/lib/comparacao';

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

  it('não existe selo "Confira o valor": o produtor nunca é avisado de valor fora da amostra', () => {
    for (const j of Object.keys(TEXTOS) as Julgamento[]) {
      const { container, unmount } = render(<Selo julgamento={j} />);
      expect(container.textContent).not.toMatch(/confira/i);
      unmount();
    }
  });
});

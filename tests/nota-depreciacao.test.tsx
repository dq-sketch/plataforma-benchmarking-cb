import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import NotaDepreciacao from '../src/components/NotaDepreciacao';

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

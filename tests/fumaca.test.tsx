import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../src/App';

describe('fumaça', () => {
  it('mostra o título principal', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Onde minha propriedade está posicionada em relação aos resultados do Confina Brasil?',
      }),
    ).toBeInTheDocument();
  });
});

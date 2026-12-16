import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Etapas from '../src/components/Etapas';

const ROTULOS = ['1. Categorias', '2. Indicadores', '3. Resultados', '4. Amostra geral', '5. Estados'];

describe('Etapas', () => {
  it('mostra os cinco rótulos na ordem, em uma lista dentro de nav "Etapas"', () => {
    render(<Etapas etapa={1} etapaMaxima={5} aoIr={() => {}} />);
    const nav = screen.getByRole('navigation', { name: 'Etapas' });
    expect(nav.querySelector('ol')).not.toBeNull();
    const botoes = screen.getAllByRole('button');
    expect(botoes).toHaveLength(5);
    botoes.forEach((b, i) => expect(b).toHaveAccessibleName(ROTULOS[i]));
    expect(botoes.map((b) => b.getAttribute('type'))).toEqual(Array(5).fill('button'));
  });

  it('marca só a etapa atual com aria-current="step"', () => {
    render(<Etapas etapa={3} etapaMaxima={5} aoIr={() => {}} />);
    const marcadas = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-current') === 'step');
    expect(marcadas).toHaveLength(1);
    expect(marcadas[0]).toHaveAccessibleName('3. Resultados');
  });

  it('desabilita (aria-disabled) as etapas acima de etapaMaxima', () => {
    render(<Etapas etapa={1} etapaMaxima={2} aoIr={() => {}} />);
    const botoes = screen.getAllByRole('button');
    expect(botoes.map((b) => b.getAttribute('aria-disabled'))).toEqual([null, null, 'true', 'true', 'true']);
    // continuam focáveis e legíveis (não usam o atributo disabled)
    for (const b of botoes) expect(b).not.toBeDisabled();
  });

  it('chama aoIr só nas etapas habilitadas', async () => {
    const aoIr = vi.fn();
    const user = userEvent.setup();
    render(<Etapas etapa={1} etapaMaxima={3} aoIr={aoIr} />);
    await user.click(screen.getByRole('button', { name: '2. Indicadores' }));
    expect(aoIr).toHaveBeenLastCalledWith(2);
    await user.click(screen.getByRole('button', { name: '3. Resultados' }));
    expect(aoIr).toHaveBeenLastCalledWith(3);
    aoIr.mockClear();
    await user.click(screen.getByRole('button', { name: '4. Amostra geral' }));
    await user.click(screen.getByRole('button', { name: '5. Estados' }));
    expect(aoIr).not.toHaveBeenCalled();
  });

  it('não chama aoIr numa etapa desabilitada pelo teclado (Enter e Espaço)', async () => {
    const aoIr = vi.fn();
    const user = userEvent.setup();
    render(<Etapas etapa={1} etapaMaxima={1} aoIr={aoIr} />);
    const bloqueada = screen.getByRole('button', { name: '2. Indicadores' });
    bloqueada.focus();
    expect(bloqueada).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(aoIr).not.toHaveBeenCalled();
  });

  it('chama aoIr pelo teclado numa etapa habilitada', async () => {
    const aoIr = vi.fn();
    const user = userEvent.setup();
    render(<Etapas etapa={1} etapaMaxima={2} aoIr={aoIr} />);
    screen.getByRole('button', { name: '2. Indicadores' }).focus();
    await user.keyboard('{Enter}');
    expect(aoIr).toHaveBeenCalledWith(2);
  });
});

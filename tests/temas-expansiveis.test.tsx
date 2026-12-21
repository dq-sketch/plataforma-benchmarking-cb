import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Recolhivel from '../src/components/Recolhivel';
import { useAbrirPeloEndereco, useTemasAbertos } from '../src/lib/useTemasAbertos';
import { TEMAS } from '../src/lib/temas';


beforeEach(() => {
  window.sessionStorage.clear();
  window.location.hash = '';
});
afterEach(() => {
  vi.restoreAllMocks();
  delete (Element.prototype as Partial<Element>).scrollIntoView;
  window.location.hash = '';
});

describe('Recolhivel', () => {
  it('é um botão com aria-expanded e aria-controls; o indicador é um símbolo (não só cor) e não entra no nome', async () => {
    const aoAlternar = vi.fn();
    const { rerender } = render(
      <Recolhivel aberto={false} aoAlternar={aoAlternar} idRegiao="regiao-x">
        Meu título
      </Recolhivel>,
    );
    const botao = screen.getByRole('button', { name: 'Meu título' });
    expect(botao).toHaveAttribute('type', 'button');
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    expect(botao).toHaveAttribute('aria-controls', 'regiao-x');
    expect(botao.textContent).toContain('+');
    await userEvent.setup().click(botao);
    expect(aoAlternar).toHaveBeenCalledTimes(1);
    rerender(
      <Recolhivel aberto aoAlternar={aoAlternar} idRegiao="regiao-x">
        Meu título
      </Recolhivel>,
    );
    expect(screen.getByRole('button', { name: 'Meu título' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button').textContent).toContain('−');
  });
});

describe('useTemasAbertos', () => {
  it('começa tudo fechado; alternar, abrir (idempotente), abrirTodos e fecharTodos', () => {
    const { result } = renderHook(() => useTemasAbertos());
    expect(result.current.abertos.size).toBe(0);
    act(() => result.current.alternar('perfil'));
    expect([...result.current.abertos]).toEqual(['perfil']);
    act(() => result.current.alternar('perfil'));
    expect(result.current.abertos.size).toBe(0);
    act(() => result.current.abrir('gestao'));
    const antes = result.current.abertos;
    act(() => result.current.abrir('gestao'));
    expect(result.current.abertos).toBe(antes);
    act(() => result.current.abrirTodos());
    expect([...result.current.abertos].sort()).toEqual(TEMAS.map((t) => t.id).sort());
    act(() => result.current.fecharTodos());
    expect(result.current.abertos.size).toBe(0);
  });

  it('as funções são estáveis entre renderizações', () => {
    const { result, rerender } = renderHook(() => useTemasAbertos());
    const primeira = result.current;
    act(() => result.current.alternar('perfil'));
    rerender();
    expect(result.current.alternar).toBe(primeira.alternar);
    expect(result.current.abrir).toBe(primeira.abrir);
    expect(result.current.abrirTodos).toBe(primeira.abrirTodos);
    expect(result.current.fecharTodos).toBe(primeira.fecharTodos);
  });
});

describe('useAbrirPeloEndereco', () => {
  it('endereço que não aponta para um alvo dos temas não abre nada', () => {
    window.location.hash = '#comece';
    const abrir = vi.fn();
    renderHook(() => useAbrirPeloEndereco(abrir));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(abrir).not.toHaveBeenCalled();
  });

  it('na montagem e a cada hashchange abre o tema do alvo', () => {
    window.location.hash = '#reposicao';
    const abrir = vi.fn();
    renderHook(() => useAbrirPeloEndereco(abrir));
    expect(abrir).toHaveBeenLastCalledWith('cadeia');
    window.location.hash = '#fig-custos-2';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(abrir).toHaveBeenLastCalledWith('desempenho');
  });
});


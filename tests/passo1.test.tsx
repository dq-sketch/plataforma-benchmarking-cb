import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Passo1Categorias from '../src/components/Passo1Categorias';
import { ESTADO_INICIAL, type EstadoFormulario } from '../src/state/formulario';

function montar(parcial: Partial<EstadoFormulario> = {}) {
  const despachar = vi.fn();
  render(<Passo1Categorias estado={{ ...ESTADO_INICIAL, ...parcial }} despachar={despachar} />);
  return despachar;
}

describe('Passo1Categorias', () => {
  it('tem um h2 e as três opções de categoria num grupo com legenda', () => {
    montar();
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
    const grupo = screen.getByRole('group', { name: /categoria/i });
    const opcoes = within(grupo).getAllByRole('radio');
    expect(opcoes.map((o) => o.closest('label')?.textContent)).toEqual(['Machos', 'Fêmeas', 'Ambas']);
  });

  it('"Continuar" começa desabilitado e explica o motivo', () => {
    montar();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
    expect(screen.getByText(/escolha uma categoria/i)).toBeInTheDocument();
  });

  it('"Continuar" habilita com categoria e vai para a etapa 2', async () => {
    const despachar = montar({ categorias: { machos: true, femeas: false } });
    const botao = screen.getByRole('button', { name: 'Continuar' });
    expect(botao).toBeEnabled();
    await userEvent.setup().click(botao);
    expect(despachar).toHaveBeenCalledWith({ tipo: 'irParaEtapa', etapa: 2 });
  });

  it('"Ambas" despacha definirCategorias com as duas marcadas', async () => {
    const despachar = montar();
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Ambas' }));
    expect(despachar).toHaveBeenCalledWith({ tipo: 'definirCategorias', machos: true, femeas: true });
  });

  it('"Machos" e "Fêmeas" despacham só a sua categoria', async () => {
    const despachar = montar();
    const user = userEvent.setup();
    await user.click(screen.getByRole('radio', { name: 'Machos' }));
    expect(despachar).toHaveBeenLastCalledWith({ tipo: 'definirCategorias', machos: true, femeas: false });
    await user.click(screen.getByRole('radio', { name: 'Fêmeas' }));
    expect(despachar).toHaveBeenLastCalledWith({ tipo: 'definirCategorias', machos: false, femeas: true });
  });

  it.each([
    [{ machos: true, femeas: false }, 'Machos'],
    [{ machos: false, femeas: true }, 'Fêmeas'],
    [{ machos: true, femeas: true }, 'Ambas'],
  ])('reflete o estado %j marcando "%s"', (categorias, rotulo) => {
    montar({ categorias });
    const marcados = screen.getAllByRole('radio').filter((r) => (r as HTMLInputElement).checked);
    expect(marcados).toHaveLength(1);
    expect(marcados[0]).toHaveAccessibleName(rotulo);
  });

  it('sem categoria nenhuma opção vem marcada', () => {
    montar();
    expect(screen.getAllByRole('radio').filter((r) => (r as HTMLInputElement).checked)).toHaveLength(0);
  });

  it('a lista de estados tem 19 opções: Não informar, 17 UFs e Outro estado', () => {
    montar();
    const lista = screen.getByRole('combobox', { name: /estado/i });
    const opcoes = within(lista).getAllByRole('option');
    expect(opcoes).toHaveLength(19);
    expect(opcoes[0]).toHaveTextContent('Não informar');
    expect(opcoes[0]).toHaveValue('');
    expect(opcoes[1]).toHaveTextContent('AC — Acre');
    expect(opcoes.find((o) => o.textContent === 'MT — Mato Grosso')).toHaveValue('MT');
    expect(opcoes[18]).toHaveTextContent('Outro estado');
    expect(opcoes[18]).toHaveValue('OUTRO');
  });

  it('escolher um estado, "Outro estado" e "Não informar" despacham definirUf', async () => {
    const despachar = montar({ uf: 'MT' });
    const lista = screen.getByRole('combobox', { name: /estado/i });
    expect(lista).toHaveValue('MT');
    const user = userEvent.setup();
    await user.selectOptions(lista, 'GO');
    expect(despachar).toHaveBeenLastCalledWith({ tipo: 'definirUf', uf: 'GO' });
    await user.selectOptions(lista, 'OUTRO');
    expect(despachar).toHaveBeenLastCalledWith({ tipo: 'definirUf', uf: 'OUTRO' });
    await user.selectOptions(lista, '');
    expect(despachar).toHaveBeenLastCalledWith({ tipo: 'definirUf', uf: null });
  });

  it('explica o uso do estado e que os dados ficam no aparelho', () => {
    montar();
    expect(screen.getByText('Usamos o estado só para mostrar a comparação com os estados.')).toBeInTheDocument();
    expect(screen.getByText(/Os dados ficam só neste aparelho\./)).toBeInTheDocument();
  });
});

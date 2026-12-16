import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { CHAVE_ARMAZENAMENTO, ESTADO_INICIAL, type EstadoFormulario } from '../src/state/formulario';

function guardar(estado: EstadoFormulario) {
  window.sessionStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(estado));
}

function guardado(): EstadoFormulario {
  return JSON.parse(window.sessionStorage.getItem(CHAVE_ARMAZENAMENTO) ?? 'null');
}

const COM_GMD: EstadoFormulario = {
  ...ESTADO_INICIAL,
  etapa: 2,
  categorias: { machos: true, femeas: false },
  valores: { machos: { gmd: '1,6' }, femeas: {}, custos: {} },
};

beforeEach(() => window.sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('App', () => {
  it('abre na etapa 1, vazia, com um só h1 e as etapas seguintes bloqueadas', () => {
    render(<App />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('button', { name: '1. Categorias' })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: '2. Indicadores' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  });

  it('fluxo: escolher "Ambas", continuar, digitar e habilitar "Ver resultados"', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('radio', { name: 'Ambas' }));
    expect(screen.getByRole('button', { name: '2. Indicadores' })).not.toHaveAttribute('aria-disabled');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByRole('button', { name: '2. Indicadores' })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: 'Ver resultados' })).toBeDisabled();
    await user.type(screen.getByLabelText(/Diária/), '14,44');
    expect(screen.getByText('1 de 22 indicadores preenchidos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver resultados' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '3. Resultados' })).not.toHaveAttribute('aria-disabled');
  });

  it('a etapa 3 mostra os resultados, com o foco no título, e a 4 e a 5 ainda mostram "Em construção"', async () => {
    guardar(COM_GMD);
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Ver resultados' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Seus resultados' })).toHaveFocus();
    expect(screen.getByRole('heading', { level: 4, name: 'Ganho médio diário (GMD)' })).toBeInTheDocument();
    expect(screen.getByText('Na mediana')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ver comparação' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Em construção' })).toBeInTheDocument();
    expect(screen.getByText('Esta etapa será liberada na próxima versão.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '5. Estados' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Em construção' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '3. Resultados' }));
    await user.click(screen.getByRole('button', { name: 'Voltar e editar' }));
    expect(screen.getByRole('button', { name: '2. Indicadores' })).toHaveAttribute('aria-current', 'step');
  });

  it('restaura o estado salvo na sessão', () => {
    guardar(COM_GMD);
    render(<App />);
    expect(screen.getByRole('button', { name: '2. Indicadores' })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByLabelText(/Ganho médio diário/)).toHaveValue('1,6');
    expect(screen.getByText('1 de 13 indicadores preenchidos')).toBeInTheDocument();
  });

  it('salva no sessionStorage a cada mudança', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('radio', { name: 'Fêmeas' }));
    expect(guardado().categorias).toEqual({ machos: false, femeas: true });
    await user.selectOptions(screen.getByRole('combobox', { name: /estado/i }), 'MT');
    expect(guardado().uf).toBe('MT');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await user.type(screen.getByLabelText(/Peso de entrada/), '380');
    expect(guardado().etapa).toBe(2);
    expect(guardado().valores.femeas.peso_entrada).toBe('380');
  });

  it('abre vazio, sem quebrar, se o sessionStorage lançar erro ao ser acessado', async () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('button', { name: '1. Categorias' })).toHaveAttribute('aria-current', 'step');
    // continua funcionando só na memória
    await user.click(screen.getByRole('radio', { name: 'Machos' }));
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled();
  });

  it('abre vazio se o conteúdo salvo estiver corrompido', () => {
    window.sessionStorage.setItem(CHAVE_ARMAZENAMENTO, '{isso não é json');
    render(<App />);
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  });

  describe('Começar de novo', () => {
    it('pede confirmação e "Cancelar" não apaga nada', async () => {
      guardar(COM_GMD);
      const user = userEvent.setup();
      const confirmar = vi.spyOn(window, 'confirm');
      render(<App />);
      await user.click(screen.getByRole('button', { name: 'Começar de novo' }));
      expect(screen.getByText('Apagar tudo o que você digitou?')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Cancelar' }));
      expect(screen.queryByText('Apagar tudo o que você digitou?')).toBeNull();
      expect(screen.getByLabelText(/Ganho médio diário/)).toHaveValue('1,6');
      expect(guardado().valores.machos.gmd).toBe('1,6');
      expect(confirmar).not.toHaveBeenCalled();
    });

    it('"Sim, apagar" limpa tudo e volta à etapa 1', async () => {
      guardar(COM_GMD);
      const user = userEvent.setup();
      render(<App />);
      await user.click(screen.getByRole('button', { name: 'Começar de novo' }));
      await user.click(screen.getByRole('button', { name: 'Sim, apagar' }));
      expect(screen.getByRole('button', { name: '1. Categorias' })).toHaveAttribute('aria-current', 'step');
      expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
      expect(screen.queryByText('Apagar tudo o que você digitou?')).toBeNull();
      expect(guardado()).toEqual(ESTADO_INICIAL);
    });

    it('depois de apagar na etapa 2, o foco vai para o título da etapa 1', async () => {
      guardar(COM_GMD);
      const user = userEvent.setup();
      render(<App />);
      await user.click(screen.getByRole('button', { name: 'Começar de novo' }));
      await user.click(screen.getByRole('button', { name: 'Sim, apagar' }));
      expect(screen.getByRole('heading', { level: 2 })).toHaveFocus();
    });

    it('depois de apagar já na etapa 1, o foco vai para o título (não se perde no body)', async () => {
      const user = userEvent.setup();
      render(<App />);
      await user.click(screen.getByRole('radio', { name: 'Machos' }));
      await user.click(screen.getByRole('button', { name: 'Começar de novo' }));
      await user.click(screen.getByRole('button', { name: 'Sim, apagar' }));
      expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
      expect(screen.getByRole('heading', { level: 2 })).toHaveFocus();
    });
  });
});

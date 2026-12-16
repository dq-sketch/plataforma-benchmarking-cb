import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useReducer } from 'react';
import { describe, expect, it, vi } from 'vitest';
import Passo2Indicadores from '../src/components/Passo2Indicadores';
import { ESTADO_INICIAL, reduzir, type EstadoFormulario } from '../src/state/formulario';

const AMBAS: EstadoFormulario['categorias'] = { machos: true, femeas: true };

function estadoCom(parcial: Partial<EstadoFormulario>): EstadoFormulario {
  return { ...ESTADO_INICIAL, etapa: 2, categorias: AMBAS, ...parcial };
}

function montarFixo(parcial: Partial<EstadoFormulario> = {}) {
  const despachar = vi.fn();
  render(<Passo2Indicadores estado={estadoCom(parcial)} despachar={despachar} />);
  return despachar;
}

/** Liga o componente a um reducer real, como o App faz. */
function Vivo({ inicial }: { inicial: EstadoFormulario }) {
  const [estado, despachar] = useReducer(reduzir, inicial);
  return <Passo2Indicadores estado={estado} despachar={despachar} />;
}

describe('Passo2Indicadores', () => {
  it('tem um h2 e os grupos como h3', () => {
    montarFixo();
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
    const h3 = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(h3).toEqual(['Pesos e prazos', 'Desempenho', 'Alimentação', 'Custos da operação']);
  });

  it('só mostra abas das categorias marcadas', () => {
    const { unmount } = render(
      <Passo2Indicadores
        estado={estadoCom({ categorias: { machos: true, femeas: false } })}
        despachar={() => {}}
      />,
    );
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Machos']);
    unmount();
    render(
      <Passo2Indicadores
        estado={estadoCom({ categorias: { machos: false, femeas: true } })}
        despachar={() => {}}
      />,
    );
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Fêmeas']);
  });

  it('com as duas categorias mostra as abas Machos e Fêmeas, Machos selecionada primeiro', () => {
    montarFixo();
    const abas = screen.getAllByRole('tab');
    expect(abas.map((t) => t.textContent)).toEqual(['Machos', 'Fêmeas']);
    expect(abas[0]).toHaveAttribute('aria-selected', 'true');
    expect(abas[1]).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Machos');
  });

  it('cada categoria mostra os 9 indicadores zootécnicos; os custos aparecem fora do painel', () => {
    montarFixo();
    const painel = screen.getByRole('tabpanel');
    expect(within(painel).getAllByRole('textbox')).toHaveLength(9);
    expect(within(painel).queryByLabelText(/Diária/)).toBeNull();
    const custos = screen.getByRole('region', { name: 'Custos da operação' });
    expect(within(custos).getAllByRole('textbox')).toHaveLength(4);
    expect(screen.getAllByRole('textbox')).toHaveLength(13);
  });

  it('agrupa os indicadores nos grupos certos', () => {
    montarFixo();
    const nomes = (titulo: string) =>
      within(screen.getByRole('group', { name: titulo }))
        .getAllByRole('textbox')
        .map((t) => (t as HTMLInputElement).labels?.[0].textContent?.replace(/\s*\(.*$/, '') ?? '');
    expect(nomes('Pesos e prazos')).toEqual(['Peso de entrada', 'Peso de saída', 'Dias de cocho']);
    expect(nomes('Desempenho')).toEqual(['Ganho médio diário', 'Ganho de carcaça médio', 'Rendimento de carcaça']);
    expect(nomes('Alimentação')).toEqual(['Consumo de matéria seca', 'Conversão alimentar', 'Eficiência biológica']);
  });

  it('digitar despacha definirValor com o grupo da aba e o id', async () => {
    const despachar = montarFixo();
    const painel = screen.getByRole('tabpanel');
    await userEvent.setup().type(within(painel).getByLabelText(/Ganho médio diário/), '1');
    expect(despachar).toHaveBeenCalledWith({ tipo: 'definirValor', grupo: 'machos', id: 'gmd', texto: '1' });
  });

  it('digitar um custo despacha no grupo "custos"', async () => {
    const despachar = montarFixo();
    await userEvent.setup().type(screen.getByLabelText(/Diária/), '1');
    expect(despachar).toHaveBeenCalledWith({ tipo: 'definirValor', grupo: 'custos', id: 'diaria', texto: '1' });
  });

  it('contador: "0 de 22 indicadores preenchidos" com as duas categorias e nada digitado', () => {
    montarFixo();
    expect(screen.getByText('0 de 22 indicadores preenchidos')).toBeInTheDocument();
  });

  it('contador: com "Ambas" e um só valor de fêmeas diz "1 de 22 indicadores preenchidos"', () => {
    montarFixo({ valores: { machos: {}, femeas: { gmd: '1,4' }, custos: {} } });
    const contador = screen.getByText('1 de 22 indicadores preenchidos');
    expect(contador.closest('[aria-live]')).toHaveAttribute('aria-live', 'polite');
  });

  it('contador: uma categoria só tem 13 indicadores', () => {
    montarFixo({ categorias: { machos: true, femeas: false } });
    expect(screen.getByText('0 de 13 indicadores preenchidos')).toBeInTheDocument();
  });

  it('trocar de aba preserva os valores das duas', async () => {
    const user = userEvent.setup();
    render(<Vivo inicial={estadoCom({})} />);
    await user.type(within(screen.getByRole('tabpanel')).getByLabelText(/Ganho médio diário/), '1,6');
    await user.click(screen.getByRole('tab', { name: 'Fêmeas' }));
    const painelFemeas = screen.getByRole('tabpanel');
    expect(painelFemeas).toHaveAccessibleName('Fêmeas');
    const gmdFemeas = within(painelFemeas).getByLabelText(/Ganho médio diário/);
    expect(gmdFemeas).toHaveValue('');
    await user.type(gmdFemeas, '1,4');
    await user.click(screen.getByRole('tab', { name: 'Machos' }));
    expect(within(screen.getByRole('tabpanel')).getByLabelText(/Ganho médio diário/)).toHaveValue('1,6');
    await user.click(screen.getByRole('tab', { name: 'Fêmeas' }));
    expect(within(screen.getByRole('tabpanel')).getByLabelText(/Ganho médio diário/)).toHaveValue('1,4');
    expect(screen.getByText('2 de 22 indicadores preenchidos')).toBeInTheDocument();
  });

  it('as setas trocam de aba pelo teclado', async () => {
    const user = userEvent.setup();
    render(<Vivo inicial={estadoCom({})} />);
    screen.getByRole('tab', { name: 'Machos' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Fêmeas' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Fêmeas' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Machos' })).toHaveAttribute('aria-selected', 'true');
  });

  it('"Ver resultados" fica desabilitado com 0 preenchidos e habilita com 1', () => {
    const { unmount } = render(<Passo2Indicadores estado={estadoCom({})} despachar={() => {}} />);
    expect(screen.getByRole('button', { name: 'Ver resultados' })).toBeDisabled();
    unmount();
    render(
      <Passo2Indicadores
        estado={estadoCom({ valores: { machos: { gmd: '1,6' }, femeas: {}, custos: {} } })}
        despachar={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'Ver resultados' })).toBeEnabled();
  });

  it('valor inválido não habilita "Ver resultados"', () => {
    montarFixo({ valores: { machos: { gmd: 'abc' }, femeas: {}, custos: {} } });
    expect(screen.getByRole('button', { name: 'Ver resultados' })).toBeDisabled();
    expect(screen.getByText('0 de 22 indicadores preenchidos')).toBeInTheDocument();
  });

  it('"Ver resultados" vai para a etapa 3 e "Voltar" para a etapa 1', async () => {
    const despachar = montarFixo({ valores: { machos: { gmd: '1,6' }, femeas: {}, custos: {} } });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Ver resultados' }));
    expect(despachar).toHaveBeenLastCalledWith({ tipo: 'irParaEtapa', etapa: 3 });
    await user.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(despachar).toHaveBeenLastCalledWith({ tipo: 'irParaEtapa', etapa: 1 });
  });

  it('tem as três opções de depreciação num grupo com a pergunta como legenda', () => {
    montarFixo();
    const grupo = screen.getByRole('group', { name: 'Seu custo operacional inclui depreciação?' });
    const opcoes = within(grupo).getAllByRole('radio');
    expect(opcoes.map((o) => o.closest('label')?.textContent)).toEqual(['Sim', 'Não', 'Não sei']);
    expect(opcoes.filter((o) => (o as HTMLInputElement).checked)).toHaveLength(0);
  });

  it('a depreciação escolhida é refletida e despachada', async () => {
    const despachar = montarFixo({ depreciacao: 'nao' });
    expect(screen.getByRole('radio', { name: 'Não' })).toBeChecked();
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Não sei' }));
    expect(despachar).toHaveBeenCalledWith({ tipo: 'definirDepreciacao', valor: 'nao_sei' });
  });

  it('mostra um aviso de faixa no campo (aviso vem da amostra da aba)', () => {
    montarFixo({ valores: { machos: { gmd: '2,5' }, femeas: {}, custos: {} } });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Confira o valor: ele está fora do que o Confina Brasil observou.',
    );
  });
});

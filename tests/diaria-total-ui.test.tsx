import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useReducer } from 'react';
import { describe, expect, it } from 'vitest';
import ComeceVoce from '../src/components/ComeceVoce';
import { ESTADO_INICIAL, reduzir, type EstadoPagina } from '../src/state/pagina';

function Painel({ inicial = ESTADO_INICIAL, ver }: { inicial?: EstadoPagina; ver?: (e: EstadoPagina) => void }) {
  const [estado, despachar] = useReducer(reduzir, inicial);
  ver?.(estado);
  return <ComeceVoce estado={estado} despachar={despachar} />;
}

const comValores = (valores: Record<string, string>): EstadoPagina => ({ ...ESTADO_INICIAL, valores: { ...ESTADO_INICIAL.valores, ...valores } });
const nutricional = () => screen.getByRole('textbox', { name: /Custo nutricional/ });
const operacional = () => screen.getByRole('textbox', { name: /Custo operacional/ });
const diaria = () => screen.getByRole('textbox', { name: /^Diária \(/ });
const linha = () => document.querySelector<HTMLElement>('[data-diaria-total]');
/** Região viva sempre presente; o conteúdo só existe com os dois custos válidos. */
const regiao = () => document.querySelector<HTMLElement>('[data-diaria-total-regiao]');

describe('Diária total sugerida (soma da nutricional com a operacional)', () => {
  it('com os dois valores digitados mostra "Diária total sugerida" com a soma e a unidade R$/cab./dia', () => {
    render(<Painel inicial={comValores({ 'custos.custo_nutricional': '12,50', 'custos.custo_operacional': '2,17' })} />);
    const el = linha()!;
    expect(el).not.toBeNull();
    expect(el.textContent).toContain('Diária total sugerida');
    expect(el.textContent).toContain('14,67 R$/cab./dia');
    expect(el.textContent).toContain('Calculado pela plataforma');
    expect(el.textContent).toContain('Soma do custo nutricional e do custo operacional que você informou.');
  });

  it('sem nenhum dos dois: nada aparece (contêiner vazio, sem texto de total) e, com os dois, o texto está lá, sem região viva', async () => {
    render(<Painel inicial={comValores({})} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /Quero comparar com o meu confinamento/ }));
    expect(linha()).toBeNull();
    expect(regiao()).not.toBeNull();
    expect(regiao()!.textContent).toBe('');
    expect(regiao()).not.toHaveAttribute('aria-live');
    expect(document.body.textContent).not.toMatch(/Diária total/i);
    const user = userEvent.setup();
    await user.type(nutricional(), '12,50');
    expect(linha()).toBeNull();
    await user.type(operacional(), '2,17');
    expect(regiao()!.textContent).toContain('Diária total sugerida: 14,67 R$/cab./dia');
    expect(regiao()).not.toHaveAttribute('aria-live');
  });

  it.each([
    ['só o nutricional', { 'custos.custo_nutricional': '12,50' }],
    ['só o operacional', { 'custos.custo_operacional': '2,17' }],
    ['operacional inválido', { 'custos.custo_nutricional': '12,50', 'custos.custo_operacional': 'abc' }],
    ['nutricional zero', { 'custos.custo_nutricional': '0', 'custos.custo_operacional': '2,17' }],
    ['operacional com unidade', { 'custos.custo_nutricional': '12,50', 'custos.custo_operacional': 'R$ 2,17' }],
  ])('%s: não mostra soma parcial nem a palavra "total"', (_nome, valores) => {
    render(<Painel inicial={comValores(valores)} />);
    expect(linha()).toBeNull();
    expect(document.body.textContent).not.toMatch(/Diária total/i);
    expect(screen.queryByText(/sugerida/i)).toBeNull();
  });

  it('atualiza ao digitar: aparece com o segundo valor, muda com cada componente e some quando um é apagado', async () => {
    const user = userEvent.setup();
    render(<Painel inicial={comValores({ 'custos.custo_nutricional': '0,1' })} />);
    expect(linha()).toBeNull();
    await user.type(operacional(), '0,2');
    expect(linha()!.textContent).toContain('0,30 R$/cab./dia');
    await user.clear(nutricional());
    expect(linha()).toBeNull();
    await user.type(nutricional(), '10');
    expect(linha()!.textContent).toContain('10,20 R$/cab./dia');
    await user.clear(operacional());
    await user.type(operacional(), '3,5');
    expect(linha()!.textContent).toContain('13,50 R$/cab./dia');
  });

  it('não sobrescreve nada: a diária digitada (ou vazia) continua como está, e os custos também', async () => {
    let ultimo: EstadoPagina = ESTADO_INICIAL;
    const user = userEvent.setup();
    render(<Painel inicial={comValores({ 'custos.diaria': '14,44' })} ver={(e) => (ultimo = e)} />);
    await user.type(nutricional(), '12,5');
    await user.type(operacional(), '2,17');
    expect(linha()!.textContent).toContain('14,67');
    expect(diaria()).toHaveValue('14,44');
    expect(ultimo.valores['custos.diaria']).toBe('14,44');
    expect(ultimo.valores['custos.custo_nutricional']).toBe('12,5');
    expect(ultimo.valores['custos.custo_operacional']).toBe('2,17');
  });

  it('diária vazia continua vazia (a soma é só informativa)', async () => {
    let ultimo: EstadoPagina = ESTADO_INICIAL;
    render(<Painel inicial={comValores({ 'custos.custo_nutricional': '12,50', 'custos.custo_operacional': '2,17' })} ver={(e) => (ultimo = e)} />);
    expect(diaria()).toHaveValue('');
    expect(ultimo.valores['custos.diaria'] ?? '').toBe('');
  });

  it('independe da caixa de cálculo automático (com ela ligada ou não, mesma soma, e a soma não vira valor calculado)', () => {
    const valores = { 'custos.custo_nutricional': '12,50', 'custos.custo_operacional': '2,17' };
    const { unmount } = render(<Painel inicial={comValores(valores)} />);
    expect(linha()!.textContent).toContain('14,67');
    unmount();
    render(<Painel inicial={{ ...comValores(valores), calcularAuto: true }} />);
    expect(linha()!.textContent).toContain('14,67');
    // "Calculado pela plataforma: ..." sob o campo Diária só existe para os cálculos da caixa; a diária segue sem calculado.
    expect(diaria()).toHaveValue('');
    expect(screen.queryByText(/Calculado pela plataforma: /)).toBeNull();
  });

  it('fica depois dos campos de custo e antes da pergunta sobre depreciação, dentro de "Custos da operação"', () => {
    render(<Painel inicial={comValores({ 'custos.custo_nutricional': '12,50', 'custos.custo_operacional': '2,17' })} />);
    const secao = screen.getByRole('region', { name: 'Custos da operação' });
    const el = linha()!;
    expect(secao.contains(el)).toBe(true);
    const ultimoCampo = secao.querySelectorAll('[data-campo-item]');
    expect(ultimoCampo[ultimoCampo.length - 1].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const pergunta = secao.querySelector('fieldset')!;
    expect(el.compareDocumentPosition(pergunta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

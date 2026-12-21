import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App';
import { CHAVE_ARMAZENAMENTO, type EstadoPagina } from '../src/state/pagina';
import { abrirMeusIndices, renderizarAppAberto } from './ajuda-figuras';

const guardado = (): EstadoPagina => JSON.parse(window.sessionStorage.getItem(CHAVE_ARMAZENAMENTO) ?? 'null');
const indices = () => document.getElementById('indices')!;
/** As frases de posição de toda a página, como texto corrido (a figura as desenha em pedaços). */
const frases = () => [...document.querySelectorAll('.frase-voce')].map((p) => (p.textContent ?? '').replace(/\s+/g, ' '));
const temFrase = (re: RegExp) => waitFor(() => expect(frases().some((t) => re.test(t))).toBe(true));
const semFrase = (re: RegExp) => waitFor(() => expect(frases().some((t) => re.test(t))).toBe(false));
const ROTULO_CAIXA =
  'Quero que a plataforma calcule automaticamente os indicadores que forem possíveis com os dados informados.';

beforeEach(() => window.sessionStorage.clear());

async function digitarPesos(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Peso de entrada.*machos/), '380');
  await user.type(screen.getByLabelText(/Peso de saída.*machos/), '551,2');
  await user.type(screen.getByLabelText(/Dias de cocho.*machos/), '107,9');
}

describe('cálculo automático: da caixa até a régua e a frase de comparação', () => {
  it('desmarcada, os pesos e os dias digitados não geram GMD em lugar nenhum', async () => {
    renderizarAppAberto();
    abrirMeusIndices();
    await digitarPesos(userEvent.setup());
    await temFrase(/^Você: 380,0 kg/);
    // (a ajuda da caixa fala em "valor calculado"; o que não pode existir é um resultado calculado na tela)
    expect(document.body.textContent).not.toMatch(/Calculado pela plataforma|\(calculado/i);
  });

  it('marcada: o GMD calculado aparece sob o campo, na régua e na frase de comparação, marcado "(calculado)"', async () => {
    renderizarAppAberto();
    abrirMeusIndices();
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: ROTULO_CAIXA }));
    await digitarPesos(user);
    expect(
      screen.getByText(
        'Calculado pela plataforma: 1,59 kg/cab./dia (peso de saída − peso de entrada, dividido pelos dias de cocho)',
      ),
    ).toBeInTheDocument();
    // a frase de comparação usa o valor calculado e diz de onde ele veio
    await temFrase(/^Você \(calculado\): 1,59 kg\/cab\.\/dia · (Igual à média|\d+% (acima|abaixo) da média)/);
    // a marca do "Você" na régua leva o mesmo aviso, em texto
    expect(within(indices()).getAllByRole('img', { name: 'Você (calculado): 1,59 kg/cab./dia' }).length).toBeGreaterThan(0);
    // o digitado continua sem o sufixo
    expect(frases().some((t) => t.startsWith('Você: 380'))).toBe(true);
  });

  it('digitar o GMD depois faz o digitado prevalecer, sem "(calculado)" nele', async () => {
    renderizarAppAberto();
    abrirMeusIndices();
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: ROTULO_CAIXA }));
    await digitarPesos(user);
    await temFrase(/^Você \(calculado\): 1,59 kg/);
    await user.type(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/), '1,7');
    await temFrase(/^Você: 1,7 kg\/cab\.\/dia/);
    expect(screen.queryByText(/Calculado pela plataforma/)).toBeNull();
    await semFrase(/^Você \(calculado\): 1,59 kg\/cab\./);
  });

  it('apagar o peso de entrada faz o calculado sumir da régua e da frase', async () => {
    renderizarAppAberto();
    abrirMeusIndices();
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: ROTULO_CAIXA }));
    await digitarPesos(user);
    await temFrase(/^Você \(calculado\): 1,59 kg/);
    await user.clear(screen.getByLabelText(/Peso de entrada.*machos/));
    await semFrase(/Você \(calculado\)/); // o valor adiado acompanha: o GMD calculado some
    expect(indices().querySelectorAll('[aria-label^="Você (calculado)"]')).toHaveLength(0);
  });

  it('recarregar mantém a caixa, recalcula, e o calculado nunca foi guardado como texto de campo', async () => {
    const { unmount } = renderizarAppAberto();
    abrirMeusIndices();
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: ROTULO_CAIXA }));
    await digitarPesos(user);
    await temFrase(/^Você \(calculado\): 1,59 kg/);
    const salvo = guardado();
    expect(salvo.calcularAuto).toBe(true);
    expect(Object.keys(salvo.valores).sort()).toEqual(['machos.dias_cocho', 'machos.peso_entrada', 'machos.peso_saida']);
    expect(window.sessionStorage.getItem(CHAVE_ARMAZENAMENTO)).not.toMatch(/gmd/);
    unmount();
    cleanup();
    renderizarAppAberto();
    expect(screen.getByRole('checkbox', { name: ROTULO_CAIXA })).toBeChecked();
    expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('');
    expect(screen.getByText(/^Calculado pela plataforma: 1,59 kg\/cab\./)).toBeInTheDocument();
  });

  it('"Limpar meus dados" desliga a caixa e tira o calculado', async () => {
    renderizarAppAberto();
    abrirMeusIndices();
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: ROTULO_CAIXA }));
    await digitarPesos(user);
    await user.click(screen.getByRole('button', { name: 'Limpar meus dados' }));
    await user.click(screen.getByRole('button', { name: 'Sim, apagar' }));
    expect(guardado().calcularAuto).toBe(false);
    expect(document.body.textContent).not.toMatch(/Calculado pela plataforma|Você \(calculado\)/);
  });

  it('estado salvo antes desta versão (sem o campo) abre normalmente, com a caixa desmarcada', () => {
    window.sessionStorage.setItem(
      CHAVE_ARMAZENAMENTO,
      JSON.stringify({ ufs: ['GO'], depreciacao: null, valores: { 'machos.gmd': '1,6' } }),
    );
    render(<App />);
    expect(screen.getByRole('checkbox', { name: ROTULO_CAIXA })).not.toBeChecked();
  });
});

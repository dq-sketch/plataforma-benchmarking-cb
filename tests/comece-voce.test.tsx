import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useReducer } from 'react';
import { describe, expect, it, vi } from 'vitest';
import BotoesEstados from '../src/components/BotoesEstados';
import CampoNumero from '../src/components/CampoNumero';
import ComeceVoce from '../src/components/ComeceVoce';
import { CAMPOS, campoPorChave } from '../src/data/campos';
import { UFS } from '../src/data/indicadores';
import { ESTADO_INICIAL, reduzir, type EstadoPagina } from '../src/state/pagina';

/** O painel como no uso real: o estado vive num reducer; o teste lê o estado pelo `aoMudar`. */
function Painel({ inicial = ESTADO_INICIAL, ver }: { inicial?: EstadoPagina; ver?: (e: EstadoPagina) => void }) {
  const [estado, despachar] = useReducer(reduzir, inicial);
  ver?.(estado);
  return <ComeceVoce estado={estado} despachar={despachar} />;
}

const TITULO_OPCIONAL = 'Quero comparar com o meu confinamento (opcional)';
const botaoOpcional = () => screen.getByRole('button', { name: TITULO_OPCIONAL });
/** Abre a parte opcional (os números do produtor) com um clique, como a pessoa faz. */
/** Níveis e textos dos títulos; o sinal "+"/"−" do botão (desenhado ao lado do texto) não conta como parte do título. */
const titulosDaPagina = () =>
  screen.getAllByRole('heading').map((h) => `${h.tagName} ${(h.textContent ?? '').replace(/[+−]$/, '')}`);
async function abrirOpcional() {
  await userEvent.setup().click(botaoOpcional());
}

describe('BotoesEstados', () => {
  it('tem 17 botões, um por estado, com aria-pressed e o nome completo em title e aria-label', () => {
    render(<BotoesEstados ufs={['GO']} aoAlternar={() => {}} />);
    const botoes = screen.getAllByRole('button');
    expect(botoes).toHaveLength(17);
    expect(botoes.map((b) => b.textContent)).toEqual(UFS.map((u) => u.sigla));
    for (const [i, u] of UFS.entries()) {
      expect(botoes[i]).toHaveAttribute('title', u.nome);
      expect(botoes[i]).toHaveAttribute('aria-label', `${u.nome} (${u.sigla})`);
      expect(botoes[i]).toHaveAttribute('aria-pressed', u.sigla === 'GO' ? 'true' : 'false');
      expect(botoes[i]).toHaveClass('min-h-12');
    }
  });

  it('clicar chama aoAlternar com a sigla', async () => {
    const aoAlternar = vi.fn();
    render(<BotoesEstados ufs={[]} aoAlternar={aoAlternar} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tocantins (TO)' }));
    expect(aoAlternar).toHaveBeenCalledWith('TO');
  });
});

describe('CampoNumero', () => {
  function Um({ chave, inicial = '', saida }: { chave: string; inicial?: string; saida?: (t: string) => void }) {
    const [valor, setValor] = useReducer((_: string, novo: string) => novo, inicial);
    return (
      <CampoNumero
        campo={campoPorChave(chave)!}
        valor={valor}
        aoMudar={(t) => {
          saida?.(t);
          setValor(t);
        }}
      />
    );
  }

  it('liga o rótulo (nome e unidade) ao campo decimal e mostra a ajuda', () => {
    render(<Um chave="custos.diaria" />);
    const campo = screen.getByLabelText(/Diária/);
    expect(campo.tagName).toBe('INPUT');
    expect(campo).toHaveAttribute('inputmode', 'decimal');
    expect(campo).toHaveAttribute('autocomplete', 'off');
    expect(campo).toHaveClass('min-h-12');
    expect(campo).toHaveAccessibleDescription(expect.stringContaining(campoPorChave('custos.diaria')!.ajuda!));
  });

  it('campo extra (sem texto de ajuda) também funciona e mostra a unidade', () => {
    render(<Um chave="extras.raio" />);
    expect(screen.getByLabelText(/Raio de reposição/)).toBeInTheDocument();
    expect(screen.getByText(/\(km\)/)).toBeInTheDocument();
  });

  it('o eco mostra como o número foi entendido', async () => {
    render(<Um chave="machos.gmd" />);
    await userEvent.setup().type(screen.getByRole('textbox'), '1,6');
    expect(screen.getByText('Entendi: 1,6')).toBeInTheDocument();
  });

  it('1.250 (ponto e três dígitos) mostra a dica exata; 1,25 e 12.500 não', async () => {
    const user = userEvent.setup();
    render(<Um chave="custos.custo_arroba" />);
    const campo = screen.getByRole('textbox');
    await user.type(campo, '1.250');
    expect(screen.getByText('Entendi: 1,25. Para 1.250, digite 1250.')).toBeInTheDocument();
    await user.clear(campo);
    await user.type(campo, '1,25');
    expect(screen.getByText('Entendi: 1,25')).toBeInTheDocument();
    await user.clear(campo);
    await user.type(campo, '0.500');
    expect(screen.getByText('Entendi: 0,5')).toBeInTheDocument();
    await user.clear(campo);
    await user.type(campo, '1.2500');
    expect(screen.getByText('Entendi: 1,25')).toBeInTheDocument();
  });

  it.each(['99999', '0,01', '2,5'])('%s em GMD não mostra alerta, status nem aviso de faixa', async (texto) => {
    render(<Um chave="machos.gmd" />);
    await userEvent.setup().type(screen.getByRole('textbox'), texto);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
    expect(document.body.textContent).not.toMatch(/confira|fora do que/i);
  });

  it('o que não é número bloqueia, com a mensagem curta e o campo marcado como inválido', async () => {
    render(<Um chave="machos.gmd" />);
    await userEvent.setup().type(screen.getByRole('textbox'), 'abc');
    expect(screen.getByRole('alert')).toHaveTextContent('Digite um número.');
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  });

  it('rendimento de carcaça acima de 100 bloqueia na hora; 0 bloqueia ao sair do campo', async () => {
    const user = userEvent.setup();
    render(<Um chave="machos.rc" />);
    await user.type(screen.getByRole('textbox'), '101');
    expect(screen.getByRole('alert')).toHaveTextContent('O rendimento não pode passar de 100%.');
    await user.clear(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), '0');
    expect(screen.queryByRole('alert')).toBeNull();
    await user.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('O valor precisa ser maior que zero.');
  });

  describe('digitação em andamento (nada de alerta enquanto o número ainda pode ficar válido)', () => {
    it('digitar "1,6" tecla a tecla nunca mostra alerta nem marca o campo como inválido', async () => {
      const user = userEvent.setup();
      render(<Um chave="machos.gmd" />);
      const campo = screen.getByRole('textbox');
      await user.click(campo);
      for (const tecla of ['1', ',', '6']) {
        await user.keyboard(tecla);
        expect(screen.queryByRole('alert'), `depois de "${(campo as HTMLInputElement).value}"`).toBeNull();
        expect(campo).not.toHaveAttribute('aria-invalid');
      }
      expect(screen.getByText('Entendi: 1,6')).toBeInTheDocument();
    });

    it.each([
      ['0,5', ['0', ',', '5']],
      ['0,05', ['0', ',', '0', '5']],
      ['-3', ['-']],
      ['1.234,5', ['1', '.', '2', '3', '4', ',']],
    ])('o caminho até %s é silencioso em cada tecla (parte "%j")', async (_alvo, teclas) => {
      const user = userEvent.setup();
      render(<Um chave="machos.peso_saida" />);
      const campo = screen.getByRole('textbox');
      await user.click(campo);
      for (const tecla of teclas) {
        await user.keyboard(tecla);
        expect(screen.queryByRole('alert'), `depois de "${(campo as HTMLInputElement).value}"`).toBeNull();
      }
    });

    it('"abc" bloqueia na hora, mesmo com o campo em foco', async () => {
      render(<Um chave="machos.gmd" />);
      await userEvent.setup().type(screen.getByRole('textbox'), 'abc');
      expect(screen.getByRole('alert')).toHaveTextContent('Digite um número.');
    });

    it.each(['-3', '1,6,2', ',5', '1e3'])('%s não tem como ficar válido digitando mais: bloqueia na hora', async (texto) => {
      render(<Um chave="machos.peso_saida" />);
      await userEvent.setup().type(screen.getByRole('textbox'), texto);
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('"0" em foco: sem alerta; ao sair do campo: "maior que zero"; ao voltar e continuar, o alerta some', async () => {
      const user = userEvent.setup();
      render(<Um chave="machos.gmd" />);
      const campo = screen.getByRole('textbox');
      await user.type(campo, '0');
      expect(screen.queryByRole('alert')).toBeNull();
      await user.tab();
      expect(screen.getByRole('alert')).toHaveTextContent('O valor precisa ser maior que zero.');
      expect(campo).toHaveAttribute('aria-invalid', 'true');
      await user.click(campo);
      expect(screen.queryByRole('alert')).toBeNull();
      await user.keyboard(',5');
      expect(screen.queryByRole('alert')).toBeNull();
      await user.tab();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByText('Entendi: 0,5')).toBeInTheDocument();
    });

    it('"1," e "-" soltos, ao sair do campo, avisam que não é número', async () => {
      const user = userEvent.setup();
      render(<Um chave="machos.gmd" />);
      const campo = screen.getByRole('textbox');
      await user.type(campo, '1,');
      expect(screen.queryByRole('alert')).toBeNull();
      await user.tab();
      expect(screen.getByRole('alert')).toHaveTextContent('Digite um número.');
      await user.clear(campo);
      await user.type(campo, '-');
      expect(screen.queryByRole('alert')).toBeNull();
      await user.tab();
      expect(screen.getByRole('alert')).toHaveTextContent('Digite um número.');
    });

    it('valor inválido que já estava guardado (campo sem foco) mostra o aviso desde o começo', () => {
      render(<Um chave="machos.gmd" inicial="0" />);
      expect(screen.getByRole('alert')).toHaveTextContent('O valor precisa ser maior que zero.');
    });

    it('a dica do 1.250 continua igual com o campo em foco', async () => {
      render(<Um chave="custos.custo_arroba" />);
      await userEvent.setup().type(screen.getByRole('textbox'), '1.250');
      expect(screen.getByText('Entendi: 1,25. Para 1.250, digite 1250.')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });

  it('texto só com espaços é vazio: nada é guardado e não há eco', async () => {
    const saida = vi.fn();
    render(<Um chave="machos.gmd" saida={saida} />);
    const campo = screen.getByRole('textbox');
    await userEvent.setup().type(campo, '   ');
    expect(campo).toHaveValue('');
    expect(saida).not.toHaveBeenCalledWith(expect.stringMatching(/^\s+$/));
    expect(screen.queryByText(/Entendi/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reserva altura para a mensagem (a página não salta quando o eco aparece)', () => {
    const { container } = render(<Um chave="machos.gmd" />);
    expect(container.querySelector('[data-mensagem]')).toHaveClass('min-h-11');
  });
});

describe('ComeceVoce', () => {
  it('fechado ao carregar sem dados: só os Estados aparecem; o botão opcional diz aria-expanded="false" e nenhum campo está na tela', () => {
    render(<Painel />);
    expect(screen.getByRole('heading', { level: 2, name: 'Comece por você' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '1. Estados' })).toBeInTheDocument();
    expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'false');
    expect(botaoOpcional()).toHaveClass('min-h-12');
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(screen.queryByRole('link', { name: 'Ver meus índices técnicos' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Limpar meus dados' })).toBeNull();
    expect(titulosDaPagina()).toEqual(['H2 Comece por você', 'H3 1. Estados', `H3 ${TITULO_OPCIONAL}`]);
  });

  it('o texto deixa claro que preencher é opcional, que campo vazio não entra e que os números ficam só no aparelho', () => {
    render(<Painel />);
    const painel = document.querySelector('section') as HTMLElement;
    expect(painel.textContent).toMatch(/opcional/i);
    expect(painel.textContent).toMatch(/Não é preciso preencher nada/);
    expect(painel.textContent).toMatch(/Campo vazio não entra na comparação/);
    expect(painel.textContent).toMatch(/Seus números ficam só no seu aparelho\. Eles não são enviados à Scot nem a ninguém, e a Scot não tem como consultá-los\. A ferramenta não pede nome, e-mail nem login\. Ficam só nesta aba do navegador, que os descarta ao fechá-la\. Para apagá-los agora, use Limpar meus dados\./);
    expect(painel.textContent).not.toMatch(/Nada sai do seu aparelho/);
    expect(botaoOpcional().getAttribute('aria-controls')).toBeTruthy();
  });

  it('clicar abre: seções na ordem Machos, Fêmeas, Custos e Operação, e o texto do campo vazio e do "Você"', async () => {
    render(<Painel />);
    await abrirOpcional();
    expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'true');
    const regiao = document.getElementById(botaoOpcional().getAttribute('aria-controls')!)!;
    expect(regiao).not.toHaveAttribute('hidden');
    expect(document.body.textContent).toMatch(/Campo vazio não entra na comparação/);
    expect(titulosDaPagina()).toEqual([
      'H2 Comece por você',
      'H3 1. Estados',
      `H3 ${TITULO_OPCIONAL}`,
      'H4 Machos',
      'H4 Fêmeas',
      'H4 Custos da operação',
      'H4 Operação e outros',
    ]);
  });

  it('aberto, os 29 campos aparecem de uma vez, em Machos, Fêmeas, Custos e Operação, na ordem do DOM', async () => {
    render(<Painel />);
    await abrirOpcional();
    const campos = screen.getAllByRole('textbox');
    expect(campos).toHaveLength(CAMPOS.length);
    expect(CAMPOS).toHaveLength(29);
    const grupos = ['Machos', 'Fêmeas', 'Custos da operação', 'Operação e outros'].map((nome) =>
      screen.getByRole('region', { name: nome }),
    );
    expect(grupos.map((g) => within(g).getAllByRole('textbox').length)).toEqual([9, 9, 4, 7]);
    // ordem no documento
    for (let i = 0; i < grupos.length - 1; i++) {
      expect(grupos[i].compareDocumentPosition(grupos[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // fêmeas visíveis sem clicar em nada além de abrir a parte opcional: nenhuma aba, nenhum "abrir" por grupo
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('button', { name: /fêmeas/i })).toBeNull();
  });

  it('já abre quando o estado carregado tem número digitado ou depreciação respondida', () => {
    const { unmount } = render(<Painel inicial={{ ...ESTADO_INICIAL, valores: { 'machos.gmd': '1,6' } }} />);
    expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('1,6');
    unmount();
    render(<Painel inicial={{ ...ESTADO_INICIAL, depreciacao: 'nao_sei' }} />);
    expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('radio', { name: 'Não sei' })).toBeChecked();
  });

  it('só estados escolhidos (sem números nem depreciação) não abre a parte opcional', () => {
    render(<Painel inicial={{ ...ESTADO_INICIAL, ufs: ['GO'] }} />);
    expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  });

  it('abrir e fechar não apaga o que foi digitado, nem a depreciação, nem os estados', async () => {
    const ver = vi.fn();
    render(<Painel ver={ver} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Goiás (GO)' }));
    await abrirOpcional();
    await user.type(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/), '1,6');
    await user.click(screen.getByRole('radio', { name: 'Sim' }));
    await user.click(botaoOpcional()); // fecha
    expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    const fechado = ver.mock.calls.at(-1)![0] as EstadoPagina;
    expect(fechado).toEqual({ ufs: ['GO'], depreciacao: 'sim', valores: { 'machos.gmd': '1,6' }, calcularAuto: false, decisoes: {} });
    await user.click(botaoOpcional()); // abre de novo
    expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('1,6');
    expect(screen.getByRole('radio', { name: 'Sim' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Goiás (GO)' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('os estados ficam visíveis e selecionáveis com a parte opcional fechada', async () => {
    const ver = vi.fn();
    render(<Painel ver={ver} />);
    expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Mato Grosso (MT)' }));
    expect((ver.mock.calls.at(-1)![0] as EstadoPagina).ufs).toEqual(['MT']);
    expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Estados em destaque: MT')).toBeInTheDocument();
  });

  it('cada campo tem nome acessível único (machos e fêmeas não se confundem)', async () => {
    render(<Painel />);
    await abrirOpcional();
    const nomes = screen.getAllByRole('textbox').map((c) => c.getAttribute('id'));
    expect(new Set(nomes).size).toBe(29);
    const gmdM = screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/);
    const gmdF = screen.getByLabelText(/Ganho médio diário \(GMD\).*fêmeas/);
    expect(gmdM).not.toBe(gmdF);
  });

  it('digitar em fêmeas não altera machos', async () => {
    const ver = vi.fn();
    render(<Painel ver={ver} />);
    const user = userEvent.setup();
    await user.click(botaoOpcional());
    const machos = within(screen.getByRole('region', { name: 'Machos' }));
    const femeas = within(screen.getByRole('region', { name: 'Fêmeas' }));
    await user.type(femeas.getByLabelText(/Ganho médio diário \(GMD\)/), '1,4');
    expect(femeas.getByLabelText(/Ganho médio diário \(GMD\)/)).toHaveValue('1,4');
    expect(machos.getByLabelText(/Ganho médio diário \(GMD\)/)).toHaveValue('');
    const ultimo = ver.mock.calls.at(-1)![0] as EstadoPagina;
    expect(ultimo.valores).toEqual({ 'femeas.gmd': '1,4' });
  });

  it('escolher estados é independente dos números: dispara a ação e marca o botão', async () => {
    const ver = vi.fn();
    render(<Painel ver={ver} />);
    const user = userEvent.setup();
    const grupo = screen.getByRole('group', { name: /Estados/ });
    await user.click(within(grupo).getByRole('button', { name: 'Tocantins (TO)' }));
    await user.click(within(grupo).getByRole('button', { name: 'Goiás (GO)' }));
    expect(within(grupo).getByRole('button', { name: 'Goiás (GO)' })).toHaveAttribute('aria-pressed', 'true');
    expect((ver.mock.calls.at(-1)![0] as EstadoPagina).ufs).toEqual(['GO', 'TO']);
    expect(screen.getByText('Estados em destaque: GO, TO')).toBeInTheDocument();
    expect(screen.queryByText(/estado da (sua )?propriedade|estado do produtor/i)).toBeNull();
  });

  it('sem estados, diz que nenhum está em destaque', () => {
    render(<Painel />);
    expect(screen.getByText('Nenhum estado escolhido.')).toBeInTheDocument();
  });

  it('depreciação: Sim, Não e Não sei na pergunta dos custos; a escolha é guardada e mostra as médias', async () => {
    const ver = vi.fn();
    render(<Painel ver={ver} />);
    await abrirOpcional();
    const grupo = screen.getByRole('group', { name: 'Seu custo operacional inclui depreciação?' });
    expect(within(grupo).getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual(['sim', 'nao', 'nao_sei']);
    await userEvent.setup().click(within(grupo).getByRole('radio', { name: 'Não' }));
    expect((ver.mock.calls.at(-1)![0] as EstadoPagina).depreciacao).toBe('nao');
    expect(screen.getByText('R$ 1,82').tagName).toBe('STRONG');
    // a pergunta fica dentro dos custos, não em outro grupo
    expect(within(screen.getByRole('region', { name: 'Custos da operação' })).getByRole('group')).toBe(grupo);
  });

  it('"Ver meus índices técnicos" leva ao primeiro capítulo', async () => {
    render(<Painel />);
    await abrirOpcional();
    expect(screen.getByRole('link', { name: 'Ver meus índices técnicos' })).toHaveAttribute('href', '#indices');
  });

  describe('Limpar meus dados (duas etapas)', () => {
    const preenchido: EstadoPagina = {
      ufs: ['GO'],
      depreciacao: 'sim',
      calcularAuto: false,
      decisoes: {},
      valores: { 'machos.gmd': '1,6', 'extras.raio': '300' },
    };

    it('só pergunta no primeiro clique; nada é apagado e o foco vai para a opção segura', async () => {
      const ver = vi.fn();
      render(<Painel inicial={preenchido} ver={ver} />);
      await userEvent.setup().click(screen.getByRole('button', { name: 'Limpar meus dados' }));
      expect(screen.getByText(/Apagar os números e os estados/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
      expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('1,6');
      expect((ver.mock.calls.at(-1)![0] as EstadoPagina).valores).toEqual(preenchido.valores);
    });

    it('Cancelar mantém tudo e devolve o foco ao botão', async () => {
      render(<Painel inicial={preenchido} />);
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Limpar meus dados' }));
      await user.click(screen.getByRole('button', { name: 'Cancelar' }));
      expect(screen.queryByRole('button', { name: 'Sim, apagar' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Limpar meus dados' })).toHaveFocus();
      expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('1,6');
      expect(screen.getByRole('button', { name: 'Goiás (GO)' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('Esc na segunda etapa cancela, mantém os dados e devolve o foco ao botão inicial', async () => {
      const ver = vi.fn();
      render(<Painel inicial={preenchido} ver={ver} />);
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Limpar meus dados' }));
      expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('button', { name: 'Sim, apagar' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Limpar meus dados' })).toHaveFocus();
      expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('1,6');
      expect(screen.getByRole('button', { name: 'Goiás (GO)' })).toHaveAttribute('aria-pressed', 'true');
      expect((ver.mock.calls.at(-1)![0] as EstadoPagina).valores).toEqual(preenchido.valores);
    });

    it('Esc também cancela com o foco em "Sim, apagar"', async () => {
      render(<Painel inicial={preenchido} />);
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Limpar meus dados' }));
      screen.getByRole('button', { name: 'Sim, apagar' }).focus();
      await user.keyboard('{Escape}');
      expect(screen.getByRole('button', { name: 'Limpar meus dados' })).toHaveFocus();
      expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('1,6');
    });

    it('Esc na primeira etapa não faz nada', async () => {
      render(<Painel inicial={preenchido} />);
      const user = userEvent.setup();
      const botao = screen.getByRole('button', { name: 'Limpar meus dados' });
      botao.focus();
      await user.keyboard('{Escape}');
      expect(screen.queryByText(/Apagar os números e os estados/)).toBeNull();
      expect(botao).toHaveFocus();
      expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('1,6');
    });

    it('"Sim, apagar" apaga números, estados e depreciação, e o foco vai ao título do painel', async () => {
      const ver = vi.fn();
      render(<Painel inicial={preenchido} ver={ver} />);
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Limpar meus dados' }));
      await user.click(screen.getByRole('button', { name: 'Sim, apagar' }));
      expect(ver.mock.calls.at(-1)![0]).toEqual(ESTADO_INICIAL);
      expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('');
      expect(screen.getByRole('heading', { level: 2, name: 'Comece por você' })).toHaveFocus();
      expect(screen.getByRole('button', { name: 'Limpar meus dados' })).toBeInTheDocument();
      expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'true'); // a parte opcional continua aberta, agora vazia
    });

    it('depois de fechar e abrir a parte opcional, o "Limpar meus dados" ainda funciona em duas etapas', async () => {
      const ver = vi.fn();
      render(<Painel inicial={preenchido} ver={ver} />);
      const user = userEvent.setup();
      await user.click(botaoOpcional());
      await user.click(botaoOpcional());
      await user.click(screen.getByRole('button', { name: 'Limpar meus dados' }));
      expect((ver.mock.calls.at(-1)![0] as EstadoPagina).valores).toEqual(preenchido.valores);
      await user.click(screen.getByRole('button', { name: 'Sim, apagar' }));
      expect(ver.mock.calls.at(-1)![0]).toEqual(ESTADO_INICIAL);
      expect(screen.getByRole('heading', { level: 2, name: 'Comece por você' })).toHaveFocus();
    });
  });

  it('nenhum texto do painel acusa erro ou pede para "conferir"', () => {
    render(<Painel />);
    expect(document.body.textContent).not.toMatch(/confira|erro de digita|Etapa|Continuar/i);
  });
});

describe('cálculo automático opcional (caixa de seleção e valor calculado sob o campo)', () => {
  const ROTULO_CAIXA =
    'Quero que a plataforma calcule automaticamente os indicadores que forem possíveis com os dados informados.';
  const caixa = () => screen.getByRole('checkbox', { name: ROTULO_CAIXA });
  const gmdMachos = () => screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/);
  const gmdFemeas = () => screen.getByLabelText(/Ganho médio diário \(GMD\).*fêmeas/);
  const CALCULADO_GMD = 'Calculado pela plataforma: 1,59 kg/cab./dia';
  const comPesos: EstadoPagina = {
    ...ESTADO_INICIAL,
    valores: { 'machos.peso_entrada': '380', 'machos.peso_saida': '551,2', 'machos.dias_cocho': '107,9' },
  };

  it('há uma só caixa, desmarcada por padrão, com o rótulo e a ajuda exatos, acima de Machos e Fêmeas', async () => {
    render(<Painel />);
    await abrirOpcional();
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(caixa()).not.toBeChecked();
    expect(caixa().closest('label')).toHaveClass('min-h-12');
    expect(caixa()).toHaveAccessibleDescription(
      'Só calcula quando há dados suficientes e uma fórmula segura. O que você digitar nunca é apagado; só é substituído no benchmarking se você escolher usar o valor calculado. O resultado é tão exato quanto os números digitados. O resultado mostra só as casas que os números digitados sustentam e, quando fica menos exato que o relatório, vem marcado como aproximado.',
    );
    const machos = screen.getByRole('region', { name: 'Machos' });
    expect(caixa().compareDocumentPosition(machos) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(machos.contains(caixa())).toBe(false);
  });

  it('em letra grande o rótulo da caixa não passa da tela: o texto desce de linha e, em último caso, quebra a palavra', async () => {
    render(<Painel />);
    await abrirOpcional();
    const rotulo = caixa().closest('label')!;
    expect(rotulo).toHaveClass('flex-wrap');
    expect(rotulo.querySelector('span')).toHaveClass('min-w-0', 'wrap-anywhere');
  });

  it('desmarcada, nada é calculado nem mostrado, mesmo com PE, PS e dias digitados', async () => {
    render(<Painel inicial={comPesos} />);
    expect(document.body.textContent).not.toMatch(/Calculado pela plataforma/);
    expect(document.body.textContent).not.toMatch(/Digitado por você/);
    expect(gmdMachos()).toHaveValue('');
  });

  it('marcada, mostra o GMD calculado sob o campo dos machos, em texto, sem pôr nada dentro do campo', async () => {
    const ver = vi.fn();
    render(<Painel inicial={comPesos} ver={ver} />);
    await userEvent.setup().click(caixa());
    expect(caixa()).toBeChecked();
    expect(screen.getByText(CALCULADO_GMD)).toBeInTheDocument();
    expect(gmdMachos()).toHaveValue(''); // o texto do campo nunca recebe o calculado
    expect(gmdMachos()).toHaveAccessibleDescription(expect.stringContaining(CALCULADO_GMD));
    const estado = ver.mock.calls.at(-1)![0] as EstadoPagina;
    expect(estado.calcularAuto).toBe(true);
    expect(estado.valores).toEqual(comPesos.valores);
    // a conta é só dos machos: as fêmeas continuam sem nada
    expect(gmdFemeas()).toHaveAccessibleDescription(expect.not.stringContaining('Calculado pela plataforma'));
    expect(screen.getAllByText(/Calculado pela plataforma/)).toHaveLength(1);
  });

  it('o que foi digitado prevalece: digitar o GMD tira o calculado, e só os campos digitados dizem "Digitado por você"', async () => {
    render(<Painel inicial={{ ...comPesos, calcularAuto: true }} />);
    const user = userEvent.setup();
    expect(screen.getByText(CALCULADO_GMD)).toBeInTheDocument();
    await user.type(gmdMachos(), '1,7');
    expect(screen.queryByText(CALCULADO_GMD)).toBeNull();
    expect(gmdMachos()).toHaveValue('1,7');
    expect(gmdMachos()).toHaveAccessibleDescription(expect.stringContaining('Digitado por você'));
    const aviso = screen.getAllByText('Digitado por você')[0];
    expect(aviso).toHaveClass('sr-only'); // só para leitores de tela
  });

  it('campo só com espaços conta como vazio: o calculado aparece sob ele', () => {
    render(<Painel inicial={{ ...comPesos, calcularAuto: true, valores: { ...comPesos.valores, 'machos.gmd': '   ' } }} />);
    expect(screen.getByText(CALCULADO_GMD)).toBeInTheDocument();
  });

  it('apagar o peso de entrada faz o calculado sumir (sem mensagem de falta)', async () => {
    render(<Painel inicial={{ ...comPesos, calcularAuto: true }} />);
    const user = userEvent.setup();
    expect(screen.getByText(CALCULADO_GMD)).toBeInTheDocument();
    await user.clear(screen.getAllByLabelText(/Peso de entrada.*machos/)[0]);
    expect(screen.queryByText(/Calculado pela plataforma/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.body.textContent).not.toMatch(/dados insuficientes|falta|informe/i);
  });

  it('o calculado mostra só as casas que a incerteza das casas digitadas sustenta (EB de 10,4 e 1,06: ≈ 147, não 147,17), marcado como aproximado, sem repetir a fórmula', async () => {
    render(
      <Painel
        inicial={{ ...ESTADO_INICIAL, calcularAuto: true, valores: { 'machos.cms': '10,4', 'machos.gmc': '1,06' } }}
      />,
    );
    // incerteza ≈ ±1,4 kg MS/@: nem a casa do relatório (2) nem a "a mais" (3) se sustentam; sobra o inteiro, e o campo diz "aproximado" em texto
    expect(
      screen.getByText(
        'Calculado pela plataforma (aproximado): ≈ 147 kg MS/@',
      ),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/147,0|147,1/);
  });

  it('o calculado exato (pesos com casas suficientes) não leva "≈" nem "aproximado" e mantém 2 casas', async () => {
    render(<Painel inicial={{ ...comPesos, calcularAuto: true }} />);
    expect(screen.getByText(CALCULADO_GMD)).toBeInTheDocument();
    expect(screen.queryByText(/≈/)).toBeNull();
    expect(screen.queryByText(/Calculado pela plataforma \(aproximado\)/)).toBeNull();
  });

  it('a fórmula não se repete sob o valor (nem na descrição para leitor de tela): fica só na memória de cálculo', async () => {
    render(<Painel inicial={{ ...comPesos, calcularAuto: true }} />);
    const formula = 'peso de saída − peso de entrada, dividido pelos dias de cocho';
    expect(screen.getByText(CALCULADO_GMD).textContent).not.toContain('dividido');
    expect(gmdMachos()).toHaveAccessibleDescription(expect.not.stringContaining(formula));
    expect(document.body.textContent).not.toContain(formula);
    await userEvent.setup().click(screen.getByRole('button', { name: /Ver como foi calculado/ }));
    const memoria = document.querySelector('[data-memoria-calculo]')!;
    expect(memoria.textContent).toContain(formula);
    expect(memoria.textContent).toContain('Dados usados');
    expect(memoria.textContent).toContain('Calculado pela plataforma');
  });

  it('cada campo é um item de subgrade de 4 linhas (rótulo, ajuda, caixa, mensagens): as caixas da fileira ficam alinhadas e as mensagens só crescem para baixo', () => {
    render(<Painel inicial={{ ...comPesos, calcularAuto: true }} />);
    const campo = gmdMachos();
    const item = campo.closest('[data-campo-item]') as HTMLElement;
    expect(item).toHaveClass('grid', 'grid-rows-subgrid', 'row-span-4');
    // as 4 linhas têm lugar explícito, mesmo quando o campo não tem ajuda
    const linhas = Array.from(item.children).map((c) => c.className.match(/row-start-(\d)/)?.[1]);
    expect(linhas).toEqual(['1', '2', '3', '4']);
    expect(campo.closest('[class*="row-start-3"]')).not.toBeNull();
    expect(item.querySelector('[data-mensagem]')!.closest('[class*="row-start-4"]')).not.toBeNull();
    // a memória de cálculo mora na linha de baixo, junto com as mensagens
    const baixo = item.children[3] as HTMLElement;
    expect(baixo.querySelector('[data-mensagem]')).not.toBeNull();
    expect(baixo.textContent).toContain('Ver como foi calculado');
    // a grade não tem espaçamento entre linhas (o respiro entre fileiras vem da linha de baixo)
    const grade = item.parentElement as HTMLElement;
    expect(grade).toHaveClass('grid', 'gap-y-0', 'sm:grid-cols-2', 'lg:grid-cols-3');
  });

  it('campo de custos, rendimento de carcaça e fêmeas sem dados nunca mostram valor calculado', async () => {
    render(
      <Painel
        inicial={{
          ...ESTADO_INICIAL,
          calcularAuto: true,
          valores: { ...comPesos.valores, 'machos.cms': '10,4', 'machos.gmc': '1,06', 'custos.custo_nutricional': '150' },
        }}
      />,
    );
    const rc = screen.getByLabelText(/Rendimento de carcaça.*machos/);
    expect(rc).toHaveAccessibleDescription(expect.not.stringContaining('Calculado'));
    expect(screen.getByLabelText(/Custo por @ produzida/)).toHaveAccessibleDescription(expect.not.stringContaining('Calculado'));
  });

  it('"Limpar meus dados" desmarca a caixa', async () => {
    const ver = vi.fn();
    render(<Painel inicial={{ ...comPesos, calcularAuto: true }} ver={ver} />);
    const user = userEvent.setup();
    expect(caixa()).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Limpar meus dados' }));
    await user.click(screen.getByRole('button', { name: 'Sim, apagar' }));
    expect((ver.mock.calls.at(-1)![0] as EstadoPagina).calcularAuto).toBe(false);
    expect(caixa()).not.toBeChecked();
    expect(screen.queryByText(/Calculado pela plataforma/)).toBeNull();
  });

  it('a parte opcional já abre aberta se a caixa estava marcada', () => {
    render(<Painel inicial={{ ...ESTADO_INICIAL, calcularAuto: true }} />);
    expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'true');
    expect(caixa()).toBeChecked();
  });
});

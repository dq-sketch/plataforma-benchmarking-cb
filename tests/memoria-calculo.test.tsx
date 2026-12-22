import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { useReducer } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import ComeceVoce from '../src/components/ComeceVoce';
import MetodologiaCalculos from '../src/components/MetodologiaCalculos';
import { criarDecisao, resolverConferencia } from '../src/lib/decisoes';
import { ESTADO_INICIAL, reduzir, type Acao, type EstadoPagina } from '../src/state/pagina';

afterEach(cleanup);

function Painel({ inicial, ver }: { inicial: EstadoPagina; ver?: (e: EstadoPagina) => void }) {
  const [estado, despachar] = useReducer(reduzir, inicial);
  ver?.(estado);
  return <ComeceVoce estado={estado} despachar={despachar} />;
}

const digitar = (chave: string, texto: string): Acao => ({ tipo: 'definirValor', chave, texto });
const montar = (...acoes: Acao[]): EstadoPagina => acoes.reduce(reduzir, ESTADO_INICIAL);
const ligar: Acao = { tipo: 'definirCalculoAuto', ligado: true };
const pesos = [digitar('machos.peso_entrada', '380'), digitar('machos.peso_saida', '540'), digitar('machos.dias_cocho', '108')];
// Texto como lido em sequência: os elementos ficam separados por espaço.
const texto = (el: Element) => el.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const botoesMemoria = () => screen.queryAllByRole('button', { name: /Ver como foi calculado/ });
const NOTA = 'Os valores não fecham exatamente com o cálculo da plataforma. Veja como foi calculado.';

/** GMD calculado (540 − 380) ÷ 108 = 1,4815: a plataforma mostra 1,48 (a incerteza das casas digitadas sustenta duas casas). */
const gmdCom = (informado: string) => montar(ligar, ...pesos, digitar('machos.gmd', informado));
const decidir = (e: EstadoPagina, chave: string, tipo: 'usar_calculado' | 'manter'): Acao => ({
  tipo: 'decidir',
  chave,
  decisao: criarDecisao(resolverConferencia(e).divergencias.find((d) => d.chave === chave)!, tipo, e.valores),
});

describe('MemoriaCalculo: só aparece quando existe um cálculo', () => {
  it('sem a caixa de cálculo, nenhuma memória', () => {
    render(<Painel inicial={montar(...pesos, digitar('machos.gmd', '1,60'))} />);
    expect(botoesMemoria()).toHaveLength(0);
  });

  it('caixa ligada sem dados suficientes: nenhuma memória', () => {
    render(<Painel inicial={montar(ligar, digitar('machos.peso_entrada', '380'))} />);
    expect(botoesMemoria()).toHaveLength(0);
  });

  it('calculado em campo vazio: uma memória sob o GMD, fechada por padrão', () => {
    render(<Painel inicial={montar(ligar, ...pesos)} />);
    const botoes = botoesMemoria();
    expect(botoes).toHaveLength(1);
    expect(botoes[0]).toHaveAccessibleName(/Ganho médio diário \(GMD\), machos/);
    expect(botoes[0]).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById(botoes[0].getAttribute('aria-controls')!)).toHaveAttribute('hidden');
    expect(document.body.textContent).not.toMatch(/Dados usados/);
  });

  it('campo vazio calculado: mostra não informado, calculado, fórmula e dados usados, sem diferença nem decisão', async () => {
    render(<Painel inicial={montar(ligar, ...pesos)} />);
    await userEvent.setup().click(botoesMemoria()[0]);
    const regiao = document.querySelector('[data-memoria-calculo]')!;
    const t = texto(regiao);
    expect(t).toContain('Informado por você não informado');
    expect(t).toContain('Calculado pela plataforma 1,48 kg/cab./dia');
    expect(t).toContain('Fórmula peso de saída − peso de entrada, dividido pelos dias de cocho');
    expect(t).toContain('Dados usados');
    expect(t).toContain('Peso de entrada: 380 kg');
    expect(t).toContain('Peso de saída: 540 kg');
    expect(t).toContain('Dias de cocho');
    expect(t).not.toContain('Diferença');
    expect(t).not.toContain('Decisão');
    expect(botoesMemoria()[0]).toHaveAttribute('aria-expanded', 'true');
  });

  it('GMD digitado 1,60 contra 1,48 calculado: informado, calculado, fórmula, dados e diferença de 8%', async () => {
    render(<Painel inicial={gmdCom('1,60')} />);
    await userEvent.setup().click(botoesMemoria()[0]);
    const t = texto(document.querySelector('[data-memoria-calculo]')!);
    expect(t).toContain('Informado por você 1,60 kg/cab./dia');
    expect(t).toContain('Calculado pela plataforma 1,48 kg/cab./dia');
    expect(t).toContain('Fórmula (peso de saída − peso de entrada) ÷ dias de cocho');
    expect(t).toContain('Dias de cocho');
    const esperado = Math.round((1.6 / ((540 - 380) / 108) - 1) * 100); // 8
    expect(esperado).toBe(8);
    expect(t).toContain(`Diferença ${esperado}% (valor informado em relação ao calculado)`);
    expect(t).not.toContain('Decisão');
    expect(screen.queryByRole('button', { name: 'Voltar ao valor informado' })).toBeNull();
  });

  it('diferença abaixo do calculado leva o sinal de menos U+2212', async () => {
    render(<Painel inicial={gmdCom('1,35')} />);
    await userEvent.setup().click(botoesMemoria()[0]);
    expect(texto(document.querySelector('[data-memoria-calculo]')!)).toContain('Diferença \u22129% ');
  });

  it('valores que fecham (silêncio) também têm memória, sem nota discreta', () => {
    render(<Painel inicial={gmdCom('1,48')} />);
    expect(botoesMemoria()).toHaveLength(1);
    expect(document.body.textContent).not.toContain(NOTA);
  });

  it('campo vazio de outro indicador e custos não ganham memória', () => {
    render(<Painel inicial={gmdCom('1,60')} />);
    expect(botoesMemoria()).toHaveLength(1);
  });

  it('o cálculo vale por sexo: fêmeas com dados próprios têm a sua memória, machos não são misturados', () => {
    render(
      <Painel
        inicial={montar(ligar, digitar('femeas.peso_entrada', '300'), digitar('femeas.peso_saida', '420'), digitar('femeas.dias_cocho', '100'))}
      />,
    );
    const botoes = botoesMemoria();
    expect(botoes).toHaveLength(1);
    expect(botoes[0]).toHaveAccessibleName(/fêmeas/);
  });
});

describe('nota discreta (gravidade discreta)', () => {
  it('uma linha sob o campo, sem pop-up e sem acusar erro', () => {
    render(<Painel inicial={gmdCom('1,51')} />);
    const nota = screen.getByText(NOTA);
    expect(nota.tagName).toBe('P');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.textContent).not.toMatch(/erro|errad|Confira o valor/i);
  });

  it('diferença relevante (acima de 2%) não mostra a nota, só a memória', () => {
    render(<Painel inicial={gmdCom('1,60')} />);
    expect(screen.queryByText(NOTA)).toBeNull();
    expect(botoesMemoria()).toHaveLength(1);
  });
});

describe('decisão do produtor na memória', () => {
  it('manter: mostra a decisão e não oferece voltar', async () => {
    const base = gmdCom('1,60');
    render(<Painel inicial={reduzir(base, decidir(base, 'machos.gmd', 'manter'))} />);
    await userEvent.setup().click(botoesMemoria()[0]);
    const t = texto(document.querySelector('[data-memoria-calculo]')!);
    expect(t).toContain('Decisão Você escolheu manter o valor informado');
    expect(screen.queryByRole('button', { name: 'Voltar ao valor informado' })).toBeNull();
  });

  it('usar o calculado: o campo diz "calculado, aceito por você" e o botão volta ao informado sem perder o digitado', async () => {
    const base = gmdCom('1,60');
    let ultimo: EstadoPagina = base;
    render(<Painel inicial={reduzir(base, decidir(base, 'machos.gmd', 'usar_calculado'))} ver={(e) => (ultimo = e)} />);
    expect(document.body.textContent).toContain('Valor em uso: calculado, aceito por você: 1,48 kg/cab./dia');
    const campo = screen.getByRole('textbox', { name: /Ganho médio diário \(GMD\).*machos/ });
    expect(campo).toHaveValue('1,60');
    const usuario = userEvent.setup();
    await usuario.click(botoesMemoria()[0]);
    const t = texto(document.querySelector('[data-memoria-calculo]')!);
    expect(t).toContain('Decisão Você escolheu usar o valor calculado');
    const voltar = screen.getByRole('button', { name: 'Voltar ao valor informado' });
    expect(voltar).toHaveClass('min-h-12');
    await usuario.click(voltar);
    expect(ultimo.decisoes).toEqual({});
    expect(ultimo.valores['machos.gmd']).toBe('1,60');
    expect(document.body.textContent).not.toContain('calculado, aceito por você');
    expect(screen.queryByRole('button', { name: 'Voltar ao valor informado' })).toBeNull();
  });

  it('o aceito entra como dado usado do CA com o rótulo próprio', async () => {
    const base = montar(ligar, ...pesos, digitar('machos.gmd', '1,60'), digitar('machos.cms', '10,4'), digitar('machos.ca', '7,2'));
    const e = reduzir(base, decidir(base, 'machos.gmd', 'usar_calculado'));
    render(<Painel inicial={e} />);
    const botaoCa = botoesMemoria().find((b) => /Conversão alimentar/.test(b.textContent ?? ''))!;
    await userEvent.setup().click(botaoCa);
    expect(texto(document.getElementById(botaoCa.getAttribute('aria-controls')!)!)).toContain('(calculado, aceito por você)');
  });
});

describe('MemoriaCalculo: dados usados nunca têm mais casas do que a incerteza sustenta', () => {
  it('GMD aceito com 1 casa sustentada aparece como 5,3 nos dados do CA (não 5,30)', async () => {
    const base = montar(
      ligar,
      digitar('machos.peso_entrada', '380'),
      digitar('machos.peso_saida', '540'),
      digitar('machos.dias_cocho', '30'),
      digitar('machos.gmd', '5,6'),
      digitar('machos.cms', '10,4'),
      digitar('machos.ca', '7,2'),
    );
    const div = resolverConferencia(base).divergencias.find((d) => d.chave === 'machos.gmd')!;
    expect(div.casasExibicao).toBe(1);
    const e = reduzir(base, decidir(base, 'machos.gmd', 'usar_calculado'));
    render(<Painel inicial={e} />);
    const botaoCa = botoesMemoria().find((b) => /Conversão alimentar/.test(b.textContent ?? ''))!;
    await userEvent.setup().click(botaoCa);
    const t = texto(document.getElementById(botaoCa.getAttribute('aria-controls')!)!);
    expect(t).toContain('Ganho médio diário (GMD): 5,3 kg/cab./dia (calculado, aceito por você)');
    expect(t).not.toContain('5,30');
  });
});

describe('MemoriaCalculo: acessibilidade e estilo', () => {
  it('botão com aria-expanded e aria-controls apontando para a região; alvo de toque de 48 px', async () => {
    render(<Painel inicial={gmdCom('1,60')} />);
    const b = botoesMemoria()[0];
    expect(b).toHaveClass('min-h-12');
    expect(b).toHaveAttribute('aria-expanded', 'false');
    const regiao = document.getElementById(b.getAttribute('aria-controls')!)!;
    expect(regiao).toBeTruthy();
    await userEvent.setup().click(b);
    expect(b).toHaveAttribute('aria-expanded', 'true');
    expect(regiao).not.toHaveAttribute('hidden');
    expect(within(regiao).getAllByRole('term').length).toBeGreaterThanOrEqual(4);
  });

  it('o código não tem hex, px arbitrário, fonte nem font-semibold', () => {
    for (const arquivo of ['MemoriaCalculo', 'MetodologiaCalculos']) {
      const fonte = readFileSync(`src/components/${arquivo}.tsx`, 'utf8');
      expect(fonte).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(fonte).not.toMatch(/\[\d+(\.\d+)?px\]|\bpx\b/);
      expect(fonte).not.toMatch(/font-semibold|font-family|Montserrat|Barlow|Anton/);
      expect(fonte).not.toMatch(/dangerouslySetInnerHTML|innerHTML/);
    }
  });
});

describe('MetodologiaCalculos: "Como a plataforma calcula"', () => {
  it('fechada por padrão, com aria-expanded e aria-controls', () => {
    render(<MetodologiaCalculos />);
    const b = screen.getByRole('button', { name: /Como a plataforma calcula/ });
    expect(b).toHaveAttribute('aria-expanded', 'false');
    expect(b).toHaveClass('min-h-12');
    expect(document.getElementById(b.getAttribute('aria-controls')!)).toHaveAttribute('hidden');
    expect(document.body.textContent).not.toContain('15 kg');
  });

  it('aberta: dez fórmulas, arroba de 15 kg, o que não é calculado, aproximado, precisão e tolerâncias', async () => {
    render(<MetodologiaCalculos />);
    await userEvent.setup().click(screen.getByRole('button', { name: /Como a plataforma calcula/ }));
    const raiz = document.querySelector('[data-metodologia-calculos]')!;
    const t = texto(raiz);
    expect(raiz.querySelectorAll('ul')[0].querySelectorAll('li')).toHaveLength(10);
    expect(t).toContain('A arroba usada é de 15 kg de carcaça');
    // Cadeias: um cálculo pode usar outro já calculado; o digitado nunca é apagado, só substituído se o produtor escolher.
    expect(t).toContain('os que a própria plataforma já calculou');
    expect(t).toContain('nunca é apagado; só é substituído no benchmarking se você escolher usar o valor calculado');
    expect(t).not.toContain('todos os números da fórmula foram digitados');
    // O 2% é um parâmetro da plataforma, não um fato sobre pesagem.
    expect(t).toContain('adotado pela plataforma para avisar');
    expect(t).toContain('costumam vir de pesagem, período de apuração e arredondamentos');
    expect(t).not.toContain('variação normal');
    expect(t).toContain('× 15 kg por arroba');
    for (const nao of ['Ganho de carcaça (GMC) a partir dos pesos', 'Rendimento de carcaça', 'Custos (nutricional, operacional e diária)', 'Custo por @ produzida']) {
      expect(t).toContain(nao);
    }
    expect(t).toContain('o relatório não publica');
    // Custos: só a soma dos dois informados é feita (Diária total sugerida), com a ressalva factual do relatório.
    expect(t).toContain('A única conta com custos é a soma dos dois que você informou');
    expect(t).toContain('diária total sugerida = custo nutricional + custo operacional');
    expect(t).toContain('mesma unidade (R$/cab./dia, com duas casas)');
    expect(t).toContain('não preenche nem altera o campo “Diária” que você digitou');
    expect(t).toContain('R$ 14,67, Figura 60');
    expect(t).toContain('R$ 14,44, Tabela 29');
    expect(t).toContain('É uma sugestão, não substitui a diária que a sua propriedade declara');
    expect(t).toContain('“aproximado”');
    expect(t).toContain('meia unidade da última casa');
    expect(t).toContain('não mostra mais casas do que os números digitados permitem');
    expect(t).toContain('nenhum aviso');
    expect(t).toContain('nota discreta');
    expect(t).toContain('acima de 2%');
    expect(t).not.toMatch(/uma casa a mais|GCM|erro de digita|Confira o valor/);
  });

  it('dentro do painel, junto da caixa de cálculo', () => {
    render(<Painel inicial={montar(ligar)} />);
    const caixa = screen.getByRole('checkbox', { name: /Quero que a plataforma calcule/ });
    const metodologia = screen.getByRole('button', { name: /Como a plataforma calcula/ });
    expect(caixa.compareDocumentPosition(metodologia) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const machos = screen.getByRole('heading', { name: 'Machos' });
    expect(metodologia.compareDocumentPosition(machos) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

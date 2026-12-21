import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App';
import { divergenciasPendentes } from '../src/lib/decisoes';
import { CHAVE_ARMAZENAMENTO, ESTADO_INICIAL, type EstadoPagina } from '../src/state/pagina';

const TITULO = 'Encontramos possíveis divergências nos dados informados';
const NADA = 'Nenhuma divergência relevante encontrada';

const PESOS_MACHOS = { 'machos.peso_entrada': '380', 'machos.peso_saida': '540', 'machos.dias_cocho': '108' };
const PESOS_FEMEAS = { 'femeas.peso_entrada': '330', 'femeas.peso_saida': '460', 'femeas.dias_cocho': '100' };
/** Três divergências relevantes: GMD de machos (1,60 contra 1,48), CA de machos (7,2 contra 6,5) e GMD de fêmeas (1,5 contra 1,3). */
const TRES = {
  ...PESOS_MACHOS,
  ...PESOS_FEMEAS,
  'machos.gmd': '1,60',
  'machos.cms': '10,4',
  'machos.ca': '7,2',
  'femeas.gmd': '1,5',
};
/** Só uma: GMD de fêmeas (1,5 contra 1,3). */
const UMA = { ...PESOS_FEMEAS, 'femeas.gmd': '1,5' };
/** GMD de fêmeas 1,31 contra 1,30: diferença pequena (nota discreta), nunca aviso. */
const DISCRETA = { ...PESOS_FEMEAS, 'femeas.gmd': '1,31' };
/** GMD de fêmeas 1,3 contra 1,30: fecha. */
const FECHA = { ...PESOS_FEMEAS, 'femeas.gmd': '1,3' };

function guardar(valores: Record<string, string>, extra: Partial<EstadoPagina> = {}): EstadoPagina {
  const estado: EstadoPagina = { ...ESTADO_INICIAL, calcularAuto: true, valores, ...extra };
  window.sessionStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(estado));
  return estado;
}
const guardado = (): EstadoPagina => JSON.parse(window.sessionStorage.getItem(CHAVE_ARMAZENAMENTO) ?? 'null');
const dialogo = () => screen.queryByRole('dialog');
const emDialogo = () => within(screen.getByRole('dialog'));
const conferir = () => screen.getByRole('button', { name: 'Conferir meus números' });
const campo = (re: RegExp) => screen.getByRole('textbox', { name: re });
const bloco = (chave: string) => document.querySelector<HTMLElement>(`[data-divergencia="${chave}"]`)!;
// Texto como lido em sequência: os elementos ficam separados por espaço.
const texto = (el: Element) => el.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

beforeEach(() => window.sessionStorage.clear());
afterEach(cleanup);

describe('aviso consolidado: quando abre', () => {
  it('(a) três divergências relevantes: UM diálogo com os três blocos, título e texto exatos', async () => {
    guardar(TRES);
    render(<App />);
    expect(dialogo()).toBeNull();
    await userEvent.setup().click(conferir());
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    const d = screen.getByRole('dialog');
    expect(d).toHaveAttribute('aria-modal', 'true');
    expect(d).toHaveAccessibleName(TITULO);
    expect(d).toHaveAccessibleDescription(
      'Os valores abaixo não fecham com o cálculo realizado pela plataforma. Isso pode vir de critérios de pesagem, período de apuração ou arredondamentos. Confira as informações utilizadas e decida o que fazer com cada indicador.',
    );
    const blocos = d.querySelectorAll('[data-divergencia]');
    expect([...blocos].map((b) => b.getAttribute('data-divergencia'))).toEqual(['machos.gmd', 'machos.ca', 'femeas.gmd']);
    expect(within(bloco('machos.gmd')).getByRole('heading', { name: /Ganho médio diário \(GMD\).*Machos/ })).toBeInTheDocument();
    expect(within(bloco('femeas.gmd')).getByRole('heading', { name: /Ganho médio diário \(GMD\).*Fêmeas/ })).toBeInTheDocument();
    // tabela: informado, calculado (aproximado, casas sustentadas) e diferença (inteiro)
    const t = texto(bloco('machos.gmd'));
    expect(t).toContain('Informado por você 1,60 kg/cab./dia');
    expect(t).toContain('Calculado pela plataforma 1,48 kg/cab./dia');
    expect(t).toContain('Diferença 8% (valor informado em relação ao calculado)');
    // três botões por bloco e quatro ações no rodapé
    for (const chave of ['machos.gmd', 'machos.ca', 'femeas.gmd']) {
      const b = within(bloco(chave));
      for (const nome of ['Revisar os dados', 'Usar o valor calculado', 'Manter o valor informado']) {
        expect(b.getByRole('button', { name: nome })).toHaveClass('min-h-12');
      }
      expect(b.getByRole('button', { name: /Ver como foi calculado/ })).toBeInTheDocument(); // memória de cálculo expansível
    }
    for (const nome of ['Revisar todos', 'Utilizar todos os calculados', 'Manter todos os informados', 'Decidir depois']) {
      expect(emDialogo().getByRole('button', { name: nome })).toHaveClass('min-h-12');
    }
  });

  it('diferença abaixo do calculado leva o sinal de menos U+2212', async () => {
    guardar({ ...PESOS_FEMEAS, 'femeas.gmd': '1,2' });
    render(<App />);
    await userEvent.setup().click(conferir());
    expect(texto(bloco('femeas.gmd'))).toContain('Diferença \u22128% (valor informado em relação ao calculado)');
  });

  it('(b) sem divergência relevante o diálogo não abre; "Conferir" diz em região viva discreta que nada foi encontrado', async () => {
    guardar(FECHA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    expect(dialogo()).toBeNull();
    expect(screen.getByText(NADA).closest('[role="status"]')).not.toBeNull();
  });

  it('(b) diferença só discreta também não abre o aviso', async () => {
    guardar(DISCRETA);
    render(<App />);
    await userEvent.setup().click(conferir());
    expect(dialogo()).toBeNull();
    expect(screen.getByText(NADA)).toBeInTheDocument();
  });

  it('a nota "nenhuma divergência" some quando algo muda na página', async () => {
    guardar(FECHA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    expect(screen.getByText(NADA)).toBeInTheDocument();
    await usuario.type(campo(/Consumo de matéria seca.*machos/), '10');
    expect(screen.queryByText(NADA)).toBeNull();
  });

  it('"Conferir meus números" só existe com a caixa ligada e algum campo preenchido', () => {
    guardar({});
    render(<App />);
    expect(screen.queryByRole('button', { name: 'Conferir meus números' })).toBeNull();
    cleanup();
    guardar(TRES, { calcularAuto: false });
    render(<App />);
    expect(screen.queryByRole('button', { name: 'Conferir meus números' })).toBeNull();
  });

  it('com a caixa desligada nada é conferido: "Ver meus índices técnicos" segue direto, sem diálogo (Ruling 7)', async () => {
    guardar(TRES, { calcularAuto: false });
    render(<App />);
    await userEvent.setup().click(screen.getByRole('link', { name: 'Ver meus índices técnicos' }));
    expect(dialogo()).toBeNull();
    expect(window.location.hash).toBe('#indices');
  });

  it('nunca confere a cada tecla: digitar um número que cria divergência não abre nada', async () => {
    guardar({ ...PESOS_FEMEAS });
    render(<App />);
    await userEvent.setup().type(campo(/Ganho médio diário \(GMD\).*fêmeas/), '1,9');
    expect(dialogo()).toBeNull();
  });
});

describe('aviso consolidado: gatilho "Ver meus índices técnicos"', () => {
  beforeEach(() => {
    window.location.hash = '';
  });

  it('com pendências abre o aviso e NÃO navega; ao fechar ("Decidir depois") segue para o destino', async () => {
    guardar(UMA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('link', { name: 'Ver meus índices técnicos' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(window.location.hash).toBe('');
    await usuario.click(emDialogo().getByRole('button', { name: 'Decidir depois' }));
    expect(dialogo()).toBeNull();
    await waitFor(() => expect(window.location.hash).toBe('#indices'));
    // nada foi decidido
    expect(guardado().decisoes).toEqual({});
  });

  it('sem pendências segue direto', async () => {
    guardar(FECHA);
    render(<App />);
    await userEvent.setup().click(screen.getByRole('link', { name: 'Ver meus índices técnicos' }));
    expect(dialogo()).toBeNull();
    expect(window.location.hash).toBe('#indices');
  });

  it('"Revisar" cancela a ida ao capítulo; manter e depois ir de novo segue direto', async () => {
    guardar(UMA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('link', { name: 'Ver meus índices técnicos' }));
    await usuario.click(emDialogo().getByRole('button', { name: 'Manter todos os informados' }));
    await waitFor(() => expect(window.location.hash).toBe('#indices'));
    window.location.hash = '';
    await usuario.click(screen.getByRole('link', { name: 'Ver meus índices técnicos' }));
    expect(dialogo()).toBeNull();
    expect(window.location.hash).toBe('#indices');
  });
});

describe('aviso consolidado: decisões', () => {
  it('(c) decidir um item individualmente não afeta os outros; a escolha aparece em texto no bloco', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(within(bloco('femeas.gmd')).getByRole('button', { name: 'Manter o valor informado' }));
    expect(Object.keys(guardado().decisoes)).toEqual(['femeas.gmd']);
    expect(guardado().decisoes['femeas.gmd'].decisao).toBe('manter');
    expect(texto(bloco('femeas.gmd'))).toContain('Você escolheu manter o valor informado.');
    expect(texto(bloco('machos.gmd'))).not.toContain('Você escolheu');
    expect(texto(bloco('machos.ca'))).not.toContain('Você escolheu');
    // o diálogo continua aberto, com os três blocos
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('dialog').querySelectorAll('[data-divergencia]')).toHaveLength(3);
    // o texto digitado nunca é tocado
    expect(guardado().valores['femeas.gmd']).toBe('1,5');
  });

  it('usar o valor calculado em um item: decisão guardada, texto digitado intacto', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(within(bloco('femeas.gmd')).getByRole('button', { name: 'Usar o valor calculado' }));
    const d = guardado().decisoes['femeas.gmd'];
    expect(d.decisao).toBe('usar_calculado');
    expect(d.original).toBe('1,5');
    expect(guardado().valores['femeas.gmd']).toBe('1,5');
    expect(texto(bloco('femeas.gmd'))).toContain('Você escolheu usar o valor calculado.');
  });

  it('(d) "Utilizar todos os calculados" vale para todas as pendentes, fecha, e a próxima conferência não reabre', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(emDialogo().getByRole('button', { name: 'Utilizar todos os calculados' }));
    expect(dialogo()).toBeNull();
    const e = guardado();
    expect(Object.keys(e.decisoes).sort()).toEqual(['femeas.gmd', 'machos.ca', 'machos.gmd']);
    for (const dec of Object.values(e.decisoes)) expect(dec.decisao).toBe('usar_calculado');
    expect(e.valores['machos.gmd']).toBe('1,60'); // o digitado continua guardado
    expect(divergenciasPendentes(e)).toEqual([]);
    await waitFor(() => expect(conferir()).toHaveFocus());
    await usuario.click(conferir());
    expect(dialogo()).toBeNull();
    expect(screen.getByText(NADA)).toBeInTheDocument();
  });

  it('(d) "Manter todos os informados" vale para todas as pendentes e fecha', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(emDialogo().getByRole('button', { name: 'Manter todos os informados' }));
    expect(dialogo()).toBeNull();
    const e = guardado();
    expect(Object.keys(e.decisoes).sort()).toEqual(['femeas.gmd', 'machos.ca', 'machos.gmd']);
    for (const dec of Object.values(e.decisoes)) expect(dec.decisao).toBe('manter');
    await usuario.click(conferir());
    expect(dialogo()).toBeNull();
  });

  it('(d) as ações gerais valem só para as pendentes: o que já foi decidido no diálogo continua como estava', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(within(bloco('femeas.gmd')).getByRole('button', { name: 'Usar o valor calculado' }));
    await usuario.click(emDialogo().getByRole('button', { name: 'Manter todos os informados' }));
    const e = guardado();
    expect(e.decisoes['femeas.gmd'].decisao).toBe('usar_calculado');
    expect(e.decisoes['machos.gmd'].decisao).toBe('manter');
    expect(e.decisoes['machos.ca'].decisao).toBe('manter');
  });

  it('com tudo decidido dentro do diálogo, as ações gerais ficam inativas e o botão passa a "Fechar"', async () => {
    guardar(UMA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(within(bloco('femeas.gmd')).getByRole('button', { name: 'Manter o valor informado' }));
    expect(emDialogo().getByRole('button', { name: 'Utilizar todos os calculados' })).toBeDisabled();
    expect(emDialogo().queryByRole('button', { name: 'Decidir depois' })).toBeNull();
    await usuario.click(emDialogo().getByRole('button', { name: 'Fechar' }));
    expect(dialogo()).toBeNull();
  });

  it('"Decidir depois" fecha sem decidir nada e o aviso volta na próxima conferência', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(emDialogo().getByRole('button', { name: 'Decidir depois' }));
    expect(dialogo()).toBeNull();
    expect(guardado().decisoes).toEqual({});
    await usuario.click(conferir());
    expect(screen.getByRole('dialog').querySelectorAll('[data-divergencia]')).toHaveLength(3);
  });

  it('(f) "manter" não reabre com os mesmos dados, mas reabre se um dado da fórmula mudar', async () => {
    guardar(UMA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(emDialogo().getByRole('button', { name: 'Manter todos os informados' }));
    await usuario.click(conferir());
    expect(dialogo()).toBeNull();
    // um dado da fórmula muda (dias de cocho 100 → 80: GMD calculado 1,63; o informado 1,5 continua fora)
    const dias = campo(/Dias de cocho.*fêmeas/);
    await usuario.clear(dias);
    await usuario.type(dias, '80');
    expect(dialogo()).toBeNull(); // nunca a cada tecla
    await usuario.click(conferir());
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('dialog').querySelectorAll('[data-divergencia]')).toHaveLength(1);
  });
});

describe('aviso consolidado: revisar os dados', () => {
  it('(e) "Revisar os dados" fecha, leva o foco ao primeiro campo da fórmula e marca em texto os campos usados', async () => {
    guardar(UMA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(within(bloco('femeas.gmd')).getByRole('button', { name: 'Revisar os dados' }));
    expect(dialogo()).toBeNull();
    await waitFor(() => expect(campo(/Peso de entrada.*fêmeas/)).toHaveFocus());
    const marcados = [...document.querySelectorAll('[data-confira]')];
    expect(marcados.map((m) => texto(m))).toEqual(['Confira este campo', 'Confira este campo', 'Confira este campo', 'Confira este campo']);
    for (const re of [/Peso de entrada.*fêmeas/, /Peso de saída.*fêmeas/, /Dias de cocho.*fêmeas/, /Ganho médio diário \(GMD\).*fêmeas/]) {
      expect(campo(re)).toHaveAccessibleDescription(/Confira este campo/);
    }
    expect(campo(/Consumo de matéria seca.*machos/)).not.toHaveAccessibleDescription(/Confira este campo/);
    expect(screen.getByText('Depois de revisar, toque em Conferir meus números.')).toBeInTheDocument();
    expect(guardado().decisoes).toEqual({});
  });

  it('(e) revisar → corrigir → conferir de novo: o diálogo some e a nota diz que nada sobrou', async () => {
    guardar(UMA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(emDialogo().getByRole('button', { name: 'Revisar todos' }));
    expect(dialogo()).toBeNull();
    const gmd = campo(/Ganho médio diário \(GMD\).*fêmeas/);
    await usuario.clear(gmd);
    await usuario.type(gmd, '1,3');
    await usuario.click(conferir());
    expect(dialogo()).toBeNull();
    expect(screen.queryByText('Depois de revisar, toque em Conferir meus números.')).toBeNull();
    expect(document.querySelector('[data-confira]')).toBeNull();
    expect(screen.getByText(NADA)).toBeInTheDocument();
  });

  it('(e) "Revisar todos" marca os campos de todas as divergências e, ao conferir de novo, volta só com as que restarem', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(emDialogo().getByRole('button', { name: 'Revisar todos' }));
    await waitFor(() => expect(campo(/Peso de entrada.*machos/)).toHaveFocus());
    expect(campo(/Consumo de matéria seca.*machos/)).toHaveAccessibleDescription(/Confira este campo/);
    expect(campo(/Conversão alimentar.*machos/)).toHaveAccessibleDescription(/Confira este campo/);
    expect(campo(/Peso de entrada.*fêmeas/)).toHaveAccessibleDescription(/Confira este campo/);
    // corrige só o GMD das fêmeas
    const gmd = campo(/Ganho médio diário \(GMD\).*fêmeas/);
    await usuario.clear(gmd);
    await usuario.type(gmd, '1,3');
    await usuario.click(conferir());
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect([...screen.getByRole('dialog').querySelectorAll('[data-divergencia]')].map((b) => b.getAttribute('data-divergencia'))).toEqual([
      'machos.gmd',
      'machos.ca',
    ]);
    // as marcas foram limpas pela nova conferência
    expect(document.querySelector('[data-confira]')).toBeNull();
  });
});

describe('aviso consolidado: foco, teclado e linguagem', () => {
  it('(g) o foco entra no diálogo, fica preso (Tab e Shift+Tab dão a volta) e Esc fecha sem decidir devolvendo o foco ao botão de origem', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    const gatilho = conferir();
    await usuario.click(gatilho);
    const d = screen.getByRole('dialog');
    await waitFor(() => expect(d.contains(document.activeElement)).toBe(true));
    for (let i = 0; i < 40; i++) {
      await usuario.tab();
      expect(d.contains(document.activeElement)).toBe(true);
    }
    for (let i = 0; i < 40; i++) {
      await usuario.tab({ shift: true });
      expect(d.contains(document.activeElement)).toBe(true);
    }
    // do último ao primeiro e de volta
    emDialogo().getByRole('button', { name: 'Decidir depois' }).focus();
    await usuario.tab();
    expect(document.activeElement).toBe(d.querySelector('button'));
    await usuario.tab({ shift: true });
    expect(document.activeElement).toBe(emDialogo().getByRole('button', { name: 'Decidir depois' }));
    await usuario.keyboard('{Escape}');
    expect(dialogo()).toBeNull();
    expect(guardado().decisoes).toEqual({});
    await waitFor(() => expect(gatilho).toHaveFocus());
  });

  it('(g) o foco volta também ao link "Ver meus índices técnicos" depois de Esc', async () => {
    guardar(UMA);
    window.location.hash = '';
    render(<App />);
    const usuario = userEvent.setup();
    const link = screen.getByRole('link', { name: 'Ver meus índices técnicos' });
    await usuario.click(link);
    await usuario.keyboard('{Escape}');
    expect(dialogo()).toBeNull();
    await waitFor(() => expect(link).toHaveFocus());
  });

  it('(h) corpo com rolagem própria e rodapé fora dele, sempre visível; altura limitada à janela (regras no CSS real)', async () => {
    guardar(TRES);
    render(<App />);
    await userEvent.setup().click(conferir());
    const d = screen.getByRole('dialog');
    const corpo = d.querySelector('.aviso-corpo')!;
    const rodape = d.querySelector('.aviso-rodape')!;
    expect(corpo).not.toBeNull();
    expect(corpo.contains(rodape)).toBe(false);
    expect(rodape.contains(emDialogo().getByRole('button', { name: 'Revisar todos' }))).toBe(true);
    expect(corpo.contains(bloco('machos.gmd'))).toBe(true);
    const css = readFileSync('src/index.css', 'utf8');
    const regra = (seletor: string) => css.match(new RegExp(`\\.${seletor}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
    expect(regra('aviso-corpo')).toMatch(/overflow-y:\s*auto/);
    expect(regra('aviso-corpo')).toMatch(/min-height:\s*0/);
    expect(regra('aviso-janela')).toMatch(/max-height:\s*calc\(100dvh/);
    expect(regra('aviso-janela')).toMatch(/flex-direction:\s*column/);
    expect(regra('aviso-rodape')).toMatch(/flex:\s*none/);
    expect(regra('aviso-fundo')).toMatch(/position:\s*fixed/);
    // sem cor, hex nem tamanho solto no componente (tests/tema.test.ts confere o resto)
    expect(document.documentElement.classList.contains('aviso-aberto')).toBe(true);
  });

  it('a página atrás deixa de rolar enquanto o aviso está aberto e volta ao fechar', async () => {
    guardar(UMA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    expect(document.documentElement.classList.contains('aviso-aberto')).toBe(true);
    await usuario.keyboard('{Escape}');
    expect(document.documentElement.classList.contains('aviso-aberto')).toBe(false);
  });

  it('(i) nenhum texto do diálogo acusa erro', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    for (const b of screen.getAllByRole('button', { name: /Ver como foi calculado/ })) {
      if (b.closest('[role="dialog"]')) await usuario.click(b);
    }
    await usuario.click(within(bloco('femeas.gmd')).getByRole('button', { name: 'Usar o valor calculado' }));
    const t = texto(screen.getByRole('dialog'));
    expect(t).not.toMatch(/incorret|errad|erro|Confira o valor|GCM/i);
    expect(t).toContain('possíveis divergências');
  });

  it('a memória de cálculo aparece dentro de cada bloco, sem duplicar a lógica', async () => {
    guardar(UMA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(within(bloco('femeas.gmd')).getByRole('button', { name: /Ver como foi calculado/ }));
    const t = texto(bloco('femeas.gmd').querySelector('[data-memoria-calculo]')!);
    expect(t).toContain('Fórmula (peso de saída − peso de entrada) ÷ dias de cocho');
    expect(t).toContain('Dados usados');
  });
});

describe('aviso consolidado: teclado depois de clicar em área não focável (fix I1)', () => {
  it('clicar em texto do diálogo e apertar Esc fecha sem decidir e devolve o foco ao gatilho', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    const gatilho = conferir();
    await usuario.click(gatilho);
    await usuario.click(screen.getByText(/Os valores abaixo não fecham/));
    expect(document.activeElement).toBe(document.body);
    await usuario.keyboard('{Escape}');
    expect(dialogo()).toBeNull();
    expect(guardado().decisoes).toEqual({});
    await waitFor(() => expect(gatilho).toHaveFocus());
  });

  it('clicar em texto e apertar Tab leva ao primeiro item da janela; Shift+Tab, ao último; nunca sai', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    const d = screen.getByRole('dialog');
    await usuario.click(screen.getByText(/Os valores abaixo não fecham/));
    expect(document.activeElement).toBe(document.body);
    await usuario.tab();
    expect(document.activeElement).toBe(d.querySelector('button'));
    await usuario.click(screen.getByText(/Os valores abaixo não fecham/));
    await usuario.tab({ shift: true });
    expect(document.activeElement).toBe(emDialogo().getByRole('button', { name: 'Decidir depois' }));
    for (let i = 0; i < 30; i++) {
      await usuario.click(screen.getByText(/Os valores abaixo não fecham/));
      await usuario.tab();
      expect(d.contains(document.activeElement)).toBe(true);
    }
  });

  it('depois que o aviso fecha, Esc e Tab voltam ao comportamento normal da página', async () => {
    guardar(UMA);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.keyboard('{Escape}');
    expect(dialogo()).toBeNull();
    await usuario.tab();
    expect(document.activeElement).not.toBe(document.body);
  });
});

describe('aviso consolidado: cadeia GMD → CA visível em texto (Ruling 15)', () => {
  const NOTA_CADEIA = 'Este cálculo muda se você usar o valor calculado do GMD.';
  const NOTA_GERAL = 'Ao utilizar todos, cada cálculo considera os valores calculados já aceitos acima.';

  it('a nota aparece só no bloco do CA cujo GMD também está pendente, e a linha geral junto às ações gerais', async () => {
    guardar(TRES);
    render(<App />);
    await userEvent.setup().click(conferir());
    expect(texto(bloco('machos.ca'))).toContain(NOTA_CADEIA);
    expect(texto(bloco('machos.gmd'))).not.toContain(NOTA_CADEIA);
    expect(texto(bloco('femeas.gmd'))).not.toContain(NOTA_CADEIA);
    // junto às ações gerais: no fim do corpo, logo acima do rodapé (que só tem os botões, para nunca sair da tela)
    const nota = screen.getByText(NOTA_GERAL);
    expect(document.querySelector('.aviso-corpo')!.contains(nota)).toBe(true);
    expect(nota.closest('[role="dialog"]')!.querySelector('.aviso-corpo')!.lastElementChild).toBe(nota);
  });

  it('sem GMD pendente junto, nenhuma das duas notas aparece', async () => {
    guardar(UMA);
    render(<App />);
    await userEvent.setup().click(conferir());
    expect(document.body.textContent).not.toContain(NOTA_CADEIA);
    expect(document.body.textContent).not.toContain(NOTA_GERAL);
  });

  it('decidir o GMD antes: a nota some e o bloco do CA mostra o cálculo sobre o GMD calculado', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    expect(texto(bloco('machos.ca'))).toContain('Calculado pela plataforma ≈ 6,5 kg MS/kg PV');
    await usuario.click(within(bloco('machos.gmd')).getByRole('button', { name: 'Usar o valor calculado' }));
    expect(texto(bloco('machos.ca'))).not.toContain(NOTA_CADEIA);
    expect(texto(bloco('machos.ca'))).toMatch(/Calculado pela plataforma ≈ 7,0 kg MS\/kg PV/);
  });

  it('"Utilizar todos os calculados" grava o CA sobre o GMD aceito (≈ 7,0, não 6,5) e o aviso não reabre', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(emDialogo().getByRole('button', { name: 'Utilizar todos os calculados' }));
    const e = guardado();
    expect(e.decisoes['machos.gmd'].calculado).toBeCloseTo(1.48, 2);
    expect(e.decisoes['machos.ca'].calculado).toBeGreaterThan(6.95);
    expect(e.decisoes['machos.ca'].calculado).toBeLessThan(7.1);
    expect(divergenciasPendentes(e)).toEqual([]);
    await usuario.click(conferir());
    expect(dialogo()).toBeNull();
  });

  it('"Manter todos os informados" não é afetado: o CA fica com o cálculo sobre o GMD informado', async () => {
    guardar(TRES);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(emDialogo().getByRole('button', { name: 'Manter todos os informados' }));
    const e = guardado();
    expect(e.decisoes['machos.ca'].decisao).toBe('manter');
    expect(e.decisoes['machos.ca'].calculado).toBeGreaterThan(6.4);
    expect(e.decisoes['machos.ca'].calculado).toBeLessThan(6.6);
    expect(divergenciasPendentes(e)).toEqual([]);
  });
});

describe('aviso consolidado: divergência que nasce de uma decisão entra no mesmo aviso (I-1)', () => {
  /** Machos: GMD calculado 2,0 (500 − 300 ÷ 100), informado 1,5 (relevante); CA 8 fecha com o GMD informado (12 ÷ 1,5), mas não com o calculado (12 ÷ 2,0 = 6). */
  const NASCE = {
    'machos.peso_entrada': '300',
    'machos.peso_saida': '500',
    'machos.dias_cocho': '100',
    'machos.gmd': '1,5',
    'machos.cms': '12',
    'machos.ca': '8',
  };
  const blocos = () => [...screen.getByRole('dialog').querySelectorAll('[data-divergencia]')].map((b) => b.getAttribute('data-divergencia'));

  it('o aviso abre só com o GMD; ao usar o valor calculado, o bloco do CA aparece no MESMO diálogo e o rodapé segue ativo', async () => {
    guardar(NASCE);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    expect(blocos()).toEqual(['machos.gmd']);
    await usuario.click(within(bloco('machos.gmd')).getByRole('button', { name: 'Usar o valor calculado' }));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(blocos()).toEqual(['machos.gmd', 'machos.ca']);
    expect(texto(bloco('machos.gmd'))).toContain('Você escolheu usar o valor calculado.'); // o decidido continua à vista
    expect(texto(bloco('machos.ca'))).toContain('Calculado pela plataforma ≈ 6,0 kg MS/kg PV');
    expect(emDialogo().getByRole('button', { name: 'Utilizar todos os calculados' })).toBeEnabled();
    expect(emDialogo().getByRole('button', { name: 'Decidir depois' })).toBeInTheDocument();
    expect(emDialogo().queryByRole('button', { name: 'Fechar' })).toBeNull();
    await usuario.click(within(bloco('machos.ca')).getByRole('button', { name: 'Manter o valor informado' }));
    expect(emDialogo().getByRole('button', { name: 'Fechar' })).toBeInTheDocument();
    await usuario.click(emDialogo().getByRole('button', { name: 'Fechar' }));
    await usuario.click(conferir());
    expect(dialogo()).toBeNull(); // nada de segundo aviso
  });

  it('"Utilizar todos os calculados" não fecha enquanto há pendência nova; a segunda vez vale para o CA e fecha', async () => {
    guardar(NASCE);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(emDialogo().getByRole('button', { name: 'Utilizar todos os calculados' }));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(blocos()).toEqual(['machos.gmd', 'machos.ca']);
    expect(Object.keys(guardado().decisoes)).toEqual(['machos.gmd']);
    await usuario.click(emDialogo().getByRole('button', { name: 'Utilizar todos os calculados' }));
    expect(dialogo()).toBeNull();
    const e = guardado();
    expect(Object.keys(e.decisoes).sort()).toEqual(['machos.ca', 'machos.gmd']);
    expect(e.decisoes['machos.ca'].calculado).toBeCloseTo(6, 1);
    expect(divergenciasPendentes(e)).toEqual([]);
    await usuario.click(conferir());
    expect(dialogo()).toBeNull();
  });

  it('"Manter todos os informados" não cria pendência nova e fecha de uma vez', async () => {
    guardar(NASCE);
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(conferir());
    await usuario.click(emDialogo().getByRole('button', { name: 'Manter todos os informados' }));
    expect(dialogo()).toBeNull();
    expect(Object.keys(guardado().decisoes)).toEqual(['machos.gmd']);
  });

  it('"Ver meus índices técnicos" só segue depois de resolvido ou de "Decidir depois", e nunca abre um segundo aviso', async () => {
    guardar(NASCE);
    window.location.hash = '';
    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('link', { name: 'Ver meus índices técnicos' }));
    await usuario.click(within(bloco('machos.gmd')).getByRole('button', { name: 'Usar o valor calculado' }));
    expect(window.location.hash).toBe('');
    expect(blocos()).toEqual(['machos.gmd', 'machos.ca']);
    await usuario.click(emDialogo().getByRole('button', { name: 'Decidir depois' }));
    expect(dialogo()).toBeNull();
    await waitFor(() => expect(window.location.hash).toBe('#indices'));
  });
});

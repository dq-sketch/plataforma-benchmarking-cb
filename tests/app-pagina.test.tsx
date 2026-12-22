import { useState } from 'react';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import Capitulo from '../src/components/Capitulo';
import { CAPITULOS } from '../src/lib/capitulos';
import { TEMAS } from '../src/lib/temas';
import { abrirMeusIndices, renderizarAppAberto } from './ajuda-figuras';
import { criarContexto } from '../src/lib/selecao';
import { DADOS } from '../src/components/figuras/definir';
import { ESTADO_INICIAL } from '../src/state/pagina';
import { CHAVE_ARMAZENAMENTO, type EstadoPagina } from '../src/state/pagina';

function guardar(estado: EstadoPagina) {
  window.sessionStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(estado));
}
function guardado(): EstadoPagina {
  return JSON.parse(window.sessionStorage.getItem(CHAVE_ARMAZENAMENTO) ?? 'null');
}
const secao = (id: string) => document.getElementById(id) as HTMLElement;

beforeEach(() => window.sessionStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('App (página única)', () => {
  it('um só h1, o cabeçalho, a barra de temas, o painel "Comece por você" e os 5 temas (h2, âncora)', () => {
    render(<App />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Temas' })).toBeInTheDocument();
    expect(secao('comece')).toBeInTheDocument();
    for (const t of TEMAS) {
      const s = secao(t.id);
      expect(s, t.id).toBeInTheDocument();
      expect(s.tagName).toBe('SECTION');
      expect(within(s).getByRole('heading', { level: 2, name: new RegExp(t.titulo) })).toBeInTheDocument();
      expect(s).toHaveAccessibleName(new RegExp(t.titulo));
    }
    // cada tema vem depois do painel, na ordem da barra
    const ordem = ['comece', ...TEMAS.map((t) => t.id)].map(secao);
    for (let i = 0; i < ordem.length - 1; i++) {
      expect(ordem[i].compareDocumentPosition(ordem[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('com os temas abertos, os 11 capítulos aparecem com âncora e h3, dentro do seu tema e na ordem dos temas', () => {
    renderizarAppAberto();
    for (const c of CAPITULOS) {
      const s = secao(c.id);
      expect(s, c.id).toBeInTheDocument();
      expect(s.tagName).toBe('SECTION');
      expect(within(s).getByRole('heading', { level: 3, name: c.titulo })).toBeInTheDocument();
      expect(s).toHaveAccessibleName(c.titulo);
      expect(s.closest('section[id]:not(#' + c.id + ')')?.id).toBe(TEMAS.find((t) => t.capitulos.includes(c.id))?.id);
    }
    const ordem = ['comece', ...TEMAS.flatMap((t) => [...t.capitulos])].map(secao); // a página segue a ordem dos temas, não a do HTML
    for (let i = 0; i < ordem.length - 1; i++) {
      expect(ordem[i].compareDocumentPosition(ordem[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('a hierarquia de títulos nunca pula nível (temas fechados e abertos)', () => {
    render(<App />);
    const niveisFechados = screen.getAllByRole('heading').map((h) => Number(h.tagName.slice(1)));
    for (let i = 1; i < niveisFechados.length; i++) expect(niveisFechados[i] - niveisFechados[i - 1]).toBeLessThanOrEqual(1);
    cleanup();
    renderizarAppAberto();
    const niveis = screen.getAllByRole('heading').map((h) => Number(h.tagName.slice(1)));
    expect(niveis[0]).toBe(1);
    for (let i = 1; i < niveis.length; i++) expect(niveis[i] - niveis[i - 1]).toBeLessThanOrEqual(1);
  });

  it('nenhum resto do assistente de etapas: sem "Etapa", "Passo", "Continuar" nem "Confira"', () => {
    renderizarAppAberto();
    expect(document.body.textContent).not.toMatch(/\bEtapa|\bPasso|Continuar|Confira/);
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('abre vazia e sem "Você" nas figuras: com nada digitado elas aparecem do mesmo jeito', () => {
    renderizarAppAberto();
    const manejo = secao('manejo');
    expect(within(manejo).getAllByRole('article').length).toBe(figurasDoCapitulo('manejo').length);
    expect(manejo.textContent).not.toMatch(/Você/);
    expect(screen.getByRole('button', { name: 'Meus dados' })).toBeInTheDocument();
  });

  it('todos os 11 capítulos mostram os cartões do figuras.json; nenhum fica "Em preparação"', () => {
    renderizarAppAberto();
    expect(CAPITULOS).toHaveLength(11);
    for (const c of CAPITULOS) {
      const esperadas = figurasDoCapitulo(c.id).length;
      expect(esperadas, c.id).toBeGreaterThan(0);
      expect(within(secao(c.id)).getAllByRole('article'), c.id).toHaveLength(esperadas);
    }
    expect(document.body.textContent).not.toMatch(/Em preparação/);
  });

  it('escolher estados atualiza o botão da barra e o destaque dos gráficos', async () => {
    renderizarAppAberto();
    const user = userEvent.setup();
    const antes = secao('manejo').textContent;
    await user.click(screen.getByRole('button', { name: 'Goiás (GO)' }));
    await user.click(screen.getByRole('button', { name: 'Tocantins (TO)' }));
    expect(screen.getByRole('button', { name: '2 estados selecionados: Goiás, Tocantins' })).toBeInTheDocument();
    expect(secao('manejo').textContent).not.toBe(antes);
    expect(guardado().ufs).toEqual(['GO', 'TO']);
    await user.click(screen.getByRole('button', { name: 'Goiás (GO)' }));
    expect(screen.getByRole('button', { name: '1 estado selecionado: Tocantins' })).toBeInTheDocument();
  });

  it('digitar um número grava no sessionStorage e faz o "Você" aparecer na figura que o usa', async () => {
    renderizarAppAberto();
    abrirMeusIndices();
    const user = userEvent.setup();
    await user.type(screen.getByRole('textbox', { name: /Giros por ano/ }), '3,2');
    expect(guardado().valores).toEqual({ 'extras.giros': '3,2' });
    expect(secao('manejo').textContent).toMatch(/Você/);
  });

  it('digitar valor muito fora da amostra não gera aviso em lugar nenhum', async () => {
    renderizarAppAberto();
    abrirMeusIndices();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/), '99999');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.body.textContent).not.toMatch(/Confira|erro de digita|fora do que/i);
  });

  it('restaura o estado salvo: estados, números e depreciação', () => {
    guardar({ ufs: ['GO', 'TO'], depreciacao: 'sim', valores: { 'femeas.gmd': '1,4', 'custos.diaria': '14,44' }, calcularAuto: false, decisoes: {} });
    render(<App />);
    expect(screen.getByRole('button', { name: '2 estados selecionados: Goiás, Tocantins' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Goiás (GO)' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*fêmeas/)).toHaveValue('1,4');
    expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('');
    expect(screen.getByRole('textbox', { name: /Diária/ })).toHaveValue('14,44');
    expect(screen.getByRole('radio', { name: 'Sim' })).toBeChecked();
  });

  it('sessionStorage que lança erro não quebra a página (nem ao ler nem ao gravar)', async () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    render(<App />);
    abrirMeusIndices();
    await userEvent.setup().type(screen.getByRole('textbox', { name: /Giros por ano/ }), '3');
    expect(screen.getByRole('textbox', { name: /Giros por ano/ })).toHaveValue('3');
  });

  it('estado salvo corrompido ou de versão antiga abre vazio', () => {
    window.sessionStorage.setItem(CHAVE_ARMAZENAMENTO, '{nao é json');
    const { unmount } = render(<App />);
    expect(screen.getByRole('button', { name: 'Meus dados' })).toBeInTheDocument();
    unmount();
    window.sessionStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify({ etapa: 3, uf: 'MT', valores: {} }));
    render(<App />);
    expect(screen.getByRole('button', { name: 'Meus dados' })).toBeInTheDocument();
  });

  it('"Limpar meus dados" só apaga depois de confirmar, e apaga também o que foi gravado', async () => {
    guardar({ ufs: ['GO'], depreciacao: null, valores: { 'machos.gmd': '1,6' }, calcularAuto: false, decisoes: {} });
    render(<App />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Limpar meus dados' }));
    expect(guardado().valores).toEqual({ 'machos.gmd': '1,6' });
    await user.click(screen.getByRole('button', { name: 'Sim, apagar' }));
    expect(guardado()).toEqual({ ufs: [], depreciacao: null, valores: {}, calcularAuto: false, decisoes: {} });
    expect(screen.getByRole('button', { name: 'Meus dados' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Comece por você' })).toHaveFocus();
  });

  it('"Meus dados" rola até o painel e leva o foco ao título dele', async () => {
    const rolar = vi.fn();
    Element.prototype.scrollIntoView = rolar;
    render(<App />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Meus dados' }));
    expect(rolar).toHaveBeenCalled();
    expect(rolar.mock.contexts.at(-1)).toBe(secao('comece'));
    expect(screen.getByRole('heading', { level: 2, name: 'Comece por você' })).toHaveFocus();
  });

  describe('parte opcional do painel ("Quero comparar com o meu confinamento")', () => {
    const botaoOpcional = () => screen.getByRole('button', { name: 'Quero comparar com o meu confinamento (opcional)' });

    it('sem dado guardado, a página abre com os estados à vista e os campos dos números fechados', () => {
      render(<App />);
      expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryAllByRole('textbox')).toHaveLength(0);
      expect(screen.getAllByRole('button', { name: /\([A-Z]{2}\)$/ })).toHaveLength(17);
    });

    it('com número guardado, abre já com os campos; com só estados guardados, continua fechada', () => {
      guardar({ ufs: ['GO'], depreciacao: null, valores: { 'machos.gmd': '1,6' }, calcularAuto: false, decisoes: {} });
      const { unmount } = render(<App />);
      expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getAllByRole('textbox')).toHaveLength(29);
      unmount();
      guardar({ ufs: ['GO'], depreciacao: null, valores: {}, calcularAuto: false, decisoes: {} });
      render(<App />);
      expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'false');
    });

    it('fechar e abrir a parte opcional não apaga o que foi digitado nem o que foi gravado', async () => {
      render(<App />);
      const user = userEvent.setup();
      await user.click(botaoOpcional());
      await user.type(screen.getByRole('textbox', { name: /Giros por ano/ }), '3,2');
      await user.click(botaoOpcional());
      expect(guardado().valores).toEqual({ 'extras.giros': '3,2' });
      await user.click(botaoOpcional());
      expect(screen.getByRole('textbox', { name: /Giros por ano/ })).toHaveValue('3,2');
    });

    it('"Meus dados" na barra só leva ao painel (estados à vista) e não abre nem fecha a parte opcional', async () => {
      Element.prototype.scrollIntoView = vi.fn();
      render(<App />);
      await userEvent.setup().click(screen.getByRole('button', { name: 'Meus dados' }));
      expect(botaoOpcional()).toHaveAttribute('aria-expanded', 'false');
      expect(within(secao('comece')).getByRole('button', { name: 'Goiás (GO)' })).toBeVisible();
    });
  });

  describe('capítulo atual da barra', () => {
    type Chamada = (entradas: Partial<IntersectionObserverEntry>[]) => void;
    let chamada: Chamada | null;
    let observados: Element[];
    let opcoes: IntersectionObserverInit | undefined;

    beforeEach(() => {
      chamada = null;
      observados = [];
      opcoes = undefined;
      class FalsoObservador {
        constructor(cb: Chamada, op?: IntersectionObserverInit) {
          chamada = cb;
          opcoes = op;
        }
        observe(el: Element) {
          observados.push(el);
        }
        unobserve() {}
        disconnect() {}
      }
      vi.stubGlobal('IntersectionObserver', FalsoObservador);
    });

    const cruzar = (id: string) =>
      act(() => chamada!([{ isIntersecting: true, target: secao(id) } as Partial<IntersectionObserverEntry>]));

    it('usa IntersectionObserver com a faixa do meio da tela e observa o painel e os 5 temas (que sempre existem)', () => {
      render(<App />);
      expect(opcoes?.rootMargin).toBe('-45% 0px -50% 0px');
      expect(observados.map((o) => o.id)).toEqual(['comece', ...TEMAS.map((t) => t.id)]);
    });

    it('marca o tema que cruza a faixa e desmarca ao voltar ao painel', () => {
      render(<App />);
      const nav = screen.getByRole('navigation', { name: 'Temas' });
      const atual = () =>
        within(nav)
          .getAllByRole('link')
          .filter((a) => a.getAttribute('aria-current') === 'true')
          .map((a) => a.textContent);
      expect(atual()).toEqual([]);
      cruzar('desempenho');
      expect(atual()).toEqual(['Desempenho e custos']);
      cruzar('perfil');
      expect(atual()).toEqual(['Perfil']); // chip curto; o nome completo está no aria-label
      cruzar('comece');
      expect(atual()).toEqual([]);
    });
  });

  it('sem IntersectionObserver (jsdom) a página funciona e o tema atual vem da rolagem', () => {
    expect('IntersectionObserver' in window).toBe(false);
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'Temas' });
    expect(within(nav).getByRole('link', { name: 'Desempenho e custos' })).not.toHaveAttribute('aria-current');
    // Os temas "já passaram" do meio da tela até o de desempenho e custos.
    const ate = TEMAS.findIndex((t) => t.id === 'desempenho');
    for (const [i, c] of TEMAS.entries()) {
      vi.spyOn(secao(c.id), 'getBoundingClientRect').mockReturnValue({ top: i <= ate ? -100 : 5000 } as DOMRect);
    }
    vi.spyOn(secao('comece'), 'getBoundingClientRect').mockReturnValue({ top: -2000 } as DOMRect);
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(within(nav).getByRole('link', { name: 'Desempenho e custos' })).toHaveAttribute('aria-current', 'true');
  });
});

describe('desempenho da digitação: capítulos em memo', () => {
  it('o pai renderizar de novo com o mesmo capítulo e o mesmo ctx não refaz o capítulo (o que acontece a cada tecla na passada urgente)', async () => {
    const user = userEvent.setup();
    const base = criarContexto(ESTADO_INICIAL, DADOS.D);
    const leituras = vi.fn();
    // mesmo objeto de ctx a cada render do pai; cada figura que desenha lê o ctx, então `leituras` conta os desenhos
    const ctx = { ...base, valor: (chave: string) => (leituras(), base.valor(chave)) };
    function Pai() {
      const [n, setN] = useState(0);
      return (
        <>
          <button onClick={() => setN(n + 1)}>tecla {n}</button>
          <Capitulo capitulo={CAPITULOS[0]} ctx={ctx} />
        </>
      );
    }
    render(<Pai />);
    const naMontagem = leituras.mock.calls.length;
    expect(naMontagem).toBeGreaterThan(0); // o capítulo desenhou e leu o ctx
    const antes = document.getElementById(CAPITULOS[0].id)!.textContent;
    await user.click(screen.getByRole('button', { name: /tecla 0/ }));
    await user.click(screen.getByRole('button', { name: /tecla 1/ }));
    expect(screen.getByRole('button', { name: /tecla 2/ })).toBeInTheDocument(); // o pai renderizou
    expect(leituras).toHaveBeenCalledTimes(naMontagem); // o capítulo não desenhou de novo
    expect(document.getElementById(CAPITULOS[0].id)!.textContent).toBe(antes);
  });

  it('um ctx novo (valor adiado mudou) refaz o capítulo, e o texto acompanha o número digitado', async () => {
    const user = userEvent.setup();
    renderizarAppAberto();
    abrirMeusIndices();
    const secaoIndices = () => document.getElementById('indices')!.textContent;
    const antes = secaoIndices();
    const campo = screen.getAllByRole('textbox')[0]; // primeiro campo: peso de entrada dos machos
    await user.click(campo);
    await user.type(campo, '420');
    expect((campo as HTMLInputElement).value).toBe('420');
    await vi.waitFor(() => expect(secaoIndices()).not.toBe(antes));
    expect(secaoIndices()).toContain('Você: 420');
  });
});

describe('letra grande do sistema (150% e 200% em 360 px): estrutura que evita rolagem horizontal', () => {
  it('as duas logos do cabeçalho quebram de linha em vez de estourar a tela', () => {
    const logos = screen.getByRole('banner').querySelector('img')!.closest('a')!.parentElement!; // img → link → contêiner das logos
    const logos = screen.getByRole('banner').querySelector('img')!.parentElement!;
    expect(logos.className).toContain('flex-wrap');
    expect(logos.querySelectorAll('img')).toHaveLength(2);
  });

  it('cada cartão de figura é um contêiner de largura (os gráficos empilham rótulo e barra quando ficam estreitos, em rem)', () => {
    renderizarAppAberto();
    const cartoes = document.querySelectorAll('main article');
    expect(cartoes.length).toBeGreaterThan(40);
    for (const c of cartoes) expect(c.className, c.querySelector('h4')?.textContent ?? '').toContain('@container');
  });
});

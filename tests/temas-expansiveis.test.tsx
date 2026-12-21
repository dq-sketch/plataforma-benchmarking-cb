import { act, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import Recolhivel from '../src/components/Recolhivel';
import { useAbrirPeloEndereco, useTemasAbertos } from '../src/lib/useTemasAbertos';
import { CAPITULOS } from '../src/lib/capitulos';
import { TEMAS } from '../src/lib/temas';
import { abrirMeusIndices } from './ajuda-figuras';

const botaoDoTema = (titulo: string) => screen.getByRole('button', { name: new RegExp(`^${titulo}`) });
const cartoes = () => screen.queryAllByRole('article');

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

describe('Temas expansíveis na página', () => {
  it('(a) ao carregar: 5 botões de tema fechados e nenhum cartão de figura', () => {
    render(<App />);
    for (const t of TEMAS) {
      const secao = document.getElementById(t.id) as HTMLElement;
      expect(secao.tagName).toBe('SECTION');
      expect(within(secao).getByRole('button', { name: new RegExp(`^${t.titulo}`) })).toHaveAttribute('aria-expanded', 'false');
    }
    expect(screen.getAllByRole('button', { expanded: false }).filter((b) => TEMAS.some((t) => b.textContent?.includes(t.titulo)))).toHaveLength(5);
    expect(cartoes()).toHaveLength(0);
    for (const c of CAPITULOS) expect(document.getElementById(c.id), c.id).toBeNull();
  });

  it('(b) clicar no tema abre capítulos e figuras; clicar de novo fecha e as figuras somem', async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.click(botaoDoTema('Desempenho e custos'));
    expect(botaoDoTema('Desempenho e custos')).toHaveAttribute('aria-expanded', 'true');
    const secao = document.getElementById('desempenho') as HTMLElement;
    for (const titulo of ['Índices técnicos', 'Índice de Eficiência Produtiva', 'Custos']) {
      expect(within(secao).getByRole('heading', { level: 3, name: titulo })).toBeInTheDocument();
    }
    expect(within(secao).getAllByRole('article').length).toBeGreaterThan(0);
    expect(document.getElementById('perfil')?.querySelectorAll('article')).toHaveLength(0);
    await user.click(botaoDoTema('Desempenho e custos'));
    expect(botaoDoTema('Desempenho e custos')).toHaveAttribute('aria-expanded', 'false');
    expect(cartoes()).toHaveLength(0);
  });

  it('(c) "Abrir todos" abre os 5 temas e "Fechar todos" fecha', async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Abrir todos' }));
    for (const t of TEMAS) expect(botaoDoTema(t.titulo)).toHaveAttribute('aria-expanded', 'true');
    for (const c of CAPITULOS) expect(document.getElementById(c.id), c.id).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Fechar todos' }));
    for (const t of TEMAS) expect(botaoDoTema(t.titulo)).toHaveAttribute('aria-expanded', 'false');
    expect(cartoes()).toHaveLength(0);
  });

  it('(d) endereço #reposicao abre o tema "cadeia" e rola até o capítulo', async () => {
    const rolar = vi.fn();
    Element.prototype.scrollIntoView = rolar;
    window.location.hash = '#reposicao';
    render(<App />);
    expect(botaoDoTema('Reposição, venda e proteção de preços')).toHaveAttribute('aria-expanded', 'true');
    const alvo = document.querySelector('section#reposicao') as HTMLElement;
    expect(alvo).toBeInTheDocument();
    await waitFor(() => expect(rolar.mock.contexts).toContain(alvo));
  });

  it('(d) endereço #fig-custos-2 abre o tema e rola até a segunda figura de Custos', async () => {
    const rolar = vi.fn();
    Element.prototype.scrollIntoView = rolar;
    window.location.hash = '#fig-custos-2';
    render(<App />);
    expect(botaoDoTema('Desempenho e custos')).toHaveAttribute('aria-expanded', 'true');
    const alvo = document.getElementById('fig-custos-2') as HTMLElement;
    expect(alvo).toBeInTheDocument();
    expect(alvo).toHaveClass('alvo-ancora');
    expect(alvo.querySelector('article')).not.toBeNull();
    await waitFor(() => expect(rolar.mock.contexts).toContain(alvo));
  });

  it('(d) mudar o endereço depois de carregada a página (hashchange) também abre o tema e rola', async () => {
    const rolar = vi.fn();
    Element.prototype.scrollIntoView = rolar;
    render(<App />);
    expect(cartoes()).toHaveLength(0);
    act(() => {
      window.location.hash = '#indices';
    });
    await waitFor(() => expect(botaoDoTema('Desempenho e custos')).toHaveAttribute('aria-expanded', 'true'));
    const alvo = document.getElementById('indices') as HTMLElement;
    await waitFor(() => expect(rolar.mock.contexts).toContain(alvo));
  });

  it('o link "Ver meus índices técnicos" do painel abre o tema e leva ao capítulo, mesmo com o endereço já em #indices', async () => {
    const rolar = vi.fn();
    Element.prototype.scrollIntoView = rolar;
    window.location.hash = '#indices';
    const user = userEvent.setup();
    render(<App />);
    abrirMeusIndices(); // o link fica na parte opcional do painel
    await user.click(botaoDoTema('Desempenho e custos')); // a pessoa fecha o tema na mão
    expect(botaoDoTema('Desempenho e custos')).toHaveAttribute('aria-expanded', 'false');
    rolar.mockClear();
    await user.click(screen.getByRole('link', { name: /Ver meus índices técnicos/ }));
    expect(botaoDoTema('Desempenho e custos')).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => expect(rolar.mock.contexts).toContain(document.getElementById('indices')));
  });

  it('(e) estados e valores do produtor sobrevivem a fechar e abrir um tema', async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Goiás (GO)' }));
    abrirMeusIndices();
    await user.type(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/), '1,8');
    await user.click(botaoDoTema('Desempenho e custos'));
    const doGmd = () => screen.getByRole('article', { name: /Tabela 20/ });
    expect(within(doGmd()).getAllByText(/Você:/).length).toBeGreaterThan(0);
    await user.click(botaoDoTema('Desempenho e custos'));
    expect(cartoes()).toHaveLength(0);
    expect(screen.getByText('Estados em destaque: GO')).toBeInTheDocument();
    expect(screen.getByLabelText(/Ganho médio diário \(GMD\).*machos/)).toHaveValue('1,8');
    await user.click(botaoDoTema('Desempenho e custos'));
    expect(screen.getByText('Estados em destaque: GO')).toBeInTheDocument();
    expect(within(doGmd()).getAllByText(/Você:/).length).toBeGreaterThan(0);
    expect(doGmd().textContent).toContain('1,8');
  });

  it('(f) o botão aponta (aria-controls) para a região do conteúdo; fechada, ela está oculta e vazia', async () => {
    render(<App />);
    const botao = botaoDoTema('Desempenho e custos');
    const regiao = document.getElementById(botao.getAttribute('aria-controls') as string) as HTMLElement;
    expect(regiao).toBeInTheDocument();
    expect(regiao).toBeEmptyDOMElement();
    expect(regiao).not.toBeVisible();
    expect(screen.queryByRole('heading', { level: 3, name: 'Custos' })).toBeNull();
    await userEvent.setup().click(botao);
    expect(regiao).toBeVisible();
    expect(within(regiao).getByRole('heading', { level: 3, name: 'Custos' })).toBeInTheDocument();
  });

  it('(g) teclado: Enter e Espaço no botão do tema alternam', async () => {
    render(<App />);
    const user = userEvent.setup();
    botaoDoTema('Perfil e operação').focus();
    await user.keyboard('{Enter}');
    expect(botaoDoTema('Perfil e operação')).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard(' ');
    expect(botaoDoTema('Perfil e operação')).toHaveAttribute('aria-expanded', 'false');
  });

  it('(h) a barra fixa tem um link por tema; clicar abre o tema; o tema em foco leva aria-current', async () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'Temas' });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(5);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(TEMAS.map((t) => `#${t.id}`));
    expect(links.map((a) => a.textContent)).toEqual(TEMAS.map((t) => t.curto));
    for (const [i, t] of TEMAS.entries()) expect(links[i].getAttribute('aria-label')).toContain(t.titulo); // nome acessível = nome completo
    await userEvent.setup().click(links[2]);
    expect(botaoDoTema('Reposição, venda e proteção de preços')).toHaveAttribute('aria-expanded', 'true');
  });

  it('o link "Temas" da barra aponta para a linha #temas (Abrir todos / Fechar todos), que é destino de âncora com margem para a barra', () => {
    render(<App />);
    expect(screen.getByRole('link', { name: 'Temas' })).toHaveAttribute('href', '#temas');
    const linha = document.getElementById('temas') as HTMLElement;
    expect(linha).not.toBeNull();
    expect(linha).toHaveClass('alvo-ancora');
    expect(within(linha).getByRole('button', { name: 'Abrir todos' })).toBeInTheDocument();
    expect(within(linha).getByRole('button', { name: 'Fechar todos' })).toBeInTheDocument();
  });

  it('(i) níveis: h2 por tema, h3 por capítulo aberto, h4 por cartão de figura, h5 dentro do cartão; nunca pula nível', async () => {
    render(<App />);
    const user = userEvent.setup();
    const h2Dos = TEMAS.map((t) => within(document.getElementById(t.id) as HTMLElement).getByRole('heading', { level: 2, name: new RegExp(t.titulo) }));
    expect(h2Dos).toHaveLength(5);
    expect(screen.queryAllByRole('heading', { level: 3 }).filter((h) => CAPITULOS.some((c) => c.titulo === h.textContent))).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Abrir todos' }));
    for (const c of CAPITULOS) {
      expect(within(document.getElementById(c.id) as HTMLElement).getByRole('heading', { level: 3, name: c.titulo })).toBeInTheDocument();
    }
    for (const art of screen.getAllByRole('article')) expect(within(art).getAllByRole('heading', { level: 4 })).toHaveLength(1);
    for (const h of screen.getAllByRole('heading', { level: 5 })) expect(h.closest('article')).not.toBeNull();
    const niveis = screen.getAllByRole('heading').map((h) => Number(h.tagName.slice(1)));
    for (let i = 1; i < niveis.length; i++) expect(niveis[i] - niveis[i - 1]).toBeLessThanOrEqual(1);
  });

  it('cada figura está num contêiner fig-<capítulo>-<n> com a classe alvo-ancora, em ordem a partir de 1', async () => {
    render(<App />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Abrir todos' }));
    for (const c of CAPITULOS) {
      const ancoras = [...(document.getElementById(c.id) as HTMLElement).querySelectorAll<HTMLElement>('[id^="fig-"]')];
      expect(ancoras.length, c.id).toBeGreaterThan(0);
      expect(ancoras.map((a) => a.id)).toEqual(ancoras.map((_, i) => `fig-${c.id}-${i + 1}`));
      for (const a of ancoras) expect(a).toHaveClass('alvo-ancora');
    }
  });

  it('cada tema aberto mostra os atalhos para os seus capítulos, na ordem', async () => {
    render(<App />);
    await userEvent.setup().click(botaoDoTema('Nutrição, sanidade e infraestrutura'));
    const secao = document.getElementById('manejo-nutricao') as HTMLElement;
    const lista = within(secao).getByRole('list', { name: /Capítulos/ });
    expect(within(lista).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['#nutricao', '#sanidade', '#infra']);
  });
});

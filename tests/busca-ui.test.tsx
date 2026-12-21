import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import Busca from '../src/components/Busca';
import { montarIndice } from '../src/lib/busca';
import { TEMAS } from '../src/lib/temas';

const campo = () => screen.getByRole('searchbox', { name: 'Buscar nos resultados' });
const botaoDoTema = (titulo: string) => screen.getByRole('button', { name: new RegExp(`^${titulo}`) });
const links = (lista: HTMLElement) => within(lista).getAllByRole('link');
// A página tem outras listas (cartões de destaque): a da busca é a que está dentro da região de busca.
const listaDaBusca = () => within(screen.getByRole('search')).getByRole('list');

beforeEach(() => {
  window.sessionStorage.clear();
  window.location.hash = '';
});
afterEach(() => {
  vi.restoreAllMocks();
  delete (Element.prototype as Partial<Element>).scrollIntoView;
  window.location.hash = '';
});

describe('Busca (componente)', () => {
  it('tem um campo de busca com rótulo visível "Buscar nos resultados" e área de contagem com aria-live="polite"', () => {
    render(<Busca aoEscolher={() => {}} />);
    expect(campo()).toHaveAttribute('type', 'search');
    expect(screen.getByText('Buscar nos resultados').tagName).toBe('LABEL');
    expect(campo()).toHaveClass('min-h-12');
    const aviso = document.querySelector('[aria-live="polite"]');
    expect(aviso).not.toBeNull();
    expect(aviso?.textContent).toBe(''); // nada digitado: nada a anunciar
    expect(within(screen.getByRole('search')).queryByRole('list')).toBeNull();
  });

  it('digitar mostra os resultados como links "#alvo" com tema › capítulo e o título, e anuncia a contagem', async () => {
    render(<Busca aoEscolher={() => {}} />);
    await userEvent.setup().type(campo(), 'sanidade');
    const lista = listaDaBusca();
    const itens = links(lista);
    expect(itens.length).toBeGreaterThan(0);
    expect(itens.length).toBeLessThanOrEqual(12);
    const capitulo = itens.find((a) => a.getAttribute('href') === '#sanidade');
    expect(capitulo).toBeDefined();
    expect(capitulo?.textContent).toContain('Nutrição, sanidade e infraestrutura');
    const figura = itens.find((a) => a.getAttribute('href')?.startsWith('#fig-sanidade-'));
    expect(figura).toBeDefined();
    expect(figura?.textContent).toMatch(/Nutrição, sanidade e infraestrutura › Sanidade/);
    for (const a of itens) {
      expect(a.getAttribute('href')).toMatch(/^#[\w-]+$/);
      expect(a).toHaveClass('min-h-12');
    }
    const aviso = document.querySelector('[aria-live="polite"]') as HTMLElement;
    expect(aviso.textContent).toMatch(/\d+ resultados?/);
  });

  it('com mais de 12 achados mostra 12 e diz quantos há', async () => {
    render(<Busca aoEscolher={() => {}} />);
    await userEvent.setup().type(campo(), 'a');
    expect(links(listaDaBusca())).toHaveLength(12);
    expect((document.querySelector('[aria-live="polite"]') as HTMLElement).textContent).toMatch(/^Mostrando 12 de \d+ resultados/);
  });

  it('sem resultados mostra uma mensagem clara, sem lista', async () => {
    render(<Busca aoEscolher={() => {}} />);
    await userEvent.setup().type(campo(), 'zzzz');
    expect(screen.getByText('Nenhum resultado para “zzzz”.')).toBeInTheDocument();
    expect(within(screen.getByRole('search')).queryByRole('list')).toBeNull();
    expect((document.querySelector('[aria-live="polite"]') as HTMLElement).textContent).toContain('Nenhum resultado');
  });

  it('apagar o texto limpa a lista e o aviso', async () => {
    render(<Busca aoEscolher={() => {}} />);
    const user = userEvent.setup();
    await user.type(campo(), 'silagem');
    expect(listaDaBusca()).toBeInTheDocument();
    await user.clear(campo());
    expect(within(screen.getByRole('search')).queryByRole('list')).toBeNull();
    expect((document.querySelector('[aria-live="polite"]') as HTMLElement).textContent).toBe('');
  });

  it('o resultado se alcança pelo teclado (Tab leva do campo ao primeiro link) e avisa o alvo ao ser escolhido', async () => {
    const aoEscolher = vi.fn();
    render(<Busca aoEscolher={aoEscolher} />);
    const user = userEvent.setup();
    await user.type(campo(), 'sanidade');
    await user.tab();
    const primeiro = links(listaDaBusca())[0];
    expect(primeiro).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(aoEscolher).toHaveBeenCalledTimes(1);
    expect(aoEscolher).toHaveBeenCalledWith(primeiro.getAttribute('href')?.slice(1));
  });

  it('o texto da consulta com acento, maiúsculas e espaços nas pontas acha o mesmo que sem', async () => {
    render(<Busca aoEscolher={() => {}} />);
    const user = userEvent.setup();
    await user.type(campo(), '  NUTRIÇÃO ');
    const a = links(listaDaBusca()).map((l) => l.getAttribute('href'));
    await user.clear(campo());
    await user.type(campo(), 'nutricao');
    expect(links(listaDaBusca()).map((l) => l.getAttribute('href'))).toEqual(a);
  });
});

describe('Busca na página', () => {
  it('fica logo abaixo dos cartões de destaque e acima de "Comece por você"', () => {
    render(<App />);
    const destaque = screen.getByRole('heading', { name: 'O levantamento em números' });
    const busca = campo();
    const comece = screen.getByRole('heading', { name: 'Comece por você' });
    expect(destaque.compareDocumentPosition(busca) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(busca.compareDocumentPosition(comece) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('escolher uma figura de um tema fechado abre o tema e a figura existe e recebe a rolagem', async () => {
    const rolar = vi.fn();
    Element.prototype.scrollIntoView = rolar;
    render(<App />);
    const user = userEvent.setup();
    const tema = TEMAS.find((t) => t.capitulos.includes('nutricao'))!;
    expect(botaoDoTema(tema.titulo)).toHaveAttribute('aria-expanded', 'false');
    expect(document.querySelector('[id^="fig-nutricao-"]')).toBeNull();
    await user.type(campo(), 'nutricao');
    const resultado = links(listaDaBusca()).find((a) => a.getAttribute('href')?.startsWith('#fig-nutricao-'))!;
    expect(resultado).toBeDefined();
    const id = resultado.getAttribute('href')!.slice(1);
    await user.click(resultado);
    expect(botaoDoTema(tema.titulo)).toHaveAttribute('aria-expanded', 'true');
    const alvo = document.getElementById(id) as HTMLElement;
    expect(alvo).toBeInTheDocument();
    expect(alvo).toHaveClass('alvo-ancora');
    await waitFor(() => expect(rolar.mock.contexts).toContain(alvo));
    // a lista continua à vista depois da escolha
    expect(listaDaBusca()).toBeInTheDocument();
  });

  it('escolher um tema ou um capítulo também abre o tema', async () => {
    Element.prototype.scrollIntoView = vi.fn();
    render(<App />);
    const user = userEvent.setup();
    await user.type(campo(), 'proteção de preços');
    await user.click(links(listaDaBusca()).find((a) => a.getAttribute('href') === '#cadeia')!);
    expect(botaoDoTema('Reposição, venda e proteção de preços')).toHaveAttribute('aria-expanded', 'true');
    await user.clear(campo());
    await user.type(campo(), 'gestão');
    await user.click(links(listaDaBusca()).find((a) => a.getAttribute('href') === '#gestao')!);
    expect(botaoDoTema('Gestão, pessoas e perspectivas')).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('gestao')).toBeInTheDocument();
  });

  it('com os temas abertos, todo alvo do índice existe na página (e o título da figura é o do cartão)', async () => {
    render(<App />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Abrir todos' }));
    for (const e of montarIndice()) {
      const el = document.getElementById(e.alvo);
      expect(el, e.alvo).not.toBeNull();
      if (e.alvo.startsWith('fig-')) expect(el?.textContent, e.alvo).toContain(e.titulo);
    }
  });

  it('o botão "Buscar" da barra leva o foco ao campo e rola até ele', async () => {
    const rolar = vi.fn();
    Element.prototype.scrollIntoView = rolar;
    render(<App />);
    const botao = screen.getByRole('button', { name: 'Buscar' });
    expect(campo()).not.toHaveFocus();
    await userEvent.setup().click(botao);
    expect(campo()).toHaveFocus();
    expect(rolar.mock.contexts).toContain(document.getElementById('busca'));
  });
});

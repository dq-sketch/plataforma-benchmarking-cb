import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BarraTopo, { nomeDoTema } from '../src/components/BarraTopo';
import { corrigirTexto } from '../src/data/relatorio/correcoes-texto';
import figurasJson from '../src/data/relatorio/figuras.json';
import { CAPITULOS } from '../src/lib/capitulos';
import { TEMAS } from '../src/lib/temas';

const IDS_DO_HTML = [
  'indices',
  'iep',
  'custos',
  'manejo',
  'reposicao',
  'venda',
  'gestao',
  'nutricao',
  'sanidade',
  'infra',
  'pessoas',
];

describe('CAPITULOS', () => {
  it('são os 11 do HTML do cliente, na ordem, com título e abertura do figuras.json (abertura com a lista de correções)', () => {
    expect(CAPITULOS.map((c) => c.id)).toEqual(IDS_DO_HTML);
    expect(CAPITULOS).toEqual(
      figurasJson.capitulos.map((c) => ({ id: c.id, titulo: c.titulo, abertura: corrigirTexto(c.abertura) })),
    );
    for (const c of CAPITULOS) {
      expect(c.titulo).not.toBe('');
      expect(c.abertura).not.toBe('');
    }
  });
});

function montar(props: Partial<Parameters<typeof BarraTopo>[0]> = {}) {
  const aoIrParaMeusDados = vi.fn();
  const aoAbrirTema = vi.fn();
  const aoBuscar = vi.fn();
  render(
    <BarraTopo temas={TEMAS} ativo={null} ufs={[]} aoAbrirTema={aoAbrirTema} aoIrParaMeusDados={aoIrParaMeusDados} aoBuscar={aoBuscar} {...props} />,
  );
  return { aoIrParaMeusDados, aoAbrirTema, aoBuscar, nav: screen.getByRole('navigation', { name: 'Temas' }) };
}

describe('BarraTopo', () => {
  it('é a navegação "Temas" com os 5 temas, na ordem, como âncoras para a seção do tema', () => {
    const { nav } = montar();
    const itens = within(nav).getAllByRole('link');
    expect(itens).toHaveLength(5);
    expect(itens.map((a) => a.textContent)).toEqual(TEMAS.map((t) => t.curto));
    expect(itens.map((a) => a.getAttribute('href'))).toEqual(TEMAS.map((t) => `#${t.id}`));
  });

  it('o chip mostra o título CURTO e o nome acessível é o título completo, sempre contendo o texto visível', () => {
    const { nav } = montar();
    const itens = within(nav).getAllByRole('link');
    expect(itens.map((a) => a.textContent)).toEqual(['Perfil', 'Desempenho e custos', 'Reposição e venda', 'Nutrição e sanidade', 'Gestão e pessoas']);
    TEMAS.forEach((t, i) => {
      const nome = itens[i].getAttribute('aria-label') ?? '';
      expect(nome).toBe(nomeDoTema(t));
      expect(nome).toContain(t.titulo); // o nome completo do tema sempre está no nome acessível
      expect(nome).toContain(itens[i].textContent ?? ''); // nome acessível contém o texto visível (WCAG 2.5.3)
      expect(itens[i]).toHaveAccessibleName(nome);
    });
    expect(itens[0]).toHaveAccessibleName('Perfil e operação');
    expect(itens[2]).toHaveAccessibleName('Reposição e venda: Reposição, venda e proteção de preços');
  });

  it('há um link "Temas" (para o celular e a letra grande) fora da lista, que aponta para #temas, com alvo de toque de 48 px', () => {
    const { nav } = montar();
    const temas = screen.getByRole('link', { name: 'Temas' });
    expect(temas).toHaveAttribute('href', '#temas');
    expect(temas).toHaveClass('min-h-12', 'min-w-12');
    expect(nav.contains(temas)).toBe(false);
    // a lista de chips some só quando a barra é estreita (a regra vive nas classes `@max-estreito:`)
    expect(nav.className).toContain('@max-estreito:hidden');
    expect(temas.className).toContain('@max-estreito:inline-flex');
  });

  it('tocar num tema avisa qual é, para abri-lo (e a âncora leva até ele)', async () => {
    const { nav, aoAbrirTema } = montar();
    await userEvent.setup().click(within(nav).getByRole('link', { name: /^Reposição e venda: Reposição, venda e proteção de preços$/ }));
    expect(aoAbrirTema).toHaveBeenCalledTimes(1);
    expect(aoAbrirTema).toHaveBeenCalledWith('cadeia');
  });

  it('marca só o tema atual com aria-current="true"', () => {
    const { nav } = montar({ ativo: 'desempenho' });
    const marcados = within(nav)
      .getAllByRole('link')
      .filter((a) => a.getAttribute('aria-current') === 'true');
    expect(marcados.map((a) => a.textContent)).toEqual(['Desempenho e custos']);
  });

  it('sem tema atual (ainda no começo da página), nenhum é marcado', () => {
    const { nav } = montar({ ativo: null });
    for (const a of within(nav).getAllByRole('link')) expect(a).not.toHaveAttribute('aria-current');
  });

  it('os botões e as âncoras têm alvo de toque de pelo menos 48 px (min-h-12)', () => {
    const { nav } = montar();
    for (const a of within(nav).getAllByRole('link')) expect(a).toHaveClass('min-h-12');
    expect(screen.getByRole('button', { name: 'Meus dados' })).toHaveClass('min-h-12');
    expect(screen.getByRole('button', { name: 'Buscar' })).toHaveClass('min-h-12', 'min-w-12');
  });

  it('o botão "Buscar" avisa que se quer buscar, fica fora da lista de temas e antes do botão de estados', async () => {
    const { aoBuscar, nav, aoIrParaMeusDados } = montar();
    const buscar = screen.getByRole('button', { name: 'Buscar' });
    expect(within(nav).queryByRole('button')).toBeNull();
    expect(buscar.compareDocumentPosition(screen.getByRole('button', { name: 'Meus dados' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await userEvent.setup().click(buscar);
    expect(aoBuscar).toHaveBeenCalledTimes(1);
    expect(aoIrParaMeusDados).not.toHaveBeenCalled();
  });

  it('sem estados escolhidos, o botão do fim diz "Meus dados"', async () => {
    const { aoIrParaMeusDados } = montar();
    const botao = screen.getByRole('button', { name: 'Meus dados' });
    await userEvent.setup().click(botao);
    expect(aoIrParaMeusDados).toHaveBeenCalledTimes(1);
  });

  it.each([
    [['GO'], '1 estado', '1 estado selecionado: Goiás'],
    [['GO', 'TO'], '2 estados', '2 estados selecionados: Goiás, Tocantins'],
    [['AC', 'BA', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PI', 'PR', 'RJ', 'RO', 'RS', 'SC', 'SP', 'TO'], '17 estados', null],
  ])('com estados %j o botão do fim diz "%s", com a lista completa no nome acessível e no title, e leva ao mesmo lugar', async (ufs, visivel, nome) => {
    const { aoIrParaMeusDados } = montar({ ufs });
    expect(screen.queryByRole('button', { name: 'Meus dados' })).toBeNull();
    const botao = screen.getByRole('button', { name: new RegExp(`^${visivel}`) });
    expect(botao.textContent).toBe(visivel); // curto: nunca a lista de siglas
    expect(botao.textContent).not.toMatch(/GO|Estados:/);
    if (nome) {
      expect(botao).toHaveAccessibleName(nome);
      expect(botao).toHaveAttribute('title', nome);
    } else {
      expect(botao.getAttribute('title')).toContain('Goiás');
      expect(botao.getAttribute('title')).toContain('Tocantins');
    }
    await userEvent.setup().click(botao);
    expect(aoIrParaMeusDados).toHaveBeenCalledTimes(1);
  });

  it('sem estados o botão não tem lista: "Meus dados" também no title', () => {
    montar();
    expect(screen.getByRole('button', { name: 'Meus dados' })).toHaveAttribute('title', 'Meus dados');
  });

  it('o botão do fim fica fora da lista de temas (a lista rola; ele não)', () => {
    const { nav } = montar({ ufs: ['GO'] });
    expect(within(nav).queryByRole('button')).toBeNull();
  });
});

describe('BarraTopo: o tema atual é centrado só dentro da lista', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
    delete (HTMLUListElement.prototype as Partial<HTMLUListElement>).scrollTo;
  });
  function medir(scrollLeftDaLista: number) {
    const rolou = vi.fn();
    const paginaRolou = vi.fn();
    vi.stubGlobal('scrollTo', paginaRolou);
    HTMLElement.prototype.scrollIntoView = paginaRolou;
    const original = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      // lista: começa em x = 16 (recuo da barra), 300 de largura; botão atual: 120 de largura, 500 depois do começo do conteúdo
      if (this.tagName === 'UL') return { ...original.call(this), left: 16, width: 300 } as DOMRect;
      if (this.getAttribute('aria-current') === 'true') return { ...original.call(this), left: 16 + 500 - scrollLeftDaLista, width: 120 } as DOMRect;
      return original.call(this);
    });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, 'scrollLeft', 'get').mockReturnValue(scrollLeftDaLista);
    HTMLUListElement.prototype.scrollTo = rolou as unknown as typeof HTMLUListElement.prototype.scrollTo;
    montar({ ativo: 'gestao-pessoas' });
    return { rolou, paginaRolou };
  }

  it('usa a posição do botão relativa à lista (descontado o recuo da barra) para centralizá-lo', () => {
    const { rolou, paginaRolou } = medir(0);
    expect(rolou).toHaveBeenCalledTimes(1);
    expect(rolou).toHaveBeenCalledWith({ left: 500 - 300 / 2 + 120 / 2 });
    expect(paginaRolou).not.toHaveBeenCalled(); // a página nunca rola na vertical por causa disso
  });

  it('com a lista já rolada, o resultado é o mesmo (soma a rolagem atual)', () => {
    const { rolou } = medir(180);
    expect(rolou).toHaveBeenCalledWith({ left: 500 - 300 / 2 + 120 / 2 });
  });
});

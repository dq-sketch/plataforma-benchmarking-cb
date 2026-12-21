import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App';
import CartoesDestaque from '../src/components/CartoesDestaque';
import { DESTAQUES } from '../src/data/destaques';
import { TEMAS } from '../src/lib/temas';

beforeEach(() => window.sessionStorage.clear());

const secaoDosCartoes = () => screen.getByRole('region', { name: 'O levantamento em números' });
const itens = () => within(secaoDosCartoes()).getAllByRole('listitem');

describe('CartoesDestaque', () => {
  it('é uma seção nomeada, com h2 e uma lista de 6 cartões', () => {
    render(<CartoesDestaque />);
    const secao = secaoDosCartoes();
    expect(secao.tagName).toBe('SECTION');
    expect(within(secao).getByRole('heading', { level: 2, name: 'O levantamento em números' })).toBeInTheDocument();
    expect(within(secao).getAllByRole('list')).toHaveLength(1);
    expect(itens()).toHaveLength(6);
    expect(DESTAQUES).toHaveLength(6);
  });

  it('o primeiro cartão mostra "160" e "propriedades em 17 estados", com a fonte da Tabela 1', () => {
    render(<CartoesDestaque />);
    const primeiro = itens()[0];
    expect(within(primeiro).getByText('160')).toBeInTheDocument();
    expect(within(primeiro).getByText('propriedades em 17 estados')).toBeInTheDocument();
    expect(primeiro).toHaveTextContent('Fonte: Tabela 1 do relatório, amostra de 2026');
  });

  it('o cartão do GMD mostra "1,6" e a unidade vem da base', () => {
    render(<CartoesDestaque />);
    const cartao = itens().find((li) => /ganho médio diário/.test(li.textContent ?? ''));
    expect(cartao).toBeDefined();
    expect(within(cartao as HTMLElement).getByText('1,6')).toBeInTheDocument();
  });

  it('cada cartão mostra valor, unidade, legenda e cita a origem', () => {
    render(<CartoesDestaque />);
    DESTAQUES.forEach((d, i) => {
      const li = itens()[i];
      expect(within(li).getByText(d.valor)).toBeInTheDocument();
      if (d.unidade) expect(li).toHaveTextContent(d.unidade);
      expect(within(li).getByText(d.legenda)).toBeInTheDocument();
      expect(li).toHaveTextContent(`Fonte: ${d.origem}`);
      if (d.origem !== 'Tabela 1') expect(li).toHaveTextContent(`Fonte: ${d.origem}, Benchmarking Confina Brasil 2026`);
    });
  });

  it('o valor grande usa a fonte de títulos; nada de "n =", GCM nem percentil', () => {
    const { container } = render(<CartoesDestaque />);
    for (const d of DESTAQUES) {
      expect(screen.getAllByText(d.valor).some((el) => el.classList.contains('font-titulo'))).toBe(true);
    }
    expect(container.textContent).not.toMatch(/n\s*=|GCM|percentil/i);
    // Cartões de destaque são estrutura: verdes (área verde, texto branco, anel de foco claro), nunca área clara.
    expect(container.querySelector('.area-verde')).not.toBeNull();
    expect(container.querySelector('.area-clara')).toBeNull();
  });
});

describe('Página inicial com os cartões', () => {
  it('os cartões aparecem com todos os temas fechados', () => {
    render(<App />);
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(itens()).toHaveLength(6);
    for (const t of TEMAS) {
      expect(screen.getByRole('button', { name: new RegExp(`^${t.titulo}`) })).toHaveAttribute('aria-expanded', 'false');
    }
  });

  it('a ordem é: título e apresentação → cartões → "Comece por você" → primeiro tema; os cartões ficam fora dos temas', () => {
    render(<App />);
    const h1 = screen.getByRole('heading', { level: 1 });
    const cartoes = secaoDosCartoes();
    const comece = document.getElementById('comece') as HTMLElement;
    const primeiroTema = document.getElementById(TEMAS[0].id) as HTMLElement;
    const antes = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(antes(h1, cartoes)).toBe(true);
    expect(antes(cartoes, comece)).toBe(true);
    expect(antes(comece, primeiroTema)).toBe(true);
    for (const t of TEMAS) expect(document.getElementById(t.id)?.contains(cartoes)).toBe(false);
    expect(screen.getByText(/Veja os resultados do Confina Brasil 2026/)).toBeInTheDocument();
    expect(antes(screen.getByText(/Veja os resultados do Confina Brasil 2026/), cartoes)).toBe(true);
  });
});

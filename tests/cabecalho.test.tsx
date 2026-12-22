import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import Cabecalho from '../src/components/Cabecalho';
import { LINK_CONFINA, LINK_SCOT } from '../src/data/links';

describe('cabeçalho: logos institucionais são links', () => {
  const casos = [
    { nome: 'Scot Consultoria', href: LINK_SCOT, alt: 'Scot Consultoria', largura: '121', altura: '45' },
    { nome: 'Confina Brasil', href: LINK_CONFINA, alt: 'Confina Brasil', largura: '201', altura: '54' },
  ];

  it('os endereços são os do cliente', () => {
    expect(LINK_SCOT).toBe('https://www.scotconsultoria.com.br/');
    expect(LINK_CONFINA).toBe('https://confinabrasil.com/');
  });

  for (const c of casos) {
    it(`${c.nome}: link com nome acessível que diz o destino, nova aba e rel seguro`, () => {
      render(<Cabecalho />);
      const link = screen.getByRole('link', { name: `${c.nome} (abre o site em nova aba)` });
      expect(link).toHaveAttribute('href', c.href);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link.getAttribute('rel')).toMatch(/\bnoopener\b/);
      expect(link.getAttribute('rel')).toMatch(/\bnoreferrer\b/);
      // o nome acessível contém o alt da imagem (não duplica a leitura)
      const img = within(link).getByRole('img', { name: c.alt });
      expect(img).toHaveAttribute('alt', c.alt);
      expect(img).toHaveAttribute('width', c.largura);
      expect(img).toHaveAttribute('height', c.altura);
      expect(img.className).toMatch(/\bh-10\b.*\bsm:h-12\b/);
      expect(img.className).toMatch(/\bw-auto\b/);
      // alvo de toque ≥ 44 px (min-h-11)
      expect(link.className).toMatch(/\bmin-h-11\b/);
    });
  }

  it('só há esses dois links no cabeçalho, alcançáveis pelo teclado na ordem Confina Brasil, Scot', async () => {
    const u = userEvent.setup();
    render(<Cabecalho />);
    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual([LINK_CONFINA, LINK_SCOT]);
    await u.tab();
    expect(links[0]).toHaveFocus();
    await u.tab();
    expect(links[1]).toHaveFocus();
  });
});

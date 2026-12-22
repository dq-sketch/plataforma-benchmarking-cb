import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../src/App';
import { renderizarAppAberto } from './ajuda-figuras';

describe('rodapé: faixa verde sem texto', () => {
  it('há um só rodapé, no fim da página, depois do <main>', () => {
    const { container } = renderizarAppAberto();
    const rodapes = container.querySelectorAll('footer');
    expect(rodapes).toHaveLength(1);
    expect(container.querySelector('main')!.compareDocumentPosition(rodapes[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.lastElementChild).toBe(rodapes[0]);
    expect(rodapes[0].classList.contains('area-verde')).toBe(true);
  });

  it('não traz o aviso "Sobre os dados" nem o crédito "Releitura visual…" (removidos a pedido do cliente), nem texto substituto', () => {
    const { container } = render(<App />);
    const rodape = container.querySelector('footer')!;
    expect(rodape.textContent?.trim()).toBe('');
    expect(rodape.querySelectorAll('p')).toHaveLength(0);
    const pagina = document.body.textContent ?? '';
    expect(pagina).not.toMatch(/Sobre os dados/);
    expect(pagina).not.toMatch(/Releitura visual dos resultados/);
    expect(pagina).not.toMatch(/inteiramente\s+deles/);
  });

  it('não tem links nem endereços externos (o botão do benchmarking completo é de outra tarefa)', () => {
    const { container } = render(<App />);
    const rodape = container.querySelector('footer')!;
    expect(rodape.querySelectorAll('img, iframe, script, link')).toHaveLength(0);
    expect(rodape.innerHTML).not.toMatch(/https?:|\/\/|src=/i);
  });

  it('mantém o espaço inferior para o botão "Topo" não cobrir nada', () => {
    const { container } = render(<App />);
    const miolo = container.querySelector('footer > div')!;
    expect(miolo.className).toMatch(/\bpb-24\b/);
  });
});

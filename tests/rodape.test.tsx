import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../src/App';
import { renderizarAppAberto } from './ajuda-figuras';

describe('rodapé: faixa verde só com o botão do benchmarking completo', () => {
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
    expect(rodape.textContent?.trim()).toBe('Acessar benchmarking completo'); // só o texto do botão
    expect(rodape.querySelectorAll('p')).toHaveLength(0);
    const pagina = document.body.textContent ?? '';
    expect(pagina).not.toMatch(/Sobre os dados/);
    expect(pagina).not.toMatch(/Releitura visual dos resultados/);
    expect(pagina).not.toMatch(/inteiramente\s+deles/);
  });

  it('tem só um link, o do benchmarking completo (nova aba); nada de imagem, iframe, script ou outro endereço', () => {
    const { container } = render(<App />);
    const rodape = container.querySelector('footer')!;
    expect(rodape.querySelectorAll('img, iframe, script, link')).toHaveLength(0);
    const links = rodape.querySelectorAll('a');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('https://materiais.confinabrasil.com/baixar-benchmarking-cb-2026');
    expect(links[0].getAttribute('target')).toBe('_blank');
    expect(links[0].getAttribute('rel')).toBe('noopener noreferrer');
    expect(rodape.innerHTML.match(/https?:\/\/[^"\s]+/g)).toEqual(['https://materiais.confinabrasil.com/baixar-benchmarking-cb-2026']);
  });

  it('mantém o espaço inferior para o botão "Voltar ao topo" não cobrir nada', () => {
    const { container } = render(<App />);
    const miolo = container.querySelector('footer > div')!;
    expect(miolo.className).toMatch(/\bpb-24\b/);
  });
});

import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../src/App';
import { AVISO_DADOS } from '../src/components/Rodape';
import { renderizarAppAberto } from './ajuda-figuras';

const AVISO_EXATO =
  'Sobre os dados: os indicadores técnicos e os custos (tópico 3.6), exceto a mortalidade, foram conferidos com o ' +
  'relatório oficial do Benchmarking Confina Brasil 2026. Os demais temas e a mortalidade reproduzem a releitura em ' +
  'gráficos do estudo e ainda serão conferidos com o relatório.';

const norm = (t: string) => t.replace(/\s+/g, ' ').trim();

describe('rodapé: aviso de integridade dos dados e crédito', () => {
  it('há um só rodapé, no fim da página, e o aviso aparece uma única vez com o texto exato', () => {
    const { container } = renderizarAppAberto(); // com as figuras na tela, o aviso continua sendo só o do rodapé
    const rodapes = container.querySelectorAll('footer');
    expect(rodapes).toHaveLength(1);
    expect(AVISO_DADOS).toBe(AVISO_EXATO);
    const avisos = [...container.querySelectorAll('p')].filter((p) => norm(p.textContent ?? '').startsWith('Sobre os dados:'));
    expect(avisos).toHaveLength(1);
    expect(norm(avisos[0].textContent ?? '')).toBe(AVISO_EXATO);
    expect(rodapes[0].contains(avisos[0])).toBe(true);
    // o rodapé é o último bloco da página, depois do <main>
    expect(container.querySelector('main')!.compareDocumentPosition(rodapes[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.lastElementChild).toBe(rodapes[0]);
  });

  it('o crédito é o parágrafo final do HTML do cliente, palavra por palavra', () => {
    const html = readFileSync('docs/fonte/confina-brasil-2026-em-graficos.html', 'utf8');
    const m = html.match(/<p class=src style="text-align:center[^"]*">([^`]*?)<\/p>`/);
    expect(m, 'parágrafo final do HTML do cliente não encontrado').not.toBeNull();
    const doHtml = norm(m![1].replace(/<[^>]+>/g, ''));
    const { container } = render(<App />);
    const credito = container.querySelector('footer [data-testid="credito"]')!;
    expect(norm(credito.textContent ?? '')).toBe(doHtml);
    expect(doHtml).toContain('Scot Consultoria');
  });

  it('não tem links nem endereços externos', () => {
    const { container } = render(<App />);
    const rodape = container.querySelector('footer')!;
    expect(rodape.querySelectorAll('a, img, iframe, script, link')).toHaveLength(0);
    expect(rodape.innerHTML).not.toMatch(/https?:|\/\/|href=|src=/i);
  });
});

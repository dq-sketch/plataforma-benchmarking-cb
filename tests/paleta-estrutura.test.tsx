import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App';
import { TEMAS } from '../src/lib/temas';

beforeEach(() => window.sessionStorage.clear());

// Paleta equilibrada (Tarefa 12): o verde marca só a ESTRUTURA; a leitura longa fica sobre a página clara.
describe('onde o verde aparece (estrutura) e onde não aparece (leitura)', () => {
  it('cabeçalho, barra fixa, cabeça de cada tema, cartões de destaque e rodapé são áreas verdes', () => {
    const { container } = render(<App />);
    expect(container.querySelector('header')?.classList.contains('area-verde')).toBe(true);
    expect(container.querySelector('.barra-topo')?.classList.contains('area-verde')).toBe(true);
    expect(container.querySelector('footer')?.classList.contains('area-verde')).toBe(true);
    for (const t of TEMAS) {
      const cabeca = container.querySelector(`#${t.id} h2`)?.parentElement;
      expect(cabeca?.classList.contains('area-verde'), `cabeça do tema ${t.id}`).toBe(true);
    }
    expect(container.querySelectorAll('section[aria-labelledby] ul > li.area-verde').length).toBe(6);
  });

  it('o conteúdo principal (título, painel "Comece por você", busca) não é verde: a página é clara', () => {
    const { container } = render(<App />);
    const main = container.querySelector('main')!;
    expect(main.classList.contains('area-verde')).toBe(false);
    expect(main.querySelector('#comece')?.classList.contains('area-clara')).toBe(true);
    expect(main.querySelector('#busca')?.classList.contains('area-clara')).toBe(true);
    // fora das cabeças dos temas e dos cartões de destaque, nada dentro de <main> é área verde
    const verdes = [...main.querySelectorAll('.area-verde')].filter(
      (el) => !el.matches('li') && !el.closest('section[id]')?.matches(TEMAS.map((t) => `#${t.id}`).join(',')),
    );
    expect(verdes).toEqual([]);
  });
});

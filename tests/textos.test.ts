import { render } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { criarContexto, CHAVE_DO_HTML, linhaDoEstado } from '../src/lib/selecao';
import { Destaque, listaPt, porEstado } from '../src/lib/textos';
import { ESTADO_INICIAL, reduzir } from '../src/state/pagina';

function renderizar(no: ReactNode) {
  return render(createElement('p', null, no)).container.firstElementChild as HTMLElement;
}

describe('listaPt', () => {
  it('junta com vírgulas e "e" no fim, como o HTML do cliente', () => {
    expect(listaPt([])).toBe('');
    expect(listaPt(['GO'])).toBe('GO');
    expect(listaPt(['GO', 'TO'])).toBe('GO e TO');
    expect(listaPt(['GO', 'TO', 'MT'])).toBe('GO, TO e MT');
    expect(listaPt(['GO', 'TO', 'MT', 'PA'])).toBe('GO, TO, MT e PA');
  });
});

describe('Destaque', () => {
  it('é um span em negrito na cor de destaque do estado', () => {
    const p = renderizar(createElement(Destaque, null, 'GO'));
    const span = p.querySelector('span');
    expect(span).toHaveTextContent('GO');
    expect(span).toHaveClass('font-bold', 'text-destaque-estado');
  });
});

const TABELA = [
  ['GO', 1.8],
  ['RO*', 2.6],
  ['TO', 1.6],
] as const;

describe('porEstado', () => {
  const frase = (uf: string, r: readonly [string, number]) => `${uf} roda ${r[1]}.`;

  it('sem seleção: nada, ou o texto `nenhum`', () => {
    expect(renderizar(porEstado(TABELA, [], frase))).toHaveTextContent(/^$/);
    expect(renderizar(porEstado(TABELA, [], frase, ' Escolha um estado.')).textContent).toBe(' Escolha um estado.');
  });

  it('estados com linha: cada frase precedida de espaço, na ordem da seleção', () => {
    expect(renderizar(porEstado(TABELA, ['TO', 'GO'], frase)).textContent).toBe(' TO roda 1.6. GO roda 1.8.');
  });

  it('acha a linha mesmo com asterisco na tabela', () => {
    expect(renderizar(porEstado(TABELA, ['RO'], frase)).textContent).toBe(' RO roda 2.6.');
  });

  it('estado sem linha entre outros que têm: é omitido', () => {
    expect(renderizar(porEstado(TABELA, ['AC', 'GO'], frase)).textContent).toBe(' GO roda 1.8.');
  });

  it('nenhum selecionado com linha: "não aparece(m) neste recorte" com a lista em destaque', () => {
    const um = renderizar(porEstado(TABELA, ['AC'], frase));
    expect(um.textContent).toBe(' AC não aparece neste recorte.');
    expect(um.querySelector('span')).toHaveClass('text-destaque-estado');
    expect(renderizar(porEstado(TABELA, ['AC', 'RJ'], frase)).textContent).toBe(' AC e RJ não aparecem neste recorte.');
    expect(renderizar(porEstado(TABELA, ['AC', 'RJ', 'AL'], frase)).textContent).toBe(' AC, RJ e AL não aparecem neste recorte.');
  });

  it('o aviso de recorte ignora o texto `nenhum`', () => {
    expect(renderizar(porEstado(TABELA, ['AC'], frase, 'x')).textContent).toBe(' AC não aparece neste recorte.');
  });
});

describe('linhaDoEstado', () => {
  it('compara sem asterisco nem diferença de maiúsculas', () => {
    expect(linhaDoEstado(TABELA, 'ro')).toEqual(['RO*', 2.6]);
    expect(linhaDoEstado(TABELA, 'AC')).toBeUndefined();
  });
});

describe('criarContexto', () => {
  const D = { giros: [] };

  it('copia os estados e devolve o número do produtor só quando válido', () => {
    let e = reduzir(ESTADO_INICIAL, { tipo: 'alternarUf', uf: 'GO' });
    e = reduzir(e, { tipo: 'definirValor', chave: CHAVE_DO_HTML.giros, texto: '2,1' });
    e = reduzir(e, { tipo: 'definirValor', chave: CHAVE_DO_HTML.raio, texto: '0' });
    const ctx = criarContexto(e, D);
    expect(ctx.ufs).toEqual(['GO']);
    expect(ctx.ufs).not.toBe(e.ufs);
    expect(ctx.valor('giros')).toBe(2.1);
    expect(ctx.valor('raio')).toBeNull(); // zero não é valor
    expect(ctx.valor('eb')).toBeNull(); // vazio não é zero
    expect(ctx.valor('nao-existe')).toBeNull();
    expect(ctx.D).toBe(D);
  });

  it('toda chave do HTML aponta para um campo que existe', () => {
    const e = ESTADO_INICIAL;
    for (const k of Object.keys(CHAVE_DO_HTML)) expect(criarContexto(e, D).valor(k)).toBeNull();
    // um campo inexistente também dá null, então confere pela lista de campos
    return import('../src/data/campos').then(({ campoPorChave }) => {
      for (const [k, v] of Object.entries(CHAVE_DO_HTML)) expect(campoPorChave(v), k).toBeDefined();
    });
  });
});

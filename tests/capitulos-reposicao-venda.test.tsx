import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AVISO_FIGURA_QUEBRADA, Renderizador } from '../src/components/figuras/Renderizador';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { CORRECOES_TEXTO } from '../src/data/relatorio/correcoes-texto';
import { UFS } from '../src/data/indicadores';
import { faixaDePorte, LIMITES_DE_PORTE_5 } from '../src/lib/porte';
import { criarContexto } from '../src/lib/selecao';
import { ESTADO_INICIAL } from '../src/state/pagina';
import { COMPLETOS, ctxCom, dados, dadosCorrigidos, doHtml, estadoDoCenario, textoCorrido, textosDe } from './ajuda-figuras';

const ORDEM_REPOSICAO = ['Figura 36', 'Figura 37', 'Figura 38', 'Figura 39', 'Figura 40', 'Figura 41', 'Figura 19'];
const ORDEM_VENDA = ['Figura 47', 'Figura 48', 'Figura 49', 'Figura 66'];
const CAPITULOS: Record<string, string[]> = { reposicao: ORDEM_REPOSICAO, venda: ORDEM_VENDA };

const figura = (capitulo: string, nome: string) => {
  const f = figurasDoCapitulo(capitulo).find((x) => x.fig === nome);
  if (!f) throw new Error(`figura ausente: ${capitulo}:${nome}`);
  return f;
};
const bruta = (capitulo: string, nome: string) => dadosCorrigidos.figuras.find((x) => x.capitulo === capitulo && x.fig === nome)!;

// Texto que nunca pode aparecer (estimativas, "regra de bolso", acusação de erro).
const PROIBIDO = /confira|erro de digita|~\s?\d|\b25%|melhor que \d+%|pior que \d+%|estimad|regra de bolso|esperad|regress|R²|\breta\b/i;

/** Exceção nomeada: a conclusão da Figura 40 não porta a regressão do HTML; é este texto, feito só dos dados por faixa. */
const FIG40_BASE = 'Quanto maior o confinamento, mais longe ele precisa ir buscar boi: o raio médio vai de 285,6 km nos de até 2 mil cabeças a 579,8 km nos de mais de 20 mil.';
const FIG40_COM_CAPACIDADE = ' A sua capacidade (8.000 cab.) fica na faixa “5 a 10 mil”, em destaque no gráfico, onde o raio médio é de 401,5 km.';
const FIG40_COM_RAIO = ' O seu raio é de 431,0 km.';

describe('capítulos Reposição e Venda: registro', () => {
  for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
    it(`${capitulo}: figuras na ordem do HTML, com título e nota do figuras.json (corrigidos)`, () => {
      const lista = figurasDoCapitulo(capitulo);
      expect(lista.map((f) => f.fig)).toEqual(ordem);
      for (const f of lista) {
        expect(f.capitulo).toBe(capitulo);
        expect(f.titulo).toBe(bruta(capitulo, f.fig).titulo);
        expect(f.nota).toBe(bruta(capitulo, f.fig).nota ?? undefined);
        expect(f.nota ?? '').not.toMatch(PROIBIDO);
        expect(f.titulo).not.toMatch(PROIBIDO);
      }
    });
  }

  it('nenhuma chamada `custom` nestes capítulos (nada a recriar à mão além dos gráficos)', () => {
    for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
      for (const nome of ordem) expect(bruta(capitulo, nome).chamadas.map((c) => c.motor)).not.toContain('custom');
    }
  });
});

describe('paridade com o HTML (4 seleções x números do produtor vazios e preenchidos)', () => {
  for (const c of COMPLETOS) {
    describe(c.id, () => {
      const ctx = criarContexto(estadoDoCenario(c), dados.D);
      for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
        for (const nome of ordem) {
          const alvo = c.cartoes[`${capitulo}:${nome}`];
          if (nome === 'Figura 40') {
            it(`${capitulo}:${nome}: conclusão é a da exceção nomeada (sem regressão nem "esperado")`, () => {
              const esperado = FIG40_BASE + (c.me === 'preenchido' ? FIG40_COM_CAPACIDADE + FIG40_COM_RAIO : '');
              expect(textoCorrido(figura(capitulo, nome).conclusao(ctx))).toBe(esperado);
              // o HTML tinha a regressão: confirma que foi isso que trocamos
              expect(alvo.tk).toMatch(/R² = 0,89/);
            });
          } else {
            it(`${capitulo}:${nome}: conclusão igual ao texto do HTML`, () => {
              expect(textoCorrido(figura(capitulo, nome).conclusao(ctx))).toBe(doHtml(alvo.tk));
            });
          }
          it(`${capitulo}:${nome}: rótulos e valores do gráfico iguais aos do HTML`, () => {
            expect(textosDe(figura(capitulo, nome).grafico(ctx))).toBe(doHtml(alvo.grafico.join(' ')));
          });
        }
      }
    });
  }
});

describe('português: correções da lista única aplicadas', () => {
  const todas = COMPLETOS.filter((c) => c.me === 'preenchido');
  it('nenhum "No GO"/"No MT"... nem "%" solto nas conclusões dos dois capítulos', () => {
    for (const c of todas) {
      const ctx = criarContexto(estadoDoCenario(c), dados.D);
      for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
        for (const nome of ordem) {
          const t = textoCorrido(figura(capitulo, nome).conclusao(ctx));
          expect(t, `${capitulo}:${nome}`).not.toMatch(/\bNo [A-Z]{2}\b|\d %/);
          expect(t, `${capitulo}:${nome}`).not.toMatch(PROIBIDO);
        }
      }
    }
  });

  it('frases por estado usam "Em UF" (Figuras 36, 39, 19 e 47)', () => {
    const ctx = ctxCom(['GO', 'MT']);
    for (const [capitulo, nome] of [['reposicao', 'Figura 36'], ['reposicao', 'Figura 39'], ['reposicao', 'Figura 19'], ['venda', 'Figura 47']]) {
      const t = textoCorrido(figura(capitulo, nome).conclusao(ctx));
      expect(t, nome).toContain('Em GO');
      expect(t, nome).toContain('Em MT');
    }
  });

  it('a nota da Figura 40 não fala mais em "regra de bolso"; a correção está na lista, com motivo', () => {
    const c = CORRECOES_TEXTO.find((x) => x.id === 'nota-figura-40-sem-regra-de-bolso');
    expect(c?.motivo.length).toBeGreaterThan(10);
    expect(figura('reposicao', 'Figura 40').nota).toBe('Raio médio por faixa de capacidade estática. Sua faixa, se informada, aparece em vermelho.');
  });

  it('os textos estão sem erros conhecidos de acentuação e espaçamento (varredura dos textos mostrados)', () => {
    const textos: string[] = [];
    for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
      for (const nome of ordem) textos.push(figura(capitulo, nome).titulo, figura(capitulo, nome).nota ?? '');
    }
    for (const t of textos) {
      expect(t).not.toMatch(/ {2}| [,.;:]|[,;:][^\s\d]/);
    }
  });
});

describe('Figura 39: raio médio, com a barra "Você"', () => {
  const rotulos = (ctx: ReturnType<typeof ctxCom>) => {
    const { container } = render(<>{figura('reposicao', 'Figura 39').grafico(ctx)}</>);
    return [...container.querySelectorAll('[data-rotulo]')].map((e) => e.getAttribute('data-rotulo'));
  };

  it('sem raio digitado (vazio, zero, negativo ou texto) não há barra "Você"', () => {
    for (const v of [undefined, '', '0', '-5', 'abc']) {
      const r = rotulos(ctxCom([], v === undefined ? {} : { 'extras.raio': v }));
      expect(r, String(v)).not.toContain('Você');
      expect(r).toHaveLength(16);
    }
  });

  it('com raio 430, a barra "Você" entra entre ES (448) e TO (425), depois dos iguais', () => {
    const r = rotulos(ctxCom([], { 'extras.raio': '430' }));
    expect(r).toHaveLength(17);
    expect(r.indexOf('Você')).toBe(r.indexOf('TO') - 1);
    expect(r[r.indexOf('Você') - 1]).toBe('ES');
  });

  it('raio acima do maior e abaixo do menor: barra no topo e no fim, sem nenhum aviso', () => {
    expect(rotulos(ctxCom([], { 'extras.raio': '900' }))[0]).toBe('Você');
    const r = rotulos(ctxCom([], { 'extras.raio': '100' }));
    expect(r.at(-1)).toBe('Você');
    render(<Renderizador figura={figura('reposicao', 'Figura 39')} ctx={ctxCom([], { 'extras.raio': '900' })} />);
    expect(screen.queryByText(AVISO_FIGURA_QUEBRADA)).toBeNull();
  });

  it('raio igual à média nacional na frase: "igual", nunca "0 km abaixo"', () => {
    const D = { ...dados.D, raio: [['XX', 431]] } as typeof dados.D;
    const ctx = { ...ctxCom(['XX']), D };
    const t = textoCorrido(figura('reposicao', 'Figura 39').conclusao(ctx));
    expect(t).toContain('Em XX o raio é de 431 km, igual à média nacional.');
  });
});

describe('Figura 40: raio por porte, sem estimativa', () => {
  // `capCls` do HTML: o limite pertence à faixa de baixo.
  it.each([
    [1, 0], [2000, 0], [2001, 1], [5000, 1], [5001, 2], [10000, 2], [10001, 3], [20000, 3], [20001, 4], [150000, 4],
    [0, -1], [-3, -1],
  ])('capacidade %i cai na faixa %i', (capacidade, faixa) => {
    expect(faixaDePorte(capacidade, LIMITES_DE_PORTE_5)).toBe(faixa);
  });
  it('sem capacidade, nenhuma faixa', () => {
    expect(faixaDePorte(null, LIMITES_DE_PORTE_5)).toBe(-1);
  });

  const abrir = (valores: Record<string, string> = {}, ufs: string[] = []) =>
    render(<>{figura('reposicao', 'Figura 40').grafico(ctxCom(ufs, valores))}</>).container;
  const faixasEmDestaque = (c: HTMLElement) => [...c.querySelectorAll('[data-destaque]')].map((e) => e.closest('div.grid')?.querySelector('[data-rotulo]')?.getAttribute('data-rotulo'));

  it('capacidade 3000 destaca só "2 a 5 mil"', () => {
    expect(faixasEmDestaque(abrir({ 'extras.capacidade': '3000' }))).toEqual(['2 a 5 mil']);
  });
  it('2000 fica em "Até 2 mil cab." e 25000 em "Acima de 20 mil"', () => {
    expect(faixasEmDestaque(abrir({ 'extras.capacidade': '2000' }))).toEqual(['Até 2 mil cab.']);
    expect(faixasEmDestaque(abrir({ 'extras.capacidade': '25000' }))).toEqual(['Acima de 20 mil']);
  });
  it('sem capacidade válida, nenhuma faixa em destaque (e estado selecionado não destaca nada aqui)', () => {
    for (const v of [undefined, '', '0', '-1', 'x']) {
      expect(faixasEmDestaque(abrir(v === undefined ? {} : { 'extras.capacidade': v }, ['GO', 'TO']))).toEqual([]);
    }
  });
  it('"Você" (raio) vem depois das 5 faixas, só com raio válido', () => {
    const rot = (c: HTMLElement) => [...c.querySelectorAll('[data-rotulo]')].map((e) => e.getAttribute('data-rotulo'));
    expect(rot(abrir({ 'extras.raio': '350' }))).toEqual(['Até 2 mil cab.', '2 a 5 mil', '5 a 10 mil', '10 a 20 mil', 'Acima de 20 mil', 'Você']);
    expect(rot(abrir({ 'extras.raio': '0' }))).toHaveLength(5);
    expect(rot(abrir())).toHaveLength(5);
  });
  it('raio sozinho não destaca faixa; capacidade sozinha não cria barra "Você"', () => {
    expect(faixasEmDestaque(abrir({ 'extras.raio': '350' }))).toEqual([]);
    expect(abrir({ 'extras.capacidade': '8000' }).querySelector('[data-voce]')).toBeNull();
  });
  it('cartão com capacidade e raio: sem "esperado", sem regressão, sem estimativa, sem aviso de erro', () => {
    render(<Renderizador figura={figura('reposicao', 'Figura 40')} ctx={ctxCom(['GO'], { 'extras.capacidade': '8000', 'extras.raio': '431' })} />);
    const t = screen.getByRole('article').textContent ?? '';
    expect(t).not.toMatch(PROIBIDO);
    expect(t).not.toContain(AVISO_FIGURA_QUEBRADA);
    expect(t).toContain('fica na faixa “5 a 10 mil”');
    expect(t).toContain('O seu raio é de 431,0 km.');
  });
  it('capacidade sem raio e raio sem capacidade: cada frase só com o seu número', () => {
    expect(textoCorrido(figura('reposicao', 'Figura 40').conclusao(ctxCom([], { 'extras.capacidade': '3000' })))).toBe(
      FIG40_BASE + ' A sua capacidade (3.000 cab.) fica na faixa “2 a 5 mil”, em destaque no gráfico, onde o raio médio é de 362,3 km.',
    );
    expect(textoCorrido(figura('reposicao', 'Figura 40').conclusao(ctxCom([], { 'extras.raio': '300' })))).toBe(FIG40_BASE + ' O seu raio é de 300,0 km.');
  });
});

describe('amostra reduzida: asterisco e legenda (Figuras 36, 39 e 47)', () => {
  it.each([
    ['reposicao', 'Figura 36', '* Estados com amostra reduzida: leia como indicativo.'],
    ['reposicao', 'Figura 39', '* Base amostral menor que quatro propriedades.'],
    ['venda', 'Figura 47', '* Base amostral menor que cinco propriedades.'],
  ])('%s %s: asterisco nos estados e a legenda aparece uma só vez (a da própria nota)', (capitulo, nome, nota) => {
    const f = figura(capitulo, nome);
    expect(f.nota).toBe(nota);
    render(<Renderizador figura={f} ctx={ctxCom([])} />);
    const t = screen.getByRole('article').textContent ?? '';
    expect(t.match(/\*\s*(Estados com amostra|Base amostral)/g)).toHaveLength(1);
    expect(t).toMatch(/[A-Z]{2}\*/);
  });
});

describe('nenhum cartão exibe erro (sem estado, os 17 estados, números do produtor extremos)', () => {
  const todos = UFS.map((u) => u.sigla);
  const cenarios: [string, string[], Record<string, string>][] = [
    ['sem estado, sem números', [], {}],
    ['17 estados, sem números', todos, {}],
    ['17 estados, capacidade e raio', todos, { 'extras.capacidade': '8000', 'extras.raio': '431' }],
    ['raio e capacidade enormes', ['GO'], { 'extras.capacidade': '900000', 'extras.raio': '99999' }],
    ['raio e capacidade minúsculos', ['AC', 'RJ'], { 'extras.capacidade': '1', 'extras.raio': '0,5' }],
  ];
  for (const [nome, ufs, valores] of cenarios) {
    it(nome, () => {
      for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
        for (const fig of ordem) {
          const { container, unmount } = render(<Renderizador figura={figura(capitulo, fig)} ctx={ctxCom(ufs, valores)} />);
          const t = container.textContent ?? '';
          expect(t, `${capitulo}:${fig}`).not.toContain(AVISO_FIGURA_QUEBRADA);
          expect(t.length, `${capitulo}:${fig}`).toBeGreaterThan(100);
          if (Object.keys(valores).length === 0) expect(container.querySelector('[data-voce]'), `${capitulo}:${fig}`).toBeNull();
          unmount();
        }
      }
    });
  }

  it('estado fora da tabela: "não aparece neste recorte" nas figuras por estado', () => {
    const ctx = ctxCom(['RJ']);
    expect(textoCorrido(figura('reposicao', 'Figura 19').conclusao(ctx))).toContain('RJ não aparece neste recorte.');
    expect(textoCorrido(figura('reposicao', 'Figura 39').conclusao(ctxCom(['RJ'])))).toContain('RJ não aparece neste recorte.');
  });
});

describe('figuras que precisam do próprio gráfico (o mapeador genérico não as desenha por completo)', () => {
  // Chaves `capitulo:fig`. Entram aqui as figuras que leem o número do produtor além do que o mapeador sabe (linha "Você"
  // montada no código do cartão, destaque da faixa de porte pela capacidade). A Task 12 completa a lista (Task 11: 72, 85 e 89 já registradas).
  const PRECISAM_DE_GRAFICO_PROPRIO = [
    'custos:Figura 60',
    'custos:Figura 65',
    'reposicao:Figura 39',
    'reposicao:Figura 40',
    'nutricao:Figura 72',
    'nutricao:Figura 85',
    'nutricao:Figura 89',
    'pessoas:Tabela 39',
    'pessoas:Figura 129',
  ];
  const ids = [...new Set(dadosCorrigidos.capitulos.map((c) => c.id))];

  it('toda figura da lista que já está registrada tem `graficoProprio`', () => {
    for (const chave of PRECISAM_DE_GRAFICO_PROPRIO) {
      const [capitulo, nome] = chave.split(':');
      const f = figurasDoCapitulo(capitulo).find((x) => x.fig === nome);
      if (f) expect(f.graficoProprio, chave).toBe(true);
    }
  });

  it('as da lista existem de verdade no figuras.json (lista velha falha) e leem o produtor (meKeys)', () => {
    for (const chave of PRECISAM_DE_GRAFICO_PROPRIO) {
      const [capitulo, nome] = chave.split(':');
      const b = dados.figuras.find((x) => x.capitulo === capitulo && x.fig === nome);
      expect(b, chave).toBeDefined();
      expect(ids).toContain(capitulo);
      if (capitulo !== 'custos' || nome !== 'Figura 60') expect(b?.meKeys?.length, chave).toBeGreaterThan(0);
    }
  });

  it('Figuras 39 e 40 estão registradas (não é uma lista vazia por engano)', () => {
    expect(figura('reposicao', 'Figura 39').graficoProprio).toBe(true);
    expect(figura('reposicao', 'Figura 40').graficoProprio).toBe(true);
  });

  it('o guarda pega o esquecimento: figura da lista definida sem `grafico` próprio ficaria sem a marca', () => {
    // A Figura 41 usa o mapeador genérico, então não tem a marca; se alguém a pusesse na lista sem `grafico`, o teste acima falharia.
    expect(figura('reposicao', 'Figura 41').graficoProprio).toBe(false);
  });

  it('ESTADO_INICIAL não traz número do produtor (sanidade do cenário "vazio")', () => {
    expect(ESTADO_INICIAL.valores).toEqual({});
  });
});

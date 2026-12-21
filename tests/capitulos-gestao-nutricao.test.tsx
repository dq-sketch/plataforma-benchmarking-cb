import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AVISO_FIGURA_QUEBRADA, Renderizador } from '../src/components/figuras/Renderizador';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { UFS } from '../src/data/indicadores';
import { criarContexto } from '../src/lib/selecao';
import { COMPLETOS, ctxCom, dados, dadosCorrigidos, doHtml, estadoDoCenario, textoCorrido, textosDe } from './ajuda-figuras';

const ORDEM_GESTAO = ['Figura 51', 'Figura 52', 'Figura 54', 'Figura 55'];
const ORDEM_NUTRICAO = ['Figura 71', 'Figura 72', 'Figura 73', 'Figura 74', 'Figura 75', 'Figura 80', 'Figura 81', 'Figura 83', 'Figura 85', 'Figura 87', 'Figura 89', 'Figura 90'];
const CAPITULOS: Record<string, string[]> = { gestao: ORDEM_GESTAO, nutricao: ORDEM_NUTRICAO };

const figura = (capitulo: string, nome: string) => {
  const f = figurasDoCapitulo(capitulo).find((x) => x.fig === nome);
  if (!f) throw new Error(`figura ausente: ${capitulo}:${nome}`);
  return f;
};
const bruta = (capitulo: string, nome: string) => dadosCorrigidos.figuras.find((x) => x.capitulo === capitulo && x.fig === nome)!;

/** Selos de posição ("melhor que…", "25% dos melhores") nunca aparecem; "25%" só como dado (Figs 51 e 54). */
const SEM_SELO = /melhor que|pior que|dos melhores|dos piores/i;

describe('capítulos Gestão e Nutrição: registro', () => {
  for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
    it(`${capitulo}: figuras na ordem do HTML, com título e nota do figuras.json (corrigidos)`, () => {
      const lista = figurasDoCapitulo(capitulo);
      expect(lista.map((f) => f.fig)).toEqual(ordem);
      for (const f of lista) {
        expect(f.capitulo).toBe(capitulo);
        expect(f.titulo).toBe(bruta(capitulo, f.fig).titulo);
        expect(f.nota).toBe(bruta(capitulo, f.fig).nota ?? undefined);
        expect(`${f.titulo} ${f.nota ?? ''}`).not.toMatch(/confira|erro de digita|estimad|regra de bolso/i);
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
          it(`${capitulo}:${nome}: conclusão igual ao texto do HTML`, () => {
            expect(textoCorrido(figura(capitulo, nome).conclusao(ctx))).toBe(doHtml(alvo.tk));
          });
          it(`${capitulo}:${nome}: rótulos e valores do gráfico iguais aos do HTML`, () => {
            expect(textosDe(figura(capitulo, nome).grafico(ctx))).toBe(doHtml(alvo.grafico.join(' ')));
          });
        }
      }
    });
  }
});

describe('Figura 54: automação do trato por estado', () => {
  const conclusao = (ufs: string[]) => textoCorrido(figura('gestao', 'Figura 54').conclusao(ctxCom(ufs)));

  it('PR (20%): terço mais tecnificado, à frente de 80,0% dos confinamentos', () => {
    expect(conclusao(['PR'])).toContain(
      'Em PR, 20,0% automatizam a distribuição do trato e 20,0% a mistura: quem já automatiza a distribuição está no terço mais tecnificado do estado, à frente de 80,0% dos confinamentos.',
    );
  });
  it('PA (33,3%) ainda é terço; limite de 34% e de 50% separam as três frases', () => {
    expect(conclusao(['PA'])).toContain('no terço mais tecnificado do estado, à frente de 66,7% dos confinamentos.');
    // sintético: 34,0 (terço), 34,1 (metade), 50,0 (metade), 50,1 (regra)
    const casos: [number, string][] = [
      [34, 'no terço mais tecnificado'],
      [34.1, 'na metade mais tecnificada'],
      [50, 'na metade mais tecnificada'],
      [50.1, 'automatizar já é a regra no estado'],
    ];
    for (const [v, trecho] of casos) {
      const ctx = { ...ctxCom(['XX']), D: { ...dados.D, auto: [['XX', v, 10]] } as typeof dados.D };
      expect(textoCorrido(figura('gestao', 'Figura 54').conclusao(ctx)), String(v)).toContain(trecho);
    }
  });
  it('GO (71,4%): "automatizar já é a regra" e atrás de 71,4%; estado sem dado avisa', () => {
    expect(conclusao(['GO'])).toContain('automatizar já é a regra no estado; quem ainda distribui o trato manualmente está atrás de 71,4% dos confinamentos.');
    expect(conclusao(['RJ'])).toContain('RJ não aparece neste recorte.');
  });
  it('nada nas frases fala do produtor', () => {
    expect(conclusao(['GO', 'TO', 'PR'])).not.toMatch(/você|sua |seu /i);
  });
  it('a tabela vem em ordem decrescente de distribuição, com os estados selecionados em destaque e MA*/ES* com asterisco', () => {
    const { container } = render(<>{figura('gestao', 'Figura 54').grafico(ctxCom(['PR', 'TO']))}</>);
    const rotulos = [...container.querySelectorAll('[data-rotulo]')].map((e) => e.getAttribute('data-rotulo'));
    expect(rotulos[0]).toBe('SP');
    expect(rotulos).toContain('MA*');
    expect(container.querySelectorAll('[data-destaque]')).toHaveLength(2); // um destaque por estado (PR e TO), cada um com as duas séries
  });
});

describe('Figura 72: volumoso e concentrado, com a linha "Você"', () => {
  const abrir = (valores: Record<string, string> = {}, ufs: string[] = []) =>
    render(<>{figura('nutricao', 'Figura 72').grafico(ctxCom(ufs, valores))}</>).container;
  const rotulos = (c: HTMLElement) => [...c.querySelectorAll('[data-rotulo]')].map((e) => e.getAttribute('data-rotulo'));

  it('volumoso 17,2: a linha "Você" entra logo depois de "Geral", com volumoso e concentrado', () => {
    const c = abrir({ 'extras.volumoso': '17,2' });
    const r = rotulos(c);
    expect(r.slice(0, 3)).toEqual(['Geral', 'Você', 'BA']);
    expect(r).toHaveLength(16);
    const voce = c.querySelector('[data-voce]')!;
    expect(voce.getAttribute('aria-label')).toBe('Você: Volumoso 17,2%, Concentrado 82,8%');
  });
  it('sem volumoso válido (vazio, 0, negativo, texto) não há linha "Você"', () => {
    for (const v of [undefined, '', '0', '-3', 'abc']) {
      const c = abrir(v === undefined ? {} : { 'extras.volumoso': v });
      expect(rotulos(c), String(v)).not.toContain('Você');
      expect(rotulos(c)).toHaveLength(15);
    }
  });
  it('volumoso acima de 100% não vira dieta: nem linha "Você" nem frase de concentrado negativo', () => {
    expect(rotulos(abrir({ 'extras.volumoso': '150' }))).not.toContain('Você');
    const t = textoCorrido(figura('nutricao', 'Figura 72').conclusao(ctxCom([], { 'extras.volumoso': '150' })));
    expect(t).not.toMatch(/sua dieta|-\d/);
  });
  it('volumoso 100%: concentrado 0,0% na frase e uma só parte na barra', () => {
    expect(textoCorrido(figura('nutricao', 'Figura 72').conclusao(ctxCom([], { 'extras.volumoso': '100' })))).toContain('A sua dieta tem 0,0% de concentrado.');
    const voce = abrir({ 'extras.volumoso': '100' }).querySelector('[data-voce]')!;
    expect(voce.querySelectorAll('[data-segmento]')).toHaveLength(1);
  });
  it('a frase da dieta do produtor usa o valor digitado: 17,2 → 82,8%', () => {
    expect(textoCorrido(figura('nutricao', 'Figura 72').conclusao(ctxCom([], { 'extras.volumoso': '17,2' })))).toContain('A sua dieta tem 82,8% de concentrado.');
  });
  it('estados selecionados em destaque (sem tocar na linha "Você")', () => {
    const c = abrir({ 'extras.volumoso': '17,2' }, ['GO', 'TO']);
    expect(c.querySelectorAll('[data-destaque]')).toHaveLength(2);
    expect(c.querySelectorAll('[data-voce]')).toHaveLength(1);
  });
});

describe('Figura 85: grão úmido por porte, com a faixa da capacidade em destaque', () => {
  const abrir = (valores: Record<string, string> = {}, ufs: string[] = []) =>
    render(<>{figura('nutricao', 'Figura 85').grafico(ctxCom(ufs, valores))}</>).container;
  const emDestaque = (c: HTMLElement) =>
    [...c.querySelectorAll('[data-destaque]')].map((e) => e.closest('div.grid')?.querySelector('[data-rotulo]')?.getAttribute('data-rotulo'));

  it.each([
    ['1', 'Até 2 mil cab.'],
    ['2000', 'Até 2 mil cab.'],
    ['2001', '2 a 5 mil'],
    ['5000', '2 a 5 mil'],
    ['8000', '5 a 10 mil'],
    ['10000', '5 a 10 mil'],
    ['10001', '10 a 20 mil'],
    ['20000', '10 a 20 mil'],
    ['20001', 'Acima de 20 mil'],
  ])('capacidade %s destaca só "%s"', (cap, faixa) => {
    expect(emDestaque(abrir({ 'extras.capacidade': cap }))).toEqual([faixa]);
  });
  it('sem capacidade válida, nada em destaque; estado selecionado não destaca faixa; nunca há barra "Você"', () => {
    for (const v of [undefined, '', '0', '-1', 'x']) {
      const c = abrir(v === undefined ? {} : { 'extras.capacidade': v }, ['GO']);
      expect(emDestaque(c), String(v)).toEqual([]);
    }
    expect(abrir({ 'extras.capacidade': '8000' }).querySelector('[data-voce]')).toBeNull();
  });
});

describe('Figura 89: tratos por dia, com o número de tratos do produtor em destaque', () => {
  const abrir = (valores: Record<string, string> = {}) => render(<>{figura('nutricao', 'Figura 89').grafico(ctxCom([], valores))}</>).container;
  const emDestaque = (c: HTMLElement) =>
    [...c.querySelectorAll('[data-destaque]')].map((e) => e.closest('div.grid')?.querySelector('[data-rotulo]')?.getAttribute('data-rotulo'));
  const conclusao = (valores: Record<string, string>) => textoCorrido(figura('nutricao', 'Figura 89').conclusao(ctxCom([], valores)));

  it.each([
    ['1', '1'],
    ['2', '2'],
    ['3', '3'],
    ['4', '4'],
    ['5', 'Mais de 4'],
    ['12', 'Mais de 4'],
    ['4,5', 'Mais de 4'],
  ])('tratos %s destaca "%s"', (t, barra) => {
    expect(emDestaque(abrir({ 'extras.tratos': t }))).toEqual([barra]);
  });
  it('número quebrado entre 1 e 4 (3,5) não destaca nenhuma barra; vazio, 0 e negativo também não', () => {
    for (const v of ['3,5', '', '0', '-2', 'abc']) expect(emDestaque(abrir({ 'extras.tratos': v })), v).toEqual([]);
  });
  it('nunca desenha barra "Você" (o HTML só pinta a barra); frase "Você faz N." só com valor válido', () => {
    expect(abrir({ 'extras.tratos': '4' }).querySelector('[data-voce]')).toBeNull();
    expect(conclusao({ 'extras.tratos': '4' })).toMatch(/Você faz 4\.$/);
    expect(conclusao({ 'extras.tratos': '0' })).not.toContain('Você');
    expect(conclusao({})).not.toContain('Você');
  });
});

describe('estados em destaque nas figuras por estado (Figs 80, 87, 72, 54)', () => {
  it('Figura 80: GO e TO destacados e a legenda "Outros*" explicada na nota (sem legenda duplicada)', () => {
    render(<Renderizador figura={figura('nutricao', 'Figura 80')} ctx={ctxCom(['GO', 'TO'])} />);
    const art = screen.getByRole('article');
    expect(art.querySelectorAll('[data-destaque]')).toHaveLength(2);
    const t = art.textContent ?? '';
    expect(t.match(/Estados com amostra reduzida/g)).toHaveLength(1);
    expect(t).toContain('* Outros: virginiamicina (3,4% no geral)');
  });
  it('Figura 87: destaque e a nota própria do asterisco, uma só vez', () => {
    render(<Renderizador figura={figura('nutricao', 'Figura 87')} ctx={ctxCom(['GO', 'AC'])} />);
    const art = screen.getByRole('article');
    expect(art.querySelectorAll('[data-destaque]')).toHaveLength(2);
    expect((art.textContent ?? '').match(/Estados com amostra reduzida/g)).toHaveLength(1);
  });
});

describe('português e proibidos', () => {
  it('correções conhecidas aplicadas (Fig 52: sem vírgula antes do "e"; Fig 54: um só "dois-pontos" por frase de estado)', () => {
    const t52 = textoCorrido(figura('gestao', 'Figura 52').conclusao(ctxCom([])));
    expect(t52).toContain('estação meteorológica em 29% e leitura de cocho por câmera em menos de 1%.');
    expect(t52).not.toContain('29%, e');
    const t54 = textoCorrido(figura('gestao', 'Figura 54').conclusao(ctxCom(['GO'])));
    expect(t54.match(/:/g)).toHaveLength(1);
  });

  it('nenhuma conclusão tem "No UF", "N %", estimativa, selo de posição ou acusação (8 cenários)', () => {
    for (const c of COMPLETOS) {
      const ctx = criarContexto(estadoDoCenario(c), dados.D);
      for (const [capitulo, ordem] of Object.entries(CAPITULOS)) {
        for (const nome of ordem) {
          const t = textoCorrido(figura(capitulo, nome).conclusao(ctx));
          expect(t, `${capitulo}:${nome}`).not.toMatch(/\bNo [A-Z]{2}\b|\d %/);
          expect(t, `${capitulo}:${nome}`).not.toMatch(/confira|erro de digita|~\s?\d|estimad|regra de bolso|esperad|regress/i);
          expect(t, `${capitulo}:${nome}`).not.toMatch(SEM_SELO);
        }
      }
    }
  });
  it('frases por estado usam "Em UF" (Figs 54, 72, 80 e 87)', () => {
    const ctx = ctxCom(['GO', 'MT']);
    for (const [capitulo, nome] of [['gestao', 'Figura 54'], ['nutricao', 'Figura 72'], ['nutricao', 'Figura 80'], ['nutricao', 'Figura 87']]) {
      const t = textoCorrido(figura(capitulo, nome).conclusao(ctx));
      expect(t, nome).toContain('Em GO');
      expect(t, nome).toContain('Em MT');
    }
  });
});

describe('nenhum cartão exibe erro (sem estado, os 17 estados, números do produtor extremos)', () => {
  const todos = UFS.map((u) => u.sigla);
  const cenarios: [string, string[], Record<string, string>][] = [
    ['sem estado, sem números', [], {}],
    ['17 estados, sem números', todos, {}],
    ['17 estados, capacidade, volumoso e tratos', todos, { 'extras.capacidade': '8000', 'extras.volumoso': '17,2', 'extras.tratos': '4' }],
    ['valores enormes', ['GO'], { 'extras.capacidade': '900000', 'extras.volumoso': '99999', 'extras.tratos': '99999' }],
    ['valores minúsculos', ['AC', 'RJ'], { 'extras.capacidade': '1', 'extras.volumoso': '0,1', 'extras.tratos': '0,5' }],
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
});

describe('guarda do gráfico próprio (Figs 72, 85 e 89 leem o produtor além do que o mapeador genérico desenha)', () => {
  it('registradas com `graficoProprio`; a Fig 87 e as demais usam o mapeador', () => {
    for (const nome of ['Figura 72', 'Figura 85', 'Figura 89']) expect(figura('nutricao', nome).graficoProprio, nome).toBe(true);
    for (const nome of ORDEM_NUTRICAO.filter((n) => !['Figura 72', 'Figura 85', 'Figura 89'].includes(n))) expect(figura('nutricao', nome).graficoProprio, nome).toBe(false);
    for (const nome of ORDEM_GESTAO) expect(figura('gestao', nome).graficoProprio, nome).toBe(false);
  });
});

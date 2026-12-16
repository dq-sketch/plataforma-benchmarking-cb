import { within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { tracoDaSerie } from '../src/components/graficos/Marcador';
import type { ChamadaMotor } from '../src/data/relatorio/tipos';
import { comUnidade, formatarNumero } from '../src/lib/formato';
import { descricaoDaLinha, ehDestaque, textoDoRotulo, valorProdutorValido } from '../src/lib/graficos';
import type { ContextoFigura } from '../src/lib/selecao';
import { contexto, dados, ME, SELECOES, desenhar } from './ajuda-figuras';

// Estes testes olham a ESTRUTURA do que o mapeador genérico desenha (destaque, cor/classe de série, larguras, máximo,
// "Você", linha abaixo do ponto), tudo derivado do `figuras.json`: nenhum número é digitado aqui. A paridade de TEXTO
// fica em desenhar.test.tsx.

interface Item {
  l?: string;
  uf?: string;
  c?: number;
  hl?: boolean;
  v: number | (number | null)[];
}
const rotuloDe = (i: Item) => textoDoRotulo(i.l ?? i.uf ?? '');
const destacado = (i: Item, ctx: ContextoFigura) => !!i.hl || ehDestaque(i.uf, ctx.ufs);
const classe = (el: Element, re: RegExp) => el.className.toString().match(re)?.[0] ?? null;
const BG = /\bbg-(?:serie-\d|voce|destaque-estado)(?![\w-])/;
const frac = (v: number, max: number) => Math.max(0, Math.min(1, v / max)).toFixed(4);
const css = (el: Element | null, nome: string) => (el as HTMLElement | null)?.style.getPropertyValue(nome);

const chamadasDe = (motor: ChamadaMotor['motor']) =>
  dados.figuras.flatMap((f) => f.chamadas.flatMap((c, i) => (c.motor === motor ? [{ f, c, i, nome: `${f.capitulo}:${f.fig} #${i}` }] : [])));

const CENARIOS = SELECOES.flatMap((ufs) => ME.map((me) => ({ ufs, me, id: `${ufs.join('+') || 'nenhum'}|${me}` })));

describe('barras (bars)', () => {
  for (const { f, c, nome } of chamadasDe('bars')) {
    const itens = c.args[0] as Item[];
    const o = (c.args[1] ?? {}) as { lw?: string; max?: number; avg?: { v: number; l: string }; meKey?: string };
    for (const cen of CENARIOS) {
      it(`${nome} (${f.titulo}) | ${cen.id}`, () => {
        const ctx = contexto(cen.ufs, cen.me);
        const dom = desenhar(c, ctx);
        const voce = o.meKey ? ctx.valor(o.meKey) : null;
        const temVoce = valorProdutorValido(voce);

        // destaque: itens com `hl` + itens de estado selecionado (o "Você" nunca é destaque de estado)
        expect(dom.querySelectorAll('[data-destaque]')).toHaveLength(itens.filter((i) => destacado(i, ctx)).length);
        expect(dom.querySelectorAll('[data-voce]')).toHaveLength(temVoce ? 1 : 0);

        // cor de cada barra: série `c` (0 se ausente), destaque ou "Você"
        const esperado = itens.map((i) => `${rotuloDe(i)}|${destacado(i, ctx) ? 'bg-destaque-estado' : `bg-serie-${i.c ?? 0}`}`);
        if (temVoce) esperado.push('Você|bg-voce');
        const obtido = [...dom.querySelectorAll('[data-rotulo]')].map((r) => {
          const barra = r.parentElement?.querySelector('[data-preenchimento]');
          return `${r.getAttribute('data-rotulo')}|${barra ? classe(barra, BG) : '?'}`;
        });
        expect(obtido.sort()).toEqual(esperado.sort());

        // largura da coluna dos rótulos
        expect(css(dom.querySelector('[style*="--lw"]'), '--lw')).toBe(o.lw ?? '40%');

        // máximo do eixo: o gravado (que cresce com o produtor) ou o maior valor + 4%
        const valores = itens.map((i) => i.v as number);
        const todos = temVoce ? [...valores, voce] : valores;
        const max = o.max !== undefined ? (temVoce ? Math.max(o.max, voce * 1.04) : o.max) : Math.max(...todos, o.avg?.v ?? 0) * 1.04;
        const fracs = [...dom.querySelectorAll('[data-preenchimento]')].map((b) => css(b, '--frac'));
        expect(fracs.sort()).toEqual(todos.map((v) => frac(v, max)).sort());
        if (o.avg) {
          const medias = [...dom.querySelectorAll('[data-media]')].map((m) => css(m, '--frac'));
          expect(medias).toEqual(Array(todos.length).fill(frac(o.avg.v, max)));
        }
      });
    }
  }
});

describe('barras: `hl` e série vindos do HTML (o JSON gravado não traz `hl` ligado, então fica sintético)', () => {
  const chamada = (itens: object[]): ChamadaMotor => ({ motor: 'bars', args: [itens, { unit: '', dec: 1 }] });
  const ctx = contexto(['GO'], 'vazio');

  it('item com `hl` é destaque mesmo sem estado selecionado; série `c` pinta a barra', () => {
    const dom = desenhar(
      chamada([
        { l: 'A', v: 1, hl: true, c: 2 },
        { l: 'B', v: 2, c: 3 },
        { l: 'GO', v: 3, uf: 'GO', c: 1 },
      ]),
      ctx,
    );
    expect(dom.querySelectorAll('[data-destaque]')).toHaveLength(2);
    const cores = Object.fromEntries(
      [...dom.querySelectorAll('[data-rotulo]')].map((r) => [r.getAttribute('data-rotulo'), classe(r.parentElement!.querySelector('[data-preenchimento]')!, BG)]),
    );
    expect(cores).toEqual({ A: 'bg-destaque-estado', B: 'bg-serie-3', GO: 'bg-destaque-estado' });
  });

  it('grupos e empilhado: item com `hl` é destaque', () => {
    const g = desenhar({ motor: 'groups', args: [[{ l: 'A', v: [1, 2], hl: true }, { l: 'B', v: [3, 4] }], ['S1', 'S2'], {}] }, ctx);
    expect(g.querySelectorAll('[data-destaque]')).toHaveLength(1);
    const e = desenhar({ motor: 'stack', args: [[{ l: 'A', v: [60, 40], hl: true }, { l: 'B', v: [30, 70] }], ['S1', 'S2'], {}] }, ctx);
    expect(e.querySelectorAll('[data-barra][data-destaque]')).toHaveLength(1);
  });
});

describe('grupos (groups)', () => {
  for (const { f, c, nome } of chamadasDe('groups')) {
    const itens = c.args[0] as (Item & { v: (number | null)[] })[];
    const series = c.args[1] as string[];
    const o = (c.args[2] ?? {}) as { cls?: number[]; lw?: string; max?: number };
    for (const cen of CENARIOS) {
      it(`${nome} (${f.titulo}) | ${cen.id}`, () => {
        const ctx = contexto(cen.ufs, cen.me);
        const dom = desenhar(c, ctx);
        const cor = (s: number) => `bg-serie-${o.cls?.[s] ?? s}`;

        expect(dom.querySelectorAll('[data-destaque]')).toHaveLength(itens.filter((i) => destacado(i, ctx)).length);
        // legenda e barras de cada série usam a cor de `cls`
        expect([...dom.querySelectorAll('[data-amostra]')].map((a) => classe(a, BG))).toEqual(series.map((_, s) => cor(s)));
        const preenchimentos = [...dom.querySelectorAll('[data-preenchimento]')];
        expect(preenchimentos.map((b) => classe(b, BG))).toEqual(itens.flatMap((i) => i.v.flatMap((v, s) => (v == null ? [] : [cor(s)]))));
        expect(css(dom.querySelector('[style*="--lw"]'), '--lw')).toBe(o.lw ?? '40%');
        // máximo do eixo
        const todos = itens.flatMap((i) => i.v.filter((v): v is number => v != null));
        const max = o.max ?? Math.max(...todos) * 1.04;
        expect(preenchimentos.map((b) => css(b, '--frac'))).toEqual(todos.map((v) => frac(v, max)));
      });
    }
  }
});

describe('empilhado (stack)', () => {
  for (const { f, c, nome } of chamadasDe('stack')) {
    const linhas = c.args[0] as (Item & { v: number[] })[];
    const series = c.args[1] as string[];
    const o = (c.args[2] ?? {}) as { cls?: number[]; lw?: string; abs?: number; min?: number; detail?: 'all' | 'hl' | 'none' };
    for (const cen of CENARIOS) {
      it(`${nome} (${f.titulo}) | ${cen.id}`, () => {
        const ctx = contexto(cen.ufs, cen.me);
        const dom = desenhar(c, ctx);
        const cor = (s: number) => `bg-serie-${o.cls?.[s] ?? s}`;

        expect(dom.querySelectorAll('[data-barra][data-destaque]')).toHaveLength(linhas.filter((l) => destacado(l, ctx)).length);
        expect([...dom.querySelectorAll('[data-amostra]')].map((a) => classe(a, BG))).toEqual(series.map((_, s) => cor(s)));
        const segmentos = [...dom.querySelectorAll('[data-segmento]')];
        const positivos = linhas.flatMap((l) => l.v.flatMap((v, s) => (v > 0 ? [{ v, s }] : [])));
        expect(segmentos.map((s) => classe(s, BG))).toEqual(positivos.map(({ s }) => cor(s)));
        expect(css(dom.querySelector('[style*="--lw"]'), '--lw')).toBe(o.lw ?? '3.4em');
        // número dentro do segmento só se couber (mínimo `min`, em % da barra ou do `abs`)
        const minimo = o.min ?? 13;
        expect(segmentos.map((s) => s.textContent !== '')).toEqual(positivos.map(({ v }) => (o.abs ? (v / o.abs) * 100 : v) >= minimo));
        // total à direita só com `abs`
        expect(dom.querySelectorAll('[data-total]')).toHaveLength(o.abs ? linhas.length : 0);
        // detalhe: `all` em todas as linhas, `none` em nenhuma, padrão/`hl` só nas de destaque
        const comValor = linhas.filter((l) => l.v.some((v) => v > 0));
        const esperadoDetalhe = o.detail === 'all' ? comValor.length : o.detail === 'none' ? 0 : comValor.filter((l) => destacado(l, ctx)).length;
        expect(dom.querySelectorAll('[data-detalhe]')).toHaveLength(esperadoDetalhe);
      });
    }
  }
});

describe('linha (line)', () => {
  for (const { f, c, nome } of chamadasDe('line')) {
    const eixoX = c.args[0] as string[];
    const series = c.args[1] as { n: string; c: number; v: number[]; below?: boolean[] }[];
    const o = c.args[2] as { aria?: string; dec: number; unit?: string };
    it(`${nome} (${f.titulo})`, () => {
      const ctx = contexto([], 'vazio');
      const dom = desenhar(c, ctx);
      expect(dom.querySelector('svg[role="img"]')?.getAttribute('aria-label')).toBe(
        o.aria ?? descricaoDaLinha(eixoX, series.map((s) => ({ nome: s.n, valores: s.v })), o.dec, o.unit ?? ''),
      );
      const grupos = [...dom.querySelectorAll('[data-serie-marcadores]')];
      expect(grupos).toHaveLength(series.length);
      // cor do traço de cada série
      series.forEach((s, j) => {
        expect(grupos[j].parentElement?.querySelector('[data-serie-linha]')?.getAttribute('class')).toContain(tracoDaSerie(s.c));
      });
      // `below`: o valor do ponto desce para baixo dele; os demais ficam onde estão (comparado com o mesmo gráfico sem `below`)
      const semBelow: ChamadaMotor = { motor: 'line', args: [eixoX, series.map(({ below: _b, ...resto }) => resto), o] };
      const ys = (raiz: HTMLElement) =>
        [...raiz.querySelectorAll('[data-serie-marcadores]')].map((g) => [...g.querySelectorAll('[data-ponto-rotulo]')].map((t) => Number(t.getAttribute('y'))));
      const com = ys(dom);
      const sem = ys(desenhar(semBelow, ctx));
      let desceu = 0;
      let marcados = 0;
      series.forEach((s, j) =>
        s.v.forEach((_, i) => {
          if (s.below?.[i]) {
            marcados++;
            expect(com[j][i]).toBeGreaterThanOrEqual(sem[j][i]);
            if (com[j][i] > sem[j][i]) desceu++;
          } else {
            expect(com[j][i]).toBe(sem[j][i]);
          }
        }),
      );
      if (marcados > 0) expect(desceu).toBeGreaterThan(0);
    });
  }
});

describe('rosca (donut)', () => {
  for (const { f, c, nome } of chamadasDe('donut')) {
    const partes = c.args[0] as { l: string; v: number; c: number }[];
    it(`${nome} (${f.titulo})`, () => {
      const dom = desenhar(c, contexto([], 'vazio'));
      expect([...dom.querySelectorAll('[data-amostra]')].map((a) => classe(a, BG))).toEqual(partes.map((p) => `bg-serie-${p.c}`));
      expect([...dom.querySelectorAll('[data-arco]')].map((a) => a.getAttribute('class'))).toEqual(
        partes.filter((p) => p.v > 0).map((p) => tracoDaSerie(p.c)),
      );
    });
  }
});

describe('réguas (ranges)', () => {
  for (const { f, c, nome } of chamadasDe('ranges')) {
    const linhas = c.args[0] as { l: string; min: number; mean: number; med: number; max: number; u: string; d: number; k?: string }[];
    for (const cen of CENARIOS) {
      it(`${nome} (${f.titulo}) | ${cen.id}`, () => {
        const ctx = contexto(cen.ufs, cen.me);
        const dom = desenhar(c, ctx);
        const grupos = [...dom.querySelectorAll('[role="group"]')] as HTMLElement[];
        expect(grupos).toHaveLength(linhas.length);
        linhas.forEach((r, i) => {
          const g = within(grupos[i]);
          const n = (x: number) => comUnidade(formatarNumero(x, r.d), r.u);
          // faixa, mediana e média com os valores da linha (não trocados entre si)
          expect(g.getByRole('img', { name: /^Mediana:/ })).toHaveAccessibleName(`Mediana: ${n(r.med)}`);
          expect(g.getByRole('img', { name: /^Média:/ })).toHaveAccessibleName(`Média: ${n(r.mean)}`);
          expect(g.getByRole('img', { name: /^Mínimo a máximo:/ })).toHaveAccessibleName(
            `Mínimo a máximo: ${formatarNumero(r.min, r.d)} a ${n(r.max)}`,
          );
          // "Você": só quando a linha tem `k` e o produtor digitou um número válido
          const meu = r.k ? ctx.valor(r.k) : null;
          const voces = grupos[i].querySelectorAll('[data-marcador="voce"]');
          expect(voces).toHaveLength(valorProdutorValido(meu) ? 1 : 0);
        });
      });
    }
  }

  it('há réguas com número do produtor e sem ele nos dados reais (o teste não é vazio)', () => {
    const k = chamadasDe('ranges').flatMap(({ c }) => (c.args[0] as { k?: string }[]).flatMap((r) => (r.k ? [r.k] : [])));
    expect(k.length).toBeGreaterThan(0);
    expect(k.some((x) => valorProdutorValido(contexto([], 'preenchido').valor(x)))).toBe(true);
    expect(k.every((x) => !valorProdutorValido(contexto([], 'vazio').valor(x)))).toBe(true);
  });
});

describe('faixas (spans)', () => {
  for (const { f, c, nome } of chamadasDe('spans')) {
    const linhas = c.args[0] as { uf: string; min: number; mean: number; max: number }[];
    const o = c.args[1] as { u: string; d: number; k?: string };
    for (const cen of CENARIOS) {
      it(`${nome} (${f.titulo}) | ${cen.id}`, () => {
        const ctx = contexto(cen.ufs, cen.me);
        const dom = desenhar(c, ctx);
        const externas = [...dom.querySelectorAll('[data-faixa-linha-externa]')];
        expect(externas).toHaveLength(linhas.length);
        // estado selecionado
        expect(dom.querySelectorAll('[data-faixa-linha-externa][data-destaque]')).toHaveLength(linhas.filter((l) => ehDestaque(l.uf, ctx.ufs)).length);
        externas.forEach((e, i) => expect(e.hasAttribute('data-destaque')).toBe(ehDestaque(linhas[i].uf, ctx.ufs)));
        // traço do "Você" em todas as linhas, só com `k` e número válido
        const meu = o.k ? ctx.valor(o.k) : null;
        expect(dom.querySelectorAll('[data-voce-faixa]')).toHaveLength(valorProdutorValido(meu) ? linhas.length : 0);
        // mín., máx. e média de cada linha
        const n = (x: number) => comUnidade(formatarNumero(x, o.d), o.u);
        linhas.forEach((l, i) => {
          expect(externas[i].querySelector('[data-faixa-linha]')?.getAttribute('aria-label')).toContain(
            `${l.uf}${ehDestaque(l.uf, ctx.ufs) ? ', selecionado' : ''}: de ${n(l.min)} a ${n(l.max)}, média ${n(l.mean)}`,
          );
        });
      });
    }
  }

  it('um caso com número do produtor válido mostra o traço "Você" nas faixas de mortalidade', () => {
    const { c } = chamadasDe('spans').find(({ nome }) => nome.startsWith('indices:Tabela 38'))!;
    const dom = desenhar(c, contexto([], 'preenchido'));
    expect(dom.querySelectorAll('[data-voce-faixa]').length).toBeGreaterThan(0);
    expect(dom.textContent).toContain('Você');
    expect(desenhar(c, contexto([], 'vazio')).textContent).not.toContain('Você');
  });
});

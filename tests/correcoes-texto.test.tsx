import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { figurasDoCapitulo } from '../src/components/figuras/registro';
import { Renderizador } from '../src/components/figuras/Renderizador';
import { METRICAS_POR_ESTADO } from '../src/components/figuras/por-estado';
import { CORRECOES_TEXTO, corrigirDados, corrigirTexto } from '../src/data/relatorio/correcoes-texto';
import figurasJson from '../src/data/relatorio/figuras.json';
import { CHAVE_ARMAZENAMENTO } from '../src/state/pagina';
import { CENARIOS, COMPLETOS, ctxCom, estadoDoCenario, renderizarAppAberto } from './ajuda-figuras';

/** Erros de português do HTML do cliente que nunca podem aparecer (cada um tem a correção na lista). */
const ERROS_CONHECIDOS: [string, RegExp][] = [
  ['em linha com da média', /em linha com da média/],
  ['igual da média', /igual da média/],
  ['igual que a média', /igual que a média/],
  ['"gmd" minúsculo', /\bgmd\b/],
  ['"gmc" minúsculo', /\bgmc\b/],
  ['"consumo de ms" minúsculo', /consumo de ms\b/],
  ['"No GO" com sigla de estado', /\bNo [A-Z]{2}\b/],
  ['percentual com espaço', /\d %/],
  ['vírgula antes do "e" na Figura 52', /em 29%, e leitura/],
  ['dois-pontos seguidos na Figura 54', /a regra no estado: quem/],
];

const html = readFileSync('docs/fonte/confina-brasil-2026-em-graficos.html', 'utf8');

/** Todo texto do HTML que o aplicativo pode mostrar: gabarito (conclusões e gráficos) e textos do figuras.json. */
const CORPUS = [
  ...CENARIOS.flatMap((c) => Object.values(c.cartoes).flatMap((k) => [k.tk, ...k.grafico])),
  JSON.stringify(figurasJson),
].join('\n');

describe('lista única de correções de texto', () => {
  it('ids únicos, com motivo, e cada `de` diferente do `para`', () => {
    expect(new Set(CORRECOES_TEXTO.map((c) => c.id)).size).toBe(CORRECOES_TEXTO.length);
    for (const c of CORRECOES_TEXTO) {
      expect(c.motivo.length, c.id).toBeGreaterThan(10);
      expect(String(c.de), c.id).not.toBe(c.para);
    }
  });

  it.each(CORRECOES_TEXTO.map((c) => [c.id, c] as const))('%s: o texto errado ainda existe no HTML (correção velha falha)', (_id, c) => {
    const achou = typeof c.de === 'string' ? CORPUS.includes(c.de) : new RegExp(c.de.source, c.de.flags.replace('g', '')).test(CORPUS);
    if (achou) return;
    expect(c.provaNoHtml, `${c.id}: nem no gabarito nem nos dados; precisa de provaNoHtml`).toBeTruthy();
    expect(html.includes(c.provaNoHtml!), `${c.id}: provaNoHtml não está no HTML`).toBe(true);
  });

  it('corrigirTexto aplica a lista (exemplos de cada tipo)', () => {
    expect(corrigirTexto('PR roda 2,1 giros, em linha com da média.')).toBe('PR roda 2,1 giros, em linha com a média.');
    expect(corrigirTexto('No GO, média de 0,43%, igual da média geral.')).toBe('Em GO, média de 0,43%, igual à média geral.');
    expect(corrigirTexto('A média geral de gmd é 1,60 kg/dia. PR: 55,8 % (igual que a média).')).toBe(
      'A média geral de GMD é 1,60 kg/dia. PR: 55,8% (igual à média).',
    );
    expect(corrigirTexto('A média geral de consumo de ms é 10,4')).toBe('A média geral de consumo de MS é 10,4');
    expect(corrigirTexto('no MT a média cai')).toBe('no MT a média cai'); // minúsculo e em outra frase: intacto
  });

  it('corrigirDados muda só textos (números e estrutura iguais) e só onde a lista manda', () => {
    const corrigido = corrigirDados(figurasJson);
    const mudancas: string[] = [];
    (function comparar(a: unknown, b: unknown, caminho: string) {
      if (typeof a === 'string') {
        if (a !== b) mudancas.push(caminho);
      } else if (Array.isArray(a)) {
        expect(Array.isArray(b)).toBe(true);
        a.forEach((x, i) => comparar(x, (b as unknown[])[i], `${caminho}[${i}]`));
      } else if (a && typeof a === 'object') {
        expect(Object.keys(b as object)).toEqual(Object.keys(a));
        for (const k of Object.keys(a)) comparar((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${caminho}.${k}`);
      } else {
        expect(b).toBe(a);
      }
    })(figurasJson, corrigido, '');
    expect(mudancas).toEqual([
      '.capitulos[0].abertura',
      '.figuras[0].titulo',
      '.figuras[0].nota',
      '.figuras[1].nota',
      '.figuras[3].nota', // Tabela por estado: a nota do "(–)"
      '.figuras[8].nota', // IEP, Tabela 24: sem a frase do "IEP pessoal" (exceção nomeada, Task 12)
      '.figuras[10].chamadas[1].args[0][0].l', // Tabelas 26 e 27: dieta R$ 12,81/dia (texto do relatório, revisão final)
      '.figuras[10].chamadas[1].args[0][2].l', // Tabelas 26 e 27: dieta R$ 12,61/dia
      '.figuras[15].chamadas[0].args[1][0]', // Figura 27: rótulo da legenda "Citado como critério" (decisão do cliente, 2026-12-22)
      '.figuras[16].chamadas[0].args[1][0]', // Figura 28: idem
      '.figuras[23].nota', // Figura 40: a nota da "regra de bolso" (exceção nomeada, Task 10)
    ]);
  });
});

describe('Figuras 27 e 28: rótulo de legenda (decisão do cliente, 2026-12-22)', () => {
  it.each(['Figura 27', 'Figura 28'])('%s mostra "Citado como critério" e "Principal critério", sem "Critérios citados" nem "dois principais"', (nome) => {
    const f = figurasDoCapitulo('manejo').find((x) => x.fig === nome)!;
    const { container } = render(<Renderizador figura={f} ctx={ctxCom([])} />);
    const legenda = [...container.querySelectorAll('li')].map((li) => li.textContent);
    expect(legenda).toContain('Citado como critério');
    expect(legenda).toContain('Principal critério');
    const t = container.textContent ?? '';
    expect(t).not.toContain('Critérios citados');
    expect(t).not.toContain('dois principais');
  });

  it('a correção troca só o rótulo exato: texto corrido em minúsculas e outras figuras ficam intactos', () => {
    expect(corrigirTexto('Critérios citados')).toBe('Citado como critério');
    expect(corrigirTexto('a soma dos percentuais dos critérios citados passa de 100%')).toBe('a soma dos percentuais dos critérios citados passa de 100%');
    expect(corrigirTexto('Principal critério')).toBe('Principal critério');
  });
});

function textoDoApp(): string {
  return document.querySelector('main')?.textContent ?? '';
}

describe('nenhum erro conhecido na tela (4 seleções x números do produtor vazios e preenchidos)', () => {
  for (const c of COMPLETOS) {
    it(`${c.id}: capítulos de manejo, índices, custos, reposição, venda, gestão, nutrição, sanidade, infraestrutura, pessoas e IEP inteiros`, () => {
      const e = estadoDoCenario(c);
      window.sessionStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify({ ...e, depreciacao: 'sim' }));
      renderizarAppAberto();
      for (const id of ['manejo', 'indices', 'custos', 'reposicao', 'venda', 'gestao', 'nutricao', 'sanidade', 'infra', 'pessoas', 'iep']) {
        const t = document.getElementById(id)!.textContent ?? '';
        expect(t.length, id).toBeGreaterThan(200);
        for (const [nome, re] of ERROS_CONHECIDOS) expect(t, `${id}: ${nome}`).not.toMatch(re);
      }
      window.sessionStorage.clear();
    });
  }

  it('Tabela por estado: os 8 indicadores de machos e de fêmeas, com estados em destaque (inclusive PR, que repete a média)', async () => {
    const user = userEvent.setup();
    const f = figurasDoCapitulo('indices').find((x) => x.fig === 'Tabela por estado')!;
    render(<Renderizador figura={f} ctx={ctxCom(['PR', 'GO', 'TO', 'SC', 'AC'], { 'machos.eb': '150' })} />);
    for (const grupo of ['Machos', 'Fêmeas']) {
      await user.click(screen.getByRole('button', { name: grupo }));
      for (const m of METRICAS_POR_ESTADO) {
        await user.click(screen.getByRole('button', { name: m.rotulo }));
        const t = screen.getByRole('article').textContent ?? '';
        for (const [nome, re] of ERROS_CONHECIDOS) expect(t, `${grupo} ${m.rotulo}: ${nome}`).not.toMatch(re);
        expect(t).toContain(`A média geral de ${m.naFrase}`);
      }
    }
  });

  it('Figura 34 com PR (exatamente na média) e a Tabela 38 com GO (média igual à geral) já saem corrigidas', () => {
    const fig34 = figurasDoCapitulo('manejo').find((f) => f.fig === 'Figura 34')!;
    const fig38 = figurasDoCapitulo('indices').find((f) => f.fig === 'Tabela 38')!;
    const ctx = ctxCom(['PR', 'GO']);
    const { container } = render(
      <>
        <p>{fig34.conclusao(ctx)}</p>
        <p>{fig38.conclusao(ctx)}</p>
      </>,
    );
    expect(container.textContent).toContain('PR roda 2,1 giros, em linha com a média.');
    expect(container.textContent).toContain('Em GO, média de 0,43%, igual à média geral.');
  });

  it('as aberturas e os títulos dos 11 capítulos e a barra de temas não trazem erro conhecido nem idade', () => {
    window.sessionStorage.clear();
    renderizarAppAberto();
    const topo = textoDoApp() + (document.querySelector('nav')?.textContent ?? '');
    for (const [nome, re] of ERROS_CONHECIDOS) expect(topo, nome).not.toMatch(re);
    expect(within(document.getElementById('indices')!).getByText(/O benchmarking de desempenho de machos e fêmeas confinados: peso, ganho,/)).toBeInTheDocument();
    for (const id of ['indices', 'custos']) expect(document.getElementById(id)!.textContent, id).not.toMatch(/\bidades?\b|\bmeses\b/i);
  });
});

describe('cor do marcador do produtor: o texto do cliente diz "losango dourado" (lista nomeada)', () => {
  it('a abertura de Índices técnicos e a conclusão da Tabela 20 não dizem mais "losango preto"', () => {
    expect(CORRECOES_TEXTO.some((c) => c.id === 'marcador-voce-losango-dourado' && c.motivo.length > 0)).toBe(true);
    renderizarAppAberto();
    expect(document.getElementById('indices')!.textContent).toContain('aparecem marcados com o losango dourado.');
    expect(document.body.textContent).not.toContain('losango preto');
  });
});

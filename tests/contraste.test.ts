import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { razaoContraste } from '../src/lib/contraste';

/** Lê as variáveis `--cor-*` do `src/index.css` real (resolvendo `var(--cor-x)` uma ou mais vezes). */
function lerCores(): Record<string, string> {
  const css = readFileSync('src/index.css', 'utf8');
  const brutas: Record<string, string> = {};
  for (const m of css.matchAll(/^\s*--(cor-[\w-]+)\s*:\s*([^;]+);/gm)) brutas[m[1]] = m[2].trim();
  const resolvidas: Record<string, string> = {};
  for (const nome of Object.keys(brutas)) {
    let valor = brutas[nome];
    for (let i = 0; i < 5; i++) {
      const ref = valor.match(/^var\(--(cor-[\w-]+)\)$/);
      if (!ref) break;
      valor = brutas[ref[1]];
    }
    resolvidas[nome] = valor;
  }
  return resolvidas;
}

const cores = lerCores();
const cor = (nome: string): string => {
  const valor = cores[`cor-${nome}`];
  if (!valor || !/^#[0-9a-f]{3,6}$/i.test(valor)) throw new Error(`--cor-${nome} ausente ou não é hex em src/index.css`);
  return valor;
};

describe('razaoContraste (WCAG)', () => {
  it('preto sobre branco é 21', () => {
    expect(razaoContraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });
  it('mesma cor é 1', () => {
    expect(razaoContraste('#BC7E36', '#bc7e36')).toBeCloseTo(1, 10);
  });
  it('é simétrica', () => {
    expect(razaoContraste('#1F4937', '#FEF9EF')).toBeCloseTo(razaoContraste('#FEF9EF', '#1F4937'), 10);
  });
  it('aceita #RGB e ignora maiúsculas', () => {
    expect(razaoContraste('#000', '#fff')).toBeCloseTo(21, 5);
  });
  it('recusa hex inválido com mensagem clara', () => {
    expect(() => razaoContraste('azul', '#FFFFFF')).toThrow(/cor inválida/i);
    expect(() => razaoContraste('#12345', '#FFFFFF')).toThrow(/cor inválida/i);
  });
});

describe('contraste das cores do tema (src/index.css)', () => {
  const textoSobreFundo: Array<[string, string, string]> = [
    ['texto creme sobre fundo escuro', 'texto', 'fundo'],
    ['texto creme sobre fundo escuro 2', 'texto', 'fundo-2'],
    ['texto creme sobre fundo escuro 3', 'texto', 'fundo-3'],
    ['dourado sobre fundo escuro', 'dourado', 'fundo'],
    ['dourado sobre fundo escuro 2', 'dourado', 'fundo-2'],
    ['dourado sobre fundo escuro 3', 'dourado', 'fundo-3'],
    ['bege (texto de apoio) sobre fundo escuro', 'bege', 'fundo'],
    ['bege (texto de apoio) sobre fundo escuro 2', 'bege', 'fundo-2'],
    ['texto escuro sobre creme', 'texto-escuro', 'grafico'],
    ['verde sobre creme', 'verde', 'grafico'],
    ['texto creme sobre verde (opção marcada, botão)', 'texto', 'verde'],
    ['texto de erro sobre creme', 'erro', 'grafico'],
    ['texto escuro sobre dourado (capítulo atual na barra)', 'texto-escuro', 'dourado'],
    ['texto branco sobre o botão de estado selecionado (coral)', 'rotulo-claro', 'destaque-estado'],
    ['rótulo do estado selecionado (coral) sobre creme', 'destaque-estado', 'grafico'],
    ['rótulo do estado selecionado (coral) sobre a faixa suave', 'destaque-estado', 'destaque-estado-suave'],
    ['texto de gráfico (tinta) sobre creme', 'tinta', 'grafico'],
    ['texto de gráfico (tinta) sobre a faixa suave do estado selecionado', 'tinta', 'destaque-estado-suave'],
    ...[0, 1, 2, 3, 4].map((i): [string, string, string] => [`número dentro do segmento da série ${i}`, `sobre-serie-${i}`, `serie-${i}`]),
  ];
  it.each(textoSobreFundo)('%s >= 4,5', (_rotulo, texto, fundo) => {
    expect(razaoContraste(cor(texto), cor(fundo))).toBeGreaterThanOrEqual(4.5);
  });

  const graficos: Array<[string, string, string]> = [
    ['cobre sobre creme', 'cobre', 'grafico'],
    ['linha dourada sobre fundo escuro', 'linha', 'fundo'],
    ['anel de foco dourado sobre fundo escuro', 'dourado', 'fundo'],
    ['anel de foco dourado sobre fundo escuro 2', 'dourado', 'fundo-2'],
    ['anel de foco das áreas claras sobre creme', 'foco-claro', 'grafico'],
    ['borda de campo (fundo-2) sobre creme', 'fundo-2', 'grafico'],
    ['borda de erro sobre creme', 'erro', 'grafico'],
    ['barra do estado selecionado (coral) sobre creme', 'destaque-estado', 'grafico'],
    ['barra do estado selecionado (coral) sobre a faixa suave', 'destaque-estado', 'destaque-estado-suave'],
    ['barra "Você" (preto-tinta) sobre creme', 'voce', 'grafico'],
    ['barra "Você" (preto-tinta) sobre a faixa suave', 'voce', 'destaque-estado-suave'],
    ['linha tracejada da média (tinta) sobre creme', 'tinta', 'grafico'],
    ['anel do "Você" (preto-tinta) sobre a faixa suave', 'voce', 'destaque-estado-suave'],
    ['série 0 sobre creme', 'serie-0', 'grafico'],
    ['série 1 sobre creme', 'serie-1', 'grafico'],
    ['série 2 sobre creme', 'serie-2', 'grafico'],
    ['série 3 sobre creme', 'serie-3', 'grafico'],
    ['série 4 sobre creme', 'serie-4', 'grafico'],
    ['série 0 sobre a faixa suave', 'serie-0', 'destaque-estado-suave'],
    ['série 1 sobre a faixa suave', 'serie-1', 'destaque-estado-suave'],
    ['série 2 sobre a faixa suave', 'serie-2', 'destaque-estado-suave'],
    ['série 3 sobre a faixa suave', 'serie-3', 'destaque-estado-suave'],
    ['série 4 sobre a faixa suave', 'serie-4', 'destaque-estado-suave'],
  ];
  it.each(graficos)('%s >= 3', (_rotulo, a, b) => {
    expect(razaoContraste(cor(a), cor(b))).toBeGreaterThanOrEqual(3);
  });

  it('.area-clara troca o anel de foco para --cor-foco-claro (no elemento e nos descendentes)', () => {
    const css = readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/\.area-clara\s*\{[^}]*background-color:\s*var\(--cor-grafico\)/);
    expect(css).toMatch(
      /\.area-clara:focus-visible\s*,\s*\.area-clara\s+:focus-visible\s*\{[^}]*outline-color:\s*var\(--cor-foco-claro\)/,
    );
  });

  it('"Você" (preto-tinta) é a mesma cor da tinta e não é a cor de destaque do estado', () => {
    expect(cor('voce').toUpperCase()).toBe(cor('tinta').toUpperCase());
    expect(cor('voce').toUpperCase()).not.toBe(cor('destaque-estado').toUpperCase());
  });

  it('as cinco cores de série são todas diferentes entre si e da cor de destaque', () => {
    const todas = [0, 1, 2, 3, 4].map((i) => cor(`serie-${i}`).toUpperCase());
    todas.push(cor('destaque-estado').toUpperCase(), cor('voce').toUpperCase());
    expect(new Set(todas).size).toBe(todas.length);
  });

  it('as cores do site estão exatamente como no plano', () => {
    expect(cor('fundo').toUpperCase()).toBe('#09171B');
    expect(cor('fundo-2').toUpperCase()).toBe('#1A2D33');
    expect(cor('fundo-3').toUpperCase()).toBe('#14272C');
    expect(cor('dourado').toUpperCase()).toBe('#DBBD8D');
    expect(cor('bege').toUpperCase()).toBe('#B39975');
    expect(cor('cobre').toUpperCase()).toBe('#BC7E36');
    expect(cor('verde').toUpperCase()).toBe('#1F4937');
    expect(cor('grafico').toUpperCase()).toBe('#FEF9EF');
  });
});

describe('superfície da frase de posição (.frase-voce, FraseVoce)', () => {
  const css = readFileSync('src/index.css', 'utf8');
  const bloco = css.match(/\.frase-voce\s*\{([^}]*)\}/)?.[1] ?? '';
  const mistura = bloco.match(/background-color:\s*color-mix\(in srgb,\s*var\(--cor-tinta\)\s*(\d+)%,\s*var\(--cor-grafico\)\)/);

  /** Cor opaca de `percentual`% da tinta sobre o creme (mistura em sRGB, como o color-mix do CSS). */
  function fundoDaFrase(): string {
    if (!mistura) throw new Error('.frase-voce deve ter fundo opaco: color-mix(in srgb, var(--cor-tinta) N%, var(--cor-grafico))');
    const t = Number(mistura[1]) / 100;
    const a = cor('tinta');
    const b = cor('grafico');
    const canal = (h: string, i: number) => Number.parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
    return `#${[0, 1, 2].map((i) => Math.round(canal(a, i) * t + canal(b, i) * (1 - t)).toString(16).padStart(2, '0')).join('')}`;
  }

  it('o fundo da frase é opaco (creme com tinta), nunca transparente sobre o fundo escuro do site', () => {
    expect(mistura).not.toBeNull();
    expect(bloco).not.toMatch(/transparent/);
  });

  const textos: Array<[string, string]> = [
    ['texto escuro (frase e selos intermediário, neutro, sem referência)', 'texto-escuro'],
    ['texto de erro (selo desfavorável)', 'erro'],
    ['verde (texto)', 'verde'],
    ['tinta (texto de gráfico)', 'tinta'],
  ];
  it.each(textos)('%s sobre o fundo da frase >= 4,5', (_r, texto) => {
    expect(razaoContraste(cor(texto), fundoDaFrase())).toBeGreaterThanOrEqual(4.5);
  });

  it('bordas dos selos (fundo-2, erro, verde) sobre o fundo da frase >= 3', () => {
    for (const borda of ['fundo-2', 'erro', 'verde']) {
      expect(razaoContraste(cor(borda), fundoDaFrase())).toBeGreaterThanOrEqual(3);
    }
  });
});

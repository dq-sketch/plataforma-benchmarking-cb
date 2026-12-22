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
    expect(razaoContraste('#D39136', '#d39136')).toBeCloseTo(1, 10);
  });
  it('é simétrica', () => {
    expect(razaoContraste('#1F4836', '#FFFFFF')).toBeCloseTo(razaoContraste('#FFFFFF', '#1F4836'), 10);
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
    // Página clara (Tarefa 12): leitura longa em texto preto sobre o fundo claro da página; verde só na estrutura.
    ['texto da página (preto) sobre o fundo claro da página', 'texto-pagina', 'pagina'],
    ['texto preto sobre o fundo claro da página', 'texto-escuro', 'pagina'],
    ['verde (links e botões principais) sobre o fundo claro da página', 'verde', 'pagina'],
    ['texto de erro sobre o fundo claro da página', 'erro', 'pagina'],
    ['rótulo do estado selecionado (coral) sobre o fundo claro da página', 'destaque-estado', 'pagina'],
    ['texto de gráfico (tinta) sobre o fundo claro da página', 'tinta', 'pagina'],
    ['texto branco sobre fundo verde', 'texto', 'fundo'],
    ['texto branco sobre fundo verde 2', 'texto', 'fundo-2'],
    ['texto branco sobre fundo verde 3', 'texto', 'fundo-3'],
    ['título dourado (texto grande do cabeçalho) sobre fundo verde 3', 'dourado', 'fundo-3'],
    ['texto preto sobre branco', 'texto-escuro', 'grafico'],
    ['verde sobre branco', 'verde', 'grafico'],
    ['texto branco sobre verde (opção marcada, botão)', 'texto', 'verde'],
    ['texto de erro sobre branco', 'erro', 'grafico'],
    ['texto preto sobre dourado (capítulo atual na barra)', 'texto-escuro', 'dourado'],
    ['texto e seta do botão "Voltar para o topo" sobre o fundo do botão', 'sobre-botao-topo', 'botao-topo'],
    ['texto e seta do botão "Voltar para o topo" sobre o fundo do botão ao passar o mouse (ouro-escuro)', 'sobre-botao-topo', 'ouro-escuro'],
    ['texto e seta do botão "Acessar benchmarking completo" sobre o fundo do botão', 'sobre-botao-benchmarking', 'botao-benchmarking'],
    ['texto e seta do botão "Acessar benchmarking completo" sobre o fundo do botão ao passar o mouse', 'sobre-botao-benchmarking', 'botao-benchmarking-hover'],
    ['texto preto sobre o ouro do "Você" (rótulo "Você" nas réguas)', 'texto-escuro', 'ouro'],
    ['texto preto sobre o ouro-escuro', 'texto-escuro', 'ouro-escuro'],
    ['texto preto sobre a faixa suave do "Você"', 'texto-escuro', 'voce-fundo'],
    ['texto de gráfico (tinta) sobre a faixa suave do "Você"', 'tinta', 'voce-fundo'],
    ['texto de erro sobre a faixa suave do "Você"', 'erro', 'voce-fundo'],
    ['verde sobre a faixa suave do "Você"', 'verde', 'voce-fundo'],
    ['texto branco sobre o botão de estado selecionado (coral)', 'rotulo-claro', 'destaque-estado'],
    ['rótulo do estado selecionado (coral) sobre branco', 'destaque-estado', 'grafico'],
    ['rótulo do estado selecionado (coral) sobre a faixa suave', 'destaque-estado', 'destaque-estado-suave'],
    ['texto de gráfico (tinta) sobre branco', 'tinta', 'grafico'],
    ['texto de gráfico (tinta) sobre a faixa suave do estado selecionado', 'tinta', 'destaque-estado-suave'],
    ...[0, 1, 2, 3, 4].map((i): [string, string, string] => [`número dentro do segmento da série ${i}`, `sobre-serie-${i}`, `serie-${i}`]),
  ];
  it.each(textoSobreFundo)('%s >= 4,5', (_rotulo, texto, fundo) => {
    expect(razaoContraste(cor(texto), cor(fundo))).toBeGreaterThanOrEqual(4.5);
  });

  const graficos: Array<[string, string, string]> = [
    // Página clara (Tarefa 12): bordas, anéis e apoios sobre o fundo claro e sobre o branco dos cartões.
    ['borda dos cartões e da busca (--cor-borda) sobre o fundo claro da página', 'borda', 'pagina'],
    ['borda dos cartões e da busca (--cor-borda) sobre o branco', 'borda', 'grafico'],
    ['borda dos botões e das opções (fundo-2) sobre o fundo claro da página', 'fundo-2', 'pagina'],
    ['borda de erro sobre o fundo claro da página', 'erro', 'pagina'],
    ['contorno tinta do botão "Voltar para o topo" sobre o fundo claro da página', 'tinta', 'pagina'],
    ['anel de foco tinta do botão "Voltar para o topo" sobre o fundo claro da página', 'tinta', 'pagina'],
    ['anel de foco do fundo claro (foco-claro) sobre a página', 'foco-claro', 'pagina'],
    ['anel de foco das áreas verdes (foco-verde) sobre fundo verde', 'foco-verde', 'fundo'],
    ['anel de foco das áreas verdes (foco-verde) sobre fundo verde 2', 'foco-verde', 'fundo-2'],
    ['anel de foco das áreas verdes (foco-verde) sobre fundo verde 3', 'foco-verde', 'fundo-3'],
    ['ouro-escuro (filete e apoio) sobre o fundo claro da página', 'ouro-escuro', 'pagina'],
    ['faixa dourada da barra de temas (linha) sobre fundo verde 3', 'linha', 'fundo-3'],
    ['item ativo da barra (dourado) sobre o fundo verde 3 da barra', 'dourado', 'fundo-3'],
    ['verde da cabeça dos temas (fundo) sobre o fundo claro da página', 'fundo', 'pagina'],
    ['dourado (gráfico) sobre fundo verde', 'dourado', 'fundo'],
    ['botão "Voltar para o topo" sobre o fundo verde da página', 'botao-topo', 'fundo'],
    ['botão "Voltar para o topo" sobre o fundo verde 3 (rodapé)', 'botao-topo', 'fundo-3'],
    ['contorno tinta do botão "Voltar para o topo" sobre o botão', 'tinta', 'botao-topo'],
    ['contorno tinta do botão "Voltar para o topo" sobre áreas brancas (figuras)', 'tinta', 'grafico'],
    ['anel de foco branco do botão "Voltar para o topo" sobre fundo verde', 'texto', 'fundo'],
    ['anel de foco branco do botão "Voltar para o topo" sobre fundo verde 3', 'texto', 'fundo-3'],
    ['anel de foco tinta do botão "Voltar para o topo" sobre o branco', 'tinta', 'grafico'],
    ['botão "Acessar benchmarking completo" (verde) sobre o fundo claro da página', 'botao-benchmarking', 'pagina'],
    ['botão "Acessar benchmarking completo" (verde) sobre o branco das figuras', 'botao-benchmarking', 'grafico'],
    ['contorno dourado do botão "Acessar benchmarking completo" sobre fundo verde', 'contorno-botao-benchmarking', 'fundo'],
    ['contorno dourado do botão "Acessar benchmarking completo" sobre fundo verde 2', 'contorno-botao-benchmarking', 'fundo-2'],
    ['contorno dourado do botão "Acessar benchmarking completo" sobre fundo verde 3 (rodapé)', 'contorno-botao-benchmarking', 'fundo-3'],
    ['anel de foco branco do botão "Acessar benchmarking completo" sobre fundo verde', 'texto', 'fundo'],
    ['anel de foco branco do botão "Acessar benchmarking completo" sobre fundo verde 3', 'texto', 'fundo-3'],
    ['dourado (gráfico) sobre fundo verde 2', 'dourado', 'fundo-2'],
    ['dourado (gráfico) sobre fundo verde 3', 'dourado', 'fundo-3'],
    ['ouro do "Você" sobre fundo verde', 'ouro', 'fundo'],
    ['linha dourada sobre fundo verde', 'linha', 'fundo'],
    ['linha dourada sobre fundo verde 3 (barra de temas)', 'linha', 'fundo-3'],
    ['anel de foco dourado sobre fundo verde', 'dourado', 'fundo'],
    ['anel de foco dourado sobre fundo verde 2', 'dourado', 'fundo-2'],
    ['anel de foco das áreas claras sobre branco', 'foco-claro', 'grafico'],
    ['ouro-escuro (apoio) sobre branco', 'ouro-escuro', 'grafico'],
    ['borda de campo (fundo-2) sobre branco', 'fundo-2', 'grafico'],
    ['borda de erro sobre branco', 'erro', 'grafico'],
    ['barra do estado selecionado (coral) sobre branco', 'destaque-estado', 'grafico'],
    ['barra do estado selecionado (coral) sobre a faixa suave', 'destaque-estado', 'destaque-estado-suave'],
    // O "Você" é dourado COM contorno preto-tinta: é o contorno (e o losango) que o separa do branco e da faixa suave.
    ['contorno do "Você" (tinta) sobre branco', 'tinta', 'grafico'],
    ['contorno do "Você" (tinta) sobre a faixa suave do "Você"', 'tinta', 'voce-fundo'],
    ['contorno do "Você" (tinta) sobre a faixa suave do estado selecionado', 'tinta', 'destaque-estado-suave'],
    ['preenchimento do "Você" (ouro) sobre o contorno preto-tinta', 'voce', 'tinta'],
    ['linha tracejada da média (tinta) sobre branco', 'tinta', 'grafico'],
    ['linha tracejada da média (tinta) sobre a faixa suave do "Você"', 'tinta', 'voce-fundo'],
    ['série 0 sobre branco', 'serie-0', 'grafico'],
    ['série 1 sobre branco', 'serie-1', 'grafico'],
    ['série 2 sobre branco', 'serie-2', 'grafico'],
    ['série 3 sobre branco', 'serie-3', 'grafico'],
    ['série 4 sobre branco', 'serie-4', 'grafico'],
    ['série 0 sobre a faixa suave do estado', 'serie-0', 'destaque-estado-suave'],
    ['série 1 sobre a faixa suave do estado', 'serie-1', 'destaque-estado-suave'],
    ['série 2 sobre a faixa suave do estado', 'serie-2', 'destaque-estado-suave'],
    ['série 3 sobre a faixa suave do estado', 'serie-3', 'destaque-estado-suave'],
    ['série 4 sobre a faixa suave do estado', 'serie-4', 'destaque-estado-suave'],
    ['série 0 sobre a faixa suave do "Você"', 'serie-0', 'voce-fundo'],
    ['série 1 sobre a faixa suave do "Você"', 'serie-1', 'voce-fundo'],
    ['série 2 sobre a faixa suave do "Você"', 'serie-2', 'voce-fundo'],
    ['série 3 sobre a faixa suave do "Você"', 'serie-3', 'voce-fundo'],
    ['série 4 sobre a faixa suave do "Você"', 'serie-4', 'voce-fundo'],
  ];
  it.each(graficos)('%s >= 3', (_rotulo, a, b) => {
    expect(razaoContraste(cor(a), cor(b))).toBeGreaterThanOrEqual(3);
  });

  it('o ouro do "Você" sozinho NÃO alcança 3:1 sobre branco: por isso o "Você" sempre leva contorno preto-tinta e losango', () => {
    expect(razaoContraste(cor('ouro'), cor('grafico'))).toBeLessThan(3);
    const css = readFileSync('src/index.css', 'utf8');
    const bloco = (seletor: string) => css.match(new RegExp(`${seletor.replace(/[.[\]]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
    expect(bloco('.marcador-voce')).toMatch(/border:[^;]*var\(--cor-tinta\)/);
    expect(bloco('.barra-voce')).toMatch(/border:[^;]*var\(--cor-tinta\)/);
    expect(bloco('.regua-voce')).toMatch(/border:[^;]*var\(--cor-tinta\)/);
    expect(bloco('.anel-voce')).toMatch(/outline:[^;]*var\(--cor-tinta\)/);
    expect(bloco('.faixa-voce')).toMatch(/outline:[^;]*var\(--cor-tinta\)/);
    expect(bloco('.legenda-faixa-voce')).toMatch(/outline:[^;]*var\(--cor-tinta\)/);
    expect(bloco('.frase-voce')).toMatch(/border:[^;]*var\(--cor-tinta\)/);
  });

  it('.area-clara troca o anel de foco para --cor-foco-claro (no elemento e nos descendentes)', () => {
    const css = readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/\.area-clara\s*\{[^}]*background-color:\s*var\(--cor-grafico\)/);
    expect(css).toMatch(
      /\.area-clara:focus-visible\s*,\s*\.area-clara\s+:focus-visible\s*\{[^}]*outline-color:\s*var\(--cor-foco-claro\)/,
    );
  });

  it('"Você" é o dourado (ouro), diferente da tinta da média e da cor de destaque do estado', () => {
    expect(cor('voce').toUpperCase()).toBe(cor('ouro').toUpperCase());
    expect(cor('voce').toUpperCase()).not.toBe(cor('tinta').toUpperCase());
    expect(cor('voce').toUpperCase()).not.toBe(cor('destaque-estado').toUpperCase());
  });

  it('as cinco cores de série são todas diferentes entre si, do destaque do estado, do "Você" e da tinta da média', () => {
    const todas = [0, 1, 2, 3, 4].map((i) => cor(`serie-${i}`).toUpperCase());
    todas.push(cor('destaque-estado').toUpperCase(), cor('voce').toUpperCase(), cor('tinta').toUpperCase());
    expect(new Set(todas).size).toBe(todas.length);
  });

  it('nenhuma série é parecida com o dourado do "Você" (a série 1 antiga era um dourado)', () => {
    const [vr, vg, vb] = [1, 3, 5].map((i) => Number.parseInt(cor('voce').slice(i, i + 2), 16));
    for (const i of [0, 1, 2, 3, 4]) {
      const c = cor(`serie-${i}`);
      const [r, g, b] = [1, 3, 5].map((k) => Number.parseInt(c.slice(k, k + 2), 16));
      // dourado: vermelho bem acima do azul e verde acima do azul; nenhuma série pode ter esse perfil
      expect(r - b > 60 && g - b > 30, `série ${i} (${c}) parece dourada`).toBe(false);
      expect(Math.hypot(r - vr, g - vg, b - vb)).toBeGreaterThan(100);
    }
  });

  it('o "Você" e o estado em destaque se distinguem também em tons de cinza (luminância diferente)', () => {
    const lum = (hex: string) => razaoContraste(hex, '#000000');
    expect(Math.abs(lum(cor('voce')) - lum(cor('destaque-estado')))).toBeGreaterThan(1.5);
  });

  it('a página é clara e o verde só marca a estrutura: html usa --cor-pagina e --cor-texto-pagina; o foco padrão é o escuro e o das áreas verdes é o claro', () => {
    const css = readFileSync('src/index.css', 'utf8');
    const html = css.match(/\n\s*html\s*\{([^}]*font-family[^}]*)\}/)?.[1] ?? '';
    expect(html).toMatch(/background-color:\s*var\(--cor-pagina\)/);
    expect(html).toMatch(/color:\s*var\(--cor-texto-pagina\)/);
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:[^;]*var\(--cor-foco-claro\)/);
    expect(css).toMatch(
      /\.area-verde:focus-visible\s*,\s*\.area-verde\s+:focus-visible\s*\{[^}]*outline-color:\s*var\(--cor-foco-verde\)/,
    );
    // o fundo da página nunca é um dos verdes
    for (const verde of ['fundo', 'fundo-2', 'fundo-3', 'verde']) {
      expect(cor('pagina').toUpperCase()).not.toBe(cor(verde).toUpperCase());
    }
    // a página é realmente clara: mais perto do branco que de qualquer verde
    expect(razaoContraste(cor('pagina'), '#FFFFFF')).toBeLessThan(1.2);
  });

  it('o ouro-escuro (#C1802A) tem uso: filetes e apoios sobre o fundo claro, nunca como texto', () => {
    const css = readFileSync('src/index.css', 'utf8');
    const fora = css.replace(/@theme[^{]*\{[\s\S]*?\n\}/g, '');
    expect(fora).toMatch(/var\(--cor-ouro-escuro\)/);
  });

  it('as cores do site estão exatamente como na decisão do cliente (verdes, dourados, branco, preto)', () => {
    expect(cor('pagina').toUpperCase()).toBe('#F4F7F5');
    expect(cor('fundo').toUpperCase()).toBe('#1F4836');
    expect(cor('fundo-2').toUpperCase()).toBe('#284E3C');
    expect(cor('fundo-3').toUpperCase()).toBe('#183A2B');
    expect(cor('dourado').toUpperCase()).toBe('#D39136');
    expect(cor('ouro').toUpperCase()).toBe('#D39136');
    expect(cor('ouro-escuro').toUpperCase()).toBe('#C1802A');
    expect(cor('verde').toUpperCase()).toBe('#1F4836');
    expect(cor('grafico').toUpperCase()).toBe('#FFFFFF');
    expect(cor('texto').toUpperCase()).toBe('#FFFFFF');
  });

  it('os apelidos do Tailwind existem para os tokens novos', () => {
    const css = readFileSync('src/index.css', 'utf8');
    for (const nome of ['ouro', 'ouro-escuro', 'voce-fundo', 'voce', 'pagina', 'texto-pagina', 'borda', 'foco-verde']) {
      expect(css).toContain(`--color-${nome}: var(--cor-${nome});`);
    }
  });
});

describe('superfície da frase de posição (.frase-voce, FraseVoce)', () => {
  const css = readFileSync('src/index.css', 'utf8');
  const bloco = css.match(/\.frase-voce\s*\{([^}]*)\}/)?.[1] ?? '';

  it('o fundo da frase é a faixa suave dourada (opaca), com contorno preto-tinta e faixa dourada na lateral', () => {
    expect(bloco).toMatch(/background-color:\s*var\(--cor-voce-fundo\)/);
    expect(bloco).not.toMatch(/transparent/);
    expect(bloco).toMatch(/border:[^;]*var\(--cor-tinta\)/);
    expect(bloco).toMatch(/box-shadow:\s*inset[^;]*var\(--cor-voce\)/);
  });

  const textos: Array<[string, string]> = [
    ['texto escuro (frase)', 'texto-escuro'],
    ['verde (texto)', 'verde'],
    ['tinta (texto de gráfico e dos chips)', 'tinta'],
  ];
  it.each(textos)('%s sobre o fundo da frase >= 4,5', (_r, texto) => {
    expect(razaoContraste(cor(texto), cor('voce-fundo'))).toBeGreaterThanOrEqual(4.5);
  });

  it('chip dourado do valor (.chip-voce-valor): tinta sobre o dourado >= 4,5 e contorno tinta sobre o fundo da frase >= 3', () => {
    const chip = css.match(/\.chip-voce-valor\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(chip).toMatch(/background-color:\s*var\(--cor-voce\)/);
    expect(chip).toMatch(/color:\s*var\(--cor-tinta\)/);
    expect(chip).toMatch(/border:[^;]*var\(--cor-tinta\)/);
    expect(razaoContraste(cor('tinta'), cor('voce'))).toBeGreaterThanOrEqual(4.5);
    expect(razaoContraste(cor('tinta'), cor('voce-fundo'))).toBeGreaterThanOrEqual(3);
  });

  it('chip da diferença percentual (.chip-voce-diferenca): tinta sobre branco >= 4,5 e contorno tinta sobre o fundo da frase >= 3', () => {
    const chip = css.match(/\.chip-voce-diferenca\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(chip).toMatch(/background-color:\s*var\(--cor-grafico\)/);
    expect(chip).toMatch(/color:\s*var\(--cor-tinta\)/);
    expect(razaoContraste(cor('tinta'), cor('grafico'))).toBeGreaterThanOrEqual(4.5);
    expect(razaoContraste(cor('tinta'), cor('voce-fundo'))).toBeGreaterThanOrEqual(3);
  });
});

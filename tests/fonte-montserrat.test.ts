import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// A tipografia da plataforma é a Montserrat (Google Fonts, SIL OFL 1.1), variável (100 a 900), EMPACOTADA: nada de chamada
// externa. Aqui se confere o CSS-fonte, o código, a licença e (se houver dist/) o resultado compilado.
const css = readFileSync('src/index.css', 'utf8');
const DIST = join(process.cwd(), 'dist');

describe('Montserrat: declaração em src/index.css', () => {
  const fontFace = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];

  it('há um único @font-face, o da Montserrat Variable (eixo de peso 100 a 900), só latin e do pacote local', () => {
    expect(fontFace).toHaveLength(1);
    expect(fontFace[0]).toMatch(/font-family:\s*'Montserrat Variable'/);
    expect(fontFace[0]).toMatch(/font-weight:\s*100 900/);
    expect(fontFace[0]).toMatch(/font-display:\s*swap/);
    expect(fontFace[0]).toContain('@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2');
    expect(fontFace[0]).not.toMatch(/latin-ext|cyrillic|vietnamese|https?:|\/\//);
  });

  it('o arquivo .woff2 do pacote existe', () => {
    expect(existsSync('node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2')).toBe(true);
  });

  it('o latin cobre as letras e os símbolos do português usados na página (º ª ç ã õ é × − € etc.)', () => {
    const faixas = [...(fontFace[0]?.match(/U\+[0-9A-F]+(?:-[0-9A-F]+)?/g) ?? [])].map((f) => {
      const [a, b] = f.slice(2).split('-');
      return [parseInt(a, 16), parseInt(b ?? a, 16)] as const;
    });
    const cobre = (c: string) => faixas.some(([a, b]) => c.codePointAt(0)! >= a && c.codePointAt(0)! <= b);
    for (const c of 'ÀÁÂÃÇÉÊÍÓÔÕÚÜàáâãçéêíóôõúüºª×€−–—’“”·%') expect(cobre(c), c).toBe(true);
  });

  it('--font-titulo e --font-sans usam só a Montserrat Variable, com a fonte do sistema como reserva', () => {
    expect(css).toMatch(/--font-titulo:\s*'Montserrat Variable', system-ui, sans-serif;/);
    expect(css).toMatch(/--font-sans:\s*'Montserrat Variable', system-ui, sans-serif;/);
  });

  it('as fontes antigas saíram do CSS', () => {
    expect(css).not.toMatch(/Anton|Barlow|Bahnschrift|Impact/);
  });

  it('títulos h1/h2 em peso 800 (ExtraBold)', () => {
    expect(css).toMatch(/h1,\s*h2\s*\{[^}]*font-weight:\s*800;/);
  });
});

describe('Montserrat: código e dependências', () => {
  const pacote = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string> };

  it('só o pacote da Montserrat é dependência de fonte', () => {
    const fontes = Object.keys(pacote.dependencies).filter((d) => d.includes('fontsource'));
    expect(fontes).toEqual(['@fontsource-variable/montserrat']);
  });

  it('main.tsx não importa CSS de fonte (o @font-face está em src/index.css)', () => {
    expect(readFileSync('src/main.tsx', 'utf8')).not.toMatch(/fontsource/);
  });

  it('nenhum arquivo de src/ ou index.html chama Google Fonts', () => {
    expect(readFileSync('index.html', 'utf8')).not.toMatch(/fonts\.(googleapis|gstatic)|<link[^>]*font/i);
    expect(css).not.toMatch(/fonts\.(googleapis|gstatic)/);
  });
});

describe('Montserrat: licença OFL', () => {
  const licenca = readFileSync('public/LICENCAS-FONTES.txt', 'utf8');

  it('traz o copyright oficial e o texto integral da OFL 1.1 do pacote instalado', () => {
    expect(licenca).toContain('Copyright 2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat)');
    expect(licenca).toContain('SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007');
    const doPacote = readFileSync('node_modules/@fontsource-variable/montserrat/LICENSE', 'utf8').trim();
    expect(licenca).toContain(doPacote);
  });

  it('não menciona mais Anton nem Barlow', () => {
    expect(licenca).not.toMatch(/Anton|Barlow/);
  });
});

describe.skipIf(!existsSync(DIST))('Montserrat: dist/ compilado (rode "npm run build" antes)', () => {
  const arquivos = (dir: string) => readdirSync(join(DIST, dir));

  it('o CSS compilado só referencia a Montserrat Variable empacotada, sem Google Fonts', () => {
    const cssDist = arquivos('assets').filter((f) => f.endsWith('.css'));
    expect(cssDist.length).toBeGreaterThan(0);
    for (const f of cssDist) {
      const texto = readFileSync(join(DIST, 'assets', f), 'utf8');
      expect(texto).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
      const familias = [...texto.matchAll(/@font-face\{[^}]*font-family:([^;}]+)/g)].map((m) => m[1].replace(/["']/g, '').trim());
      expect(familias).toEqual(['Montserrat Variable']);
      expect(texto).toMatch(/url\(\.\/montserrat-latin-wght-normal-[\w-]+\.woff2\)/);
    }
  });

  it('o dist traz o .woff2 latin (e só ele) e a licença', () => {
    const fontes = arquivos('assets').filter((f) => f.endsWith('.woff2'));
    expect(fontes).toHaveLength(1);
    expect(fontes[0]).toMatch(/^montserrat-latin-wght-normal-.*\.woff2$/);
    expect(arquivos('.')).toContain('LICENCAS-FONTES.txt');
    expect(readFileSync(join(DIST, 'LICENCAS-FONTES.txt'), 'utf8')).toContain('The Montserrat Project Authors');
  });
});

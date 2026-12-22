import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LINKS_EXTERNOS } from '../src/data/links';

// O verificador é chamado como o TI o chamaria (`node scripts/verificar-dist.mjs <pasta>`), numa cópia temporária de um
// dist mínimo, para que o teste não dependa de "npm run build" e possa adulterar os arquivos à vontade.
const SCRIPT = join(process.cwd(), 'scripts', 'verificar-dist.mjs');
const DIST_REAL = join(process.cwd(), 'dist');
const INDEX = '<!doctype html><html><head><script type="module" crossorigin src="./assets/app.js"></script><link rel="stylesheet" href="./assets/app.css"></head><body><div id="root"></div></body></html>';
const BANNER_TAILWIND = '/*! tailwindcss v4.3.5 | MIT License | https://tailwindcss.com */\n';
const JS_LIMPO = 'const a="http://www.w3.org/2000/svg",b=`https://react.dev/errors/${1}`;export{a,b};';
const FONTE = 'montserrat-latin-wght-normal-abc123.woff2';
const CSS_LIMPO = `${BANNER_TAILWIND}@font-face{font-family:Montserrat Variable;font-weight:100 900;src:url(./${FONTE})format("woff2-variations")}body{margin:0}`;
const LICENCA = 'Copyright 2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat)\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007 http://scripts.sil.org/OFL';

let pasta: string;
beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'verificar-dist-'));
  mkdirSync(join(pasta, 'assets'));
  writeFileSync(join(pasta, 'index.html'), INDEX);
  writeFileSync(join(pasta, 'assets', 'app.js'), JS_LIMPO);
  writeFileSync(join(pasta, 'assets', 'app.css'), CSS_LIMPO);
  writeFileSync(join(pasta, 'assets', FONTE), Buffer.from([0, 1, 2, 3]));
  writeFileSync(join(pasta, 'LICENCAS-FONTES.txt'), LICENCA);
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

function rodar(dir = pasta) {
  const r = spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
  return { codigo: r.status, saida: `${r.stdout}${r.stderr}` };
}
const alterar = (arquivo: string, texto: string) => appendFileSync(join(pasta, arquivo), texto);

describe('verificar-dist', () => {
  it('um dist limpo passa, com o banner do Tailwind (que cita um endereço) e os endereços permitidos', () => {
    const r = rodar();
    expect(r.saida).toContain('dist ok');
    expect(r.codigo).toBe(0);
  });

  it.skipIf(!existsSync(DIST_REAL))('o dist de verdade (se existir) também passa quando passado por caminho', () => {
    const r = rodar(DIST_REAL);
    expect(r.codigo).toBe(0);
  });

  it('LICENCAS-FONTES.txt na raiz, com endereços, passa', () => {
    writeFileSync(join(pasta, 'LICENCAS-FONTES.txt'), LICENCA);
    const r = rodar();
    expect(r.saida).toContain('dist ok');
    expect(r.codigo).toBe(0);
  });

  describe('fonte Montserrat empacotada e licença', () => {
    it('sem a licença na raiz → falha', () => {
      rmSync(join(pasta, 'LICENCAS-FONTES.txt'));
      const r = rodar();
      expect(r.codigo).toBe(1);
      expect(r.saida).toContain('LICENCAS-FONTES.txt');
    });

    it('licença que não é a OFL da Montserrat → falha', () => {
      writeFileSync(join(pasta, 'LICENCAS-FONTES.txt'), 'Copyright 2020 The Anton Project Authors SIL OPEN FONT LICENSE Version 1.1');
      expect(rodar().codigo).toBe(1);
      writeFileSync(join(pasta, 'LICENCAS-FONTES.txt'), 'Montserrat, uso livre');
      expect(rodar().codigo).toBe(1);
    });

    it('sem @font-face da Montserrat Variable no CSS → falha', () => {
      writeFileSync(join(pasta, 'assets', 'app.css'), `${BANNER_TAILWIND}body{margin:0}`);
      const r = rodar();
      expect(r.codigo).toBe(1);
      expect(r.saida).toContain('Montserrat Variable');
    });

    it('@font-face que aponta para um .woff2 que não está no dist → falha', () => {
      rmSync(join(pasta, 'assets', FONTE));
      const r = rodar();
      expect(r.codigo).toBe(1);
      expect(r.saida).toContain(FONTE);
    });

    it('@font-face de outra família (Anton, Barlow...) → falha', () => {
      alterar('assets/app.css', '@font-face{font-family:Barlow;src:url(./barlow.woff2)format("woff2")}');
      const r = rodar();
      expect(r.codigo).toBe(1);
      expect(r.saida).toContain('Barlow');
    });
  });

  it('outro .txt com endereço externo → falha', () => {
    writeFileSync(join(pasta, 'OUTRO.txt'), 'http://scripts.sil.org/OFL');
    const r = rodar();
    expect(r.codigo).toBe(1);
    expect(r.saida).toContain('OUTRO.txt');
  });

  it('LICENCAS-FONTES.txt em subpasta com endereço externo → falha', () => {
    writeFileSync(join(pasta, 'assets', 'LICENCAS-FONTES.txt'), 'http://scripts.sil.org/OFL');
    expect(rodar().codigo).toBe(1);
  });

  it('endereço externo no JS → falha e mostra qual', () => {
    alterar('assets/app.js', 'fetch("https://analytics.example.com/x");');
    const r = rodar();
    expect(r.codigo).toBe(1);
    expect(r.saida).toContain('https://analytics.example.com/x');
  });

  it('endereço externo no CSS (fora do banner) → falha', () => {
    alterar('assets/app.css', '@import url(https://fonts.googleapis.com/css2?family=Montserrat);');
    expect(rodar().codigo).toBe(1);
  });

  it('endereço externo no index.html → falha', () => {
    writeFileSync(join(pasta, 'index.html'), INDEX.replace('</head>', '<script src="https://cdn.example.com/a.js"></script></head>'));
    expect(rodar().codigo).toBe(1);
  });

  it('protocolo relativo //cdn.example.com/x.js no JS, no CSS e no HTML → falha', () => {
    alterar('assets/app.js', 'const s=document.createElement("script");s.src="//cdn.example.com/x.js";');
    expect(rodar().saida).toContain('//cdn.example.com/x.js');
    expect(rodar().codigo).toBe(1);
  });

  it('protocolo relativo no CSS → falha', () => {
    alterar('assets/app.css', '.a{background:url(//cdn.example.com/x.png)}');
    expect(rodar().codigo).toBe(1);
  });

  it('protocolo relativo no HTML → falha', () => {
    writeFileSync(join(pasta, 'index.html'), INDEX.replace('</head>', '<link rel="stylesheet" href="//cdn.example.com/x.css"></head>'));
    const r = rodar();
    expect(r.codigo).toBe(1);
    expect(r.saida).toContain('cdn.example.com');
  });

  it('HTTP:// em maiúsculas → falha', () => {
    alterar('assets/app.js', 'const u="HTTP://Tracker.Example.com/p";');
    const r = rodar();
    expect(r.codigo).toBe(1);
    expect(r.saida).toMatch(/HTTP:\/\/Tracker\.Example\.com/);
  });

  it('o banner só vale no começo: um comentário /*! ... */ no meio do CSS com endereço → falha', () => {
    alterar('assets/app.css', '\n/*! https://evil.example.com/tracker.js */');
    expect(rodar().codigo).toBe(1);
  });

  it('um comentário comum /* ... */ com endereço, mesmo no começo → falha (só o banner /*! */ é ignorado)', () => {
    writeFileSync(join(pasta, 'assets', 'app.css'), '/* https://evil.example.com/a.css */\nbody{margin:0}');
    expect(rodar().codigo).toBe(1);
  });

  it('o banner de licença no começo de um JS também é ignorado', () => {
    writeFileSync(join(pasta, 'assets', 'app.js'), `/*! lib v1 | MIT | https://example.com/lib */\n${JS_LIMPO}`);
    expect(rodar().codigo).toBe(0);
  });

  it('lista de permitidos compara o host inteiro, não um pedaço do endereço', () => {
    for (const falso of [
      'https://www.w3.org.evil.com/x',
      'https://evil.com/www.w3.org/2000/svg',
      'https://evil.com/?u=//www.w3.org',
      'https://www.w3.org@evil.com/',
      'https://react.dev.evil.com/errors/1',
      'https://react.dev/outra-coisa',
      'https://notreact.dev/errors/1',
    ]) {
      writeFileSync(join(pasta, 'assets', 'app.js'), `const u="${falso}";`);
      const r = rodar();
      expect(r.codigo, falso).toBe(1);
    }
  });

  it('os permitidos de verdade continuam passando, também em maiúsculas no host', () => {
    writeFileSync(join(pasta, 'assets', 'app.js'), 'const a="http://WWW.W3.ORG/2000/svg",b="https://react.dev/errors/418?args[]=x";');
    expect(rodar().codigo).toBe(0);
  });

  it('wss:// e ftp:// reprovam (também em maiúsculas)', () => {
    for (const falso of ['wss://x', 'ftp://x', 'ws://x.example.com/s', 'WSS://Tracker.Example.com/p', 'ftp://files.example.com/a']) {
      writeFileSync(join(pasta, 'assets', 'app.js'), `const u="${falso}";`);
      const r = rodar();
      expect(r.codigo, falso).toBe(1);
      expect(r.saida, falso).toContain(falso);
    }
  });

  it('www.w3.org só passa nos quatro espaços de nomes XML; qualquer outro caminho reprova', () => {
    for (const ok of [
      'http://www.w3.org/2000/svg',
      'http://www.w3.org/1999/xlink',
      'http://www.w3.org/1998/Math/MathML',
      'http://www.w3.org/XML/1998/namespace',
    ]) {
      writeFileSync(join(pasta, 'assets', 'app.js'), `const u="${ok}";`);
      expect(rodar().codigo, ok).toBe(0);
    }
    for (const falso of [
      'http://www.w3.org/qualquer/outra/coisa',
      'http://www.w3.org/',
      'http://www.w3.org',
      'http://www.w3.org/2000/svg/extra',
      'http://www.w3.org/1999/xhtml',
      'http://www.w3.org/2000/svgx',
    ]) {
      writeFileSync(join(pasta, 'assets', 'app.js'), `const u="${falso}";`);
      expect(rodar().codigo, falso).toBe(1);
    }
  });

  it('caminho absoluto no index.html → falha; caminho relativo passa', () => {
    writeFileSync(join(pasta, 'index.html'), INDEX.replace('./assets/app.js', '/assets/app.js'));
    const r = rodar();
    expect(r.codigo).toBe(1);
    expect(r.saida).toContain('caminho absoluto');
  });

  it('"//" dentro de caminhos e de dados em base64 não gera alarme falso', () => {
    alterar('assets/app.js', 'const p="./assets//x.png",d="data:image/webp;base64,AAAA//BBBB//ccc.dddd";');
    expect(rodar().codigo).toBe(0);
  });

  it('pasta sem index.html → falha com mensagem clara', () => {
    for (const f of readdirSync(pasta)) rmSync(join(pasta, f), { recursive: true });
    const r = rodar();
    expect(r.codigo).toBe(1);
    expect(r.saida).toContain('index.html não encontrado');
  });

  it('arquivos binários (fontes, imagens) não são lidos como texto', () => {
    writeFileSync(join(pasta, 'assets', 'f.woff2'), Buffer.from('https://evil.example.com//cdn.example.com', 'utf8'));
    expect(rodar().codigo).toBe(0);
  });

  it.skipIf(!existsSync(DIST_REAL))('cópia do dist de verdade adulterada com um endereço externo falha', () => {
    const copia = join(pasta, 'copia');
    cpSync(DIST_REAL, copia, { recursive: true });
    const js = readdirSync(join(copia, 'assets')).find((f) => f.endsWith('.js'))!;
    appendFileSync(join(copia, 'assets', js), '\nfetch("https://analytics.example.com/x");');
    expect(rodar(copia).codigo).toBe(1);
  });

  describe('os três links de navegação do cliente (src/data/links.ts) e só eles', () => {
    const grava = (texto: string) => writeFileSync(join(pasta, 'assets', 'app.js'), texto);

    it('são exatamente três, todos https', () => {
      expect(LINKS_EXTERNOS).toHaveLength(3);
      for (const l of LINKS_EXTERNOS) expect(l).toMatch(/^https:\/\//);
    });

    it('cada um passa, sozinho e dentro de um trecho de código', () => {
      for (const l of LINKS_EXTERNOS) {
        grava(`const u="${l}";`);
        expect(rodar().codigo, l).toBe(0);
        grava(`createElement("a",{href:"${l}",target:"_blank"});`);
        expect(rodar().codigo, l).toBe(0);
      }
    });

    it('os três juntos passam e a lista do verificador não aceita nenhum outro (cada um dos três é o único liberado do seu host)', () => {
      grava(`const u=${JSON.stringify([...LINKS_EXTERNOS])};`);
      expect(rodar().codigo).toBe(0);
    });

    it('qualquer OUTRO endereço continua reprovado, inclusive parecidos com os liberados', () => {
      const parecidos = [
        'http://www.scotconsultoria.com.br/',
        'http://confinabrasil.com/',
        'http://materiais.confinabrasil.com/baixar-benchmarking-cb-2026',
        'https://www.scotconsultoria.com.br/outra-pagina',
        'https://www.scotconsultoria.com.br/?x=1',
        'https://www.scotconsultoria.com.br/#topo',
        'https://scotconsultoria.com.br/',
        'https://scotconsultoria.com.br.evil.com/',
        'https://evil.com/https://www.scotconsultoria.com.br/',
        'https://www.scotconsultoria.com.br@evil.com/',
        'https://www.scotconsultoria.com.br:8443/',
        'https://confinabrasil.com/blog',
        'https://confinabrasil.com/?utm_source=x',
        'https://www.confinabrasil.com/',
        'https://confinabrasil.com.evil.com/',
        'https://evilconfinabrasil.com/',
        'https://api.confinabrasil.com/',
        'https://materiais.confinabrasil.com/',
        'https://materiais.confinabrasil.com/baixar-benchmarking-cb-2026/extra',
        'https://materiais.confinabrasil.com/baixar-benchmarking-cb-2026?x=1',
        'https://materiais.confinabrasil.com/baixar-benchmarking-cb-2025',
        'https://materiais.confinabrasil.com/baixar-benchmarking-cb-2026.js',
        'https://example.com/',
        'wss://confinabrasil.com/',
        'ftp://confinabrasil.com/',
        '//confinabrasil.com/',
        '//www.scotconsultoria.com.br/',
        '//materiais.confinabrasil.com/baixar-benchmarking-cb-2026',
      ];
      for (const falso of parecidos) {
        grava(`const u="${falso}";`);
        expect(rodar().codigo, falso).toBe(1);
      }
    });

    it('a liberação vale para os dois lados: um endereço liberado não esconde outro na mesma linha', () => {
      grava(`const a="${LINKS_EXTERNOS[0]}",b="https://analytics.example.com/x";`);
      const r = rodar();
      expect(r.codigo).toBe(1);
      expect(r.saida).toContain('analytics.example.com');
      expect(r.saida).not.toContain('scotconsultoria');
    });
  });
});

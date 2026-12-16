// Tira capturas de tela de dist/ em 360, 768 e 1280 px (pasta capturas/, ignorada no git).
// Falha (código 1) se houver rolagem horizontal em qualquer largura.
// Uso: npm run build && node scripts/capturas.mjs
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const LARGURAS = [360, 768, 1280];
const PASTA = resolve('capturas');

if (!existsSync(resolve('dist', 'index.html'))) {
  console.error('dist/index.html não encontrado. Rode "npm run build" antes.');
  process.exit(1);
}

function portaLivre() {
  return new Promise((ok, erro) => {
    const s = createServer();
    s.once('error', erro);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });
}

async function esperarServidor(url, processo) {
  for (let i = 0; i < 100; i++) {
    if (processo.exitCode !== null) throw new Error('o "vite preview" terminou antes de responder');
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* ainda subindo */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('o "vite preview" não respondeu a tempo');
}

const porta = await portaLivre();
const url = `http://127.0.0.1:${porta}/`;
// Roda o vite direto com o node (sem npx) e em grupo próprio, para encerrar o servidor de verdade no fim.
const servidor = spawn(
  process.execPath,
  [resolve('node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(porta), '--strictPort'],
  { stdio: 'ignore', detached: true },
);

let navegador;
let estourou = false;

function encerrarServidor() {
  try {
    process.kill(-servidor.pid);
  } catch {
    servidor.kill();
  }
}
for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.on(sinal, () => {
    encerrarServidor();
    process.exit(1);
  });
}

try {
  await esperarServidor(url, servidor);
  mkdirSync(PASTA, { recursive: true });
  navegador = await chromium.launch();
  for (const largura of LARGURAS) {
    const pagina = await navegador.newPage({ viewport: { width: largura, height: 800 }, deviceScaleFactor: 1 });
    await pagina.goto(url, { waitUntil: 'networkidle' });
    await pagina.evaluate(() => document.fonts.ready);
    const { scrollWidth, innerWidth } = await pagina.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    const arquivo = resolve(PASTA, `app-${largura}.png`);
    await pagina.screenshot({ path: arquivo, fullPage: true });
    console.log(`${largura}px: ${arquivo}`);
    if (scrollWidth > innerWidth) {
      estourou = true;
      console.error(`ERRO: rolagem horizontal em ${largura}px (scrollWidth ${scrollWidth} > ${innerWidth})`);
    }
    await pagina.close();
  }
} catch (e) {
  console.error(e);
  estourou = true;
} finally {
  try {
    await navegador?.close();
  } finally {
    encerrarServidor();
  }
}
process.exit(estourou ? 1 : 0);

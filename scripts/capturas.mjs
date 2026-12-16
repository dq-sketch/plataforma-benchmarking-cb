// Tira capturas de tela de dist/ em 360, 768 e 1280 px (pasta capturas/, ignorada no git).
// Cada cena grava um arquivo por largura; as cenas com `armazenado` pré-enchem o sessionStorage antes de abrir a página.
// Falha (código 1) se houver rolagem horizontal ou alvo de toque menor que 44 px em qualquer largura.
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
const CHAVE = 'confina-benchmarking-2026';
const ALVO_MINIMO = 44;

const sem = { machos: {}, femeas: {}, custos: {} };
const CENAS = [
  { nome: 'app', armazenado: null },
  {
    nome: 'passo1',
    armazenado: { etapa: 1, categorias: { machos: true, femeas: true }, uf: 'MT', depreciacao: null, valores: sem },
  },
  {
    // Um valor com aviso de faixa (gmd 2,5), um inválido (gmc abc) e vários válidos, nas duas categorias.
    nome: 'passo2',
    armazenado: {
      etapa: 2,
      categorias: { machos: true, femeas: true },
      uf: 'MT',
      depreciacao: 'nao',
      valores: {
        machos: { peso_entrada: '380', peso_saida: '545,5', gmd: '2,5', gmc: 'abc', rc: '58.5' },
        femeas: { gmd: '1,4' },
        custos: { diaria: '14,44', custo_arroba: '1.250' },
      },
    },
  },
  {
    // Resultados: gmd 2,5 (favorável, fora do intervalo), gmc na mediana (intermediário), eb das fêmeas
    // (desfavorável), peso de entrada (sem julgamento), diária (intermediário), custo operacional com depreciação
    // e custo por @ "1.250" (lido como 1,25: fora do intervalo, com aviso forte e fora da contagem).
    nome: 'passo3',
    armazenado: {
      etapa: 3,
      categorias: { machos: true, femeas: true },
      uf: 'MT',
      depreciacao: 'sim',
      valores: {
        machos: { peso_entrada: '400', gmd: '2,5', gmc: '1,1', ca: '6,1' },
        femeas: { gmd: '1,25', eb: '180', rc: '53' },
        custos: { diaria: '14,44', custo_operacional: '2,4', custo_arroba: '1.250' },
      },
    },
  },
  {
    nome: 'passo2-femeas',
    armazenado: {
      etapa: 2,
      categorias: { machos: false, femeas: true },
      uf: null,
      depreciacao: null,
      valores: sem,
    },
  },
];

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
  for (const cena of CENAS) {
    for (const largura of LARGURAS) {
      const pagina = await navegador.newPage({ viewport: { width: largura, height: 800 }, deviceScaleFactor: 1 });
      if (cena.armazenado) {
        await pagina.addInitScript(
          ([chave, texto]) => window.sessionStorage.setItem(chave, texto),
          [CHAVE, JSON.stringify(cena.armazenado)],
        );
      }
      await pagina.goto(url, { waitUntil: 'networkidle' });
      await pagina.evaluate(() => document.fonts.ready);
      const { scrollWidth, innerWidth } = await pagina.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      const pequenos = await pagina.evaluate((minimo) => {
        const alvos = document.querySelectorAll(
          'button, select, input:not([type="radio"]), label:has(input[type="radio"])',
        );
        const lista = [];
        for (const el of alvos) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if (r.width < minimo || r.height < minimo) {
            lista.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.id).trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
          }
        }
        return lista;
      }, ALVO_MINIMO);
      const arquivo = resolve(PASTA, `${cena.nome}-${largura}.png`);
      await pagina.screenshot({ path: arquivo, fullPage: true });
      console.log(`${cena.nome} ${largura}px: ${arquivo}`);
      if (scrollWidth > innerWidth) {
        estourou = true;
        console.error(`ERRO: rolagem horizontal em ${cena.nome} ${largura}px (scrollWidth ${scrollWidth} > ${innerWidth})`);
      }
      for (const p of pequenos) {
        estourou = true;
        console.error(`ERRO: alvo de toque menor que ${ALVO_MINIMO}px em ${cena.nome} ${largura}px: ${p}`);
      }
      await pagina.close();
    }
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

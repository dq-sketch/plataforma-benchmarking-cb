import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const DIST = 'dist';
const BINARIAS = new Set(['.woff', '.woff2', '.ttf', '.otf', '.eot', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico']);
const URL_RE = /https?:\/\/[^\s"'`)<>\\]*/g;
const PERMITIDAS = ['www.w3.org', 'react.dev/errors'];

function listar(dir) {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? listar(caminho) : [caminho];
  });
}

if (!existsSync(DIST) || !existsSync(join(DIST, 'index.html'))) {
  console.error('dist/index.html não encontrado. Rode "npm run build" antes.');
  process.exit(1);
}

const problemas = [];

for (const arquivo of listar(DIST)) {
  if (BINARIAS.has(extname(arquivo).toLowerCase())) continue;
  let texto = readFileSync(arquivo, 'utf8');
  // Comentários de CSS (ex.: o banner de licença do Tailwind) não fazem requisição.
  if (extname(arquivo).toLowerCase() === '.css') texto = texto.replace(/\/\*[\s\S]*?\*\//g, '');

  if (arquivo === join(DIST, 'index.html')) {
    for (const m of texto.matchAll(/(?:src|href)="\/[^"]*"/g)) {
      problemas.push(`${arquivo}: caminho absoluto: ${m[0]}`);
    }
  }

  for (const m of texto.matchAll(URL_RE)) {
    const url = m[0];
    if (PERMITIDAS.some((p) => url.includes(`//${p}`))) continue;
    problemas.push(`${arquivo}: endereço externo: ${url.slice(0, 120)}`);
  }
}

if (problemas.length > 0) {
  console.error('dist com problemas:');
  for (const p of problemas) console.error(`  - ${p}`);
  process.exit(1);
}

console.log('dist ok');

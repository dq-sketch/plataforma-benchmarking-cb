// Confere que a pasta publicada (dist/) é autossuficiente: sem endereço externo, sem caminho absoluto no index.html.
// Uso: npm run verificar-dist                    (confere ./dist)
//      node scripts/verificar-dist.mjs <pasta>   (confere outra pasta; é assim que tests/verificar-dist.test.ts o chama)
// Sai com código 0 se estiver tudo certo e 1 se houver problema ou se não houver <pasta>/index.html.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BINARIAS = new Set(['.woff', '.woff2', '.ttf', '.otf', '.eot', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico']);

// Estas expressões só ENCONTRAM endereços (em qualquer caixa); quem decide se o endereço é aceito é `enderecoPermitido`,
// que lê o endereço e compara o HOST inteiro.
// - completo: http://, https://, ws://, wss:// ou ftp://
// - protocolo relativo: //host.com/... solto no texto. Exige ponto no nome do servidor e não pode vir colado a letra,
//   número, ":", "/" ou "." (assim "a//b", "./x" e trechos em base64 não disparam).
const COMPLETO_RE = /(?:https?|wss?|ftp):\/\/[^\s"'`)<>\\]*/gi;
const PROTOCOLO_RELATIVO_RE = /(?<![\w:/.])\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+[^\s"'`)<>\\]*/gi;

// Endereços que aparecem no código mas nunca viram requisição: os quatro nomes de espaço XML do w3.org (caminho EXATO) e o
// texto da mensagem de erro do React (react.dev/errors e abaixo), mais os TRÊS links de navegação do cliente (`src/data/links.ts`, que
// o teste confere contra esta lista): só https, host e caminho EXATOS, sem consulta (?), sem âncora (#) e sem usuário@.
// Comparação pelo host EXATO e pelo caminho, nunca por pedaço de texto.
const PERMITIDOS = [
  { host: 'www.scotconsultoria.com.br', caminho: '/', exato: true, link: true },
  { host: 'confinabrasil.com', caminho: '/', exato: true, link: true },
  { host: 'materiais.confinabrasil.com', caminho: '/baixar-benchmarking-cb-2026', exato: true, link: true },
  { host: 'www.w3.org', caminho: '/2000/svg', exato: true },
  { host: 'www.w3.org', caminho: '/1999/xlink', exato: true },
  { host: 'www.w3.org', caminho: '/1998/Math/MathML', exato: true },
  { host: 'www.w3.org', caminho: '/XML/1998/namespace', exato: true },
  { host: 'react.dev', caminho: '/errors', exato: false },
];

/** Verdadeiro se o endereço tem host (e caminho) da lista de permitidos. Endereço ilegível ou com usuário@ nunca é permitido. */
export function enderecoPermitido(endereco) {
  const relativo = endereco.startsWith('//');
  let url;
  try {
    url = new URL(relativo ? `https:${endereco}` : endereco);
  } catch {
    return false;
  }
  if (url.username !== '' || url.password !== '') return false;
  return PERMITIDOS.some(
    (p) =>
      url.hostname === p.host &&
      (!p.link || (!relativo && url.protocol === 'https:' && url.search === '' && url.hash === '' && url.port === '')) &&
      (url.pathname === p.caminho || (!p.exato && url.pathname.startsWith(`${p.caminho}/`))),
  );
}

/** Tira só o comentário de licença do começo do arquivo (o banner "barra-asterisco-exclamação", como o do Tailwind); qualquer outro comentário é conferido. */
export function semBannerInicial(texto) {
  return texto.replace(/^\s*\/\*![\s\S]*?\*\//, '');
}

function listar(dir) {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? listar(caminho) : [caminho];
  });
}

/**
 * A tipografia é a Montserrat (variável, subconjunto latin) EMPACOTADA: o CSS declara `@font-face` só dela, o `.woff2` que ele
 * aponta existe na pasta e a licença (SIL OFL 1.1) vai junto, em `LICENCAS-FONTES.txt` na raiz. Devolve os problemas encontrados.
 */
export function conferirFonteEmpacotada(pasta) {
  const problemas = [];
  const arquivos = listar(pasta);
  const css = arquivos.filter((a) => extname(a).toLowerCase() === '.css');
  const declaracoes = css.flatMap((a) => [...readFileSync(a, 'utf8').matchAll(/@font-face\s*\{[^}]*\}/gi)].map((m) => ({ arquivo: a, bloco: m[0] })));
  const familiaDe = (bloco) => bloco.match(/font-family\s*:\s*["']?([^;"'}]+)/i)?.[1].trim();
  for (const d of declaracoes) {
    if (familiaDe(d.bloco) !== 'Montserrat Variable') {
      problemas.push(`${d.arquivo}: @font-face de fonte que não é a Montserrat Variable empacotada: ${familiaDe(d.bloco)}`);
    }
  }
  const montserrat = declaracoes.filter((d) => familiaDe(d.bloco) === 'Montserrat Variable');
  if (montserrat.length === 0) problemas.push('nenhum @font-face da Montserrat Variable no CSS do dist');
  for (const d of montserrat) {
    const alvo = d.bloco.match(/url\(\s*["']?([^"')\s]+\.woff2)["']?\s*\)/i)?.[1];
    if (!alvo) problemas.push(`${d.arquivo}: o @font-face da Montserrat não aponta para um arquivo .woff2`);
    else if (!existsSync(resolve(join(d.arquivo, '..'), alvo))) problemas.push(`${d.arquivo}: arquivo de fonte não encontrado no dist: ${alvo}`);
  }
  const licenca = join(pasta, 'LICENCAS-FONTES.txt');
  if (!existsSync(licenca)) problemas.push('LICENCAS-FONTES.txt (licença OFL da Montserrat) ausente na raiz do dist');
  else {
    const texto = readFileSync(licenca, 'utf8');
    if (!/Montserrat/.test(texto) || !/SIL OPEN FONT LICENSE Version 1\.1/.test(texto)) {
      problemas.push('LICENCAS-FONTES.txt não traz a licença SIL OFL 1.1 da Montserrat');
    }
  }
  return problemas;
}

/** Devolve os problemas de uma pasta publicada (lista vazia = tudo certo). Lança erro se não houver `index.html`. */
export function verificarDist(pasta) {
  if (!existsSync(pasta) || !existsSync(join(pasta, 'index.html'))) {
    throw new Error(`${join(pasta, 'index.html')} não encontrado. Rode "npm run build" antes.`);
  }
  const problemas = [];
  // Única exceção: o texto integral das licenças das fontes (OFL), que cita endereços de projetos. Comparação pelo
  // caminho EXATO na raiz da pasta; outro .txt ou o mesmo nome em subpasta continuam sendo conferidos.
  const licencas = join(pasta, 'LICENCAS-FONTES.txt');
  for (const arquivo of listar(pasta)) {
    if (arquivo === licencas) continue;
    const ext = extname(arquivo).toLowerCase();
    if (BINARIAS.has(ext)) continue;
    let texto = readFileSync(arquivo, 'utf8');
    if (ext === '.css' || ext === '.js' || ext === '.mjs') texto = semBannerInicial(texto);

    if (arquivo === join(pasta, 'index.html')) {
      for (const m of texto.matchAll(/\b(?:src|href)\s*=\s*["']?\s*\/[^"'>\s]*/gi)) {
        problemas.push(`${arquivo}: caminho absoluto: ${m[0]}`);
      }
    }

    const vistos = new Set();
    for (const re of [COMPLETO_RE, PROTOCOLO_RELATIVO_RE]) {
      for (const m of texto.matchAll(re)) {
        const endereco = m[0];
        if (vistos.has(endereco) || enderecoPermitido(endereco)) continue;
        vistos.add(endereco);
        problemas.push(`${arquivo}: endereço externo: ${endereco.slice(0, 120)}`);
      }
    }
  }
  problemas.push(...conferirFonteEmpacotada(pasta));
  return problemas;
}

// Só roda como programa quando chamado direto.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pasta = process.argv[2] ?? 'dist';
  let problemas;
  try {
    problemas = verificarDist(pasta);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
  if (problemas.length > 0) {
    console.error('dist com problemas:');
    for (const p of problemas) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log('dist ok');
}

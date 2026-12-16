/**
 * Extrai os dados do HTML do cliente (docs/fonte/confina-brasil-2026-em-graficos.html).
 *
 * O script do próprio HTML é executado dentro do jsdom, sem rede, com `localStorage` simulado, depois
 * de um patch textual que (a) registra nome e argumentos de cada chamada aos motores de gráfico
 * (bars, groups, stack, line, donut, ranges, spans) e (b) expõe K, CH, D e o estado S em `window.__API`.
 * Nada do código do HTML vai para o aplicativo: só dados (JSON) saem daqui.
 *
 *   npm run extrair-html                grava src/data/relatorio/figuras.json e tests/fixtures/html-textos.json
 *   npm run extrair-html -- --conferir  só compara com os arquivos versionados; sai com erro se diferirem
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM, VirtualConsole, requestInterceptor } from 'jsdom';
import type {
  CapituloBruto,
  ChamadaMotor,
  DadosBrutos,
  FiguraBruta,
  Motor,
} from '../src/data/relatorio/tipos';

// Caminhos como texto (não `URL`): no ambiente jsdom do vitest, `URL` é o do jsdom e o `fs` do Node o recusa.
const RAIZ = import.meta.url.startsWith('file:')
  ? resolve(dirname(fileURLToPath(import.meta.url)), '..')
  : process.cwd();
const daRaiz = (caminho: string) => resolve(RAIZ, caminho);
const CAMINHO_HTML = 'docs/fonte/confina-brasil-2026-em-graficos.html';
const CAMINHO_FIGURAS = 'src/data/relatorio/figuras.json';
const CAMINHO_TEXTOS = 'tests/fixtures/html-textos.json';

const MOTORES: Exclude<Motor, 'custom'>[] = ['bars', 'groups', 'stack', 'line', 'donut', 'ranges', 'spans'];

/** Seleções de estados do gabarito de textos. */
const SELECOES: string[][] = [[], ['GO'], ['GO', 'TO', 'MT'], ['AC', 'RJ']];
/** Indicadores do seletor "Tabela por estado" (S.m24) e seleções extras para as variantes. */
const METRICAS = ['pe', 'ps', 'dias', 'gmd', 'gmc', 'cms', 'eb', 'rc'];
const SELECOES_METRICA: string[][] = [['GO', 'TO', 'MT'], ['PR', 'SC', 'AC']];
const SELECOES_LOTACAO: string[][] = [[], ['GO'], ['GO', 'TO', 'MT'], ['AC', 'RJ']];
/** Largura/altura usadas para "desenhar" os gráficos de linha (o HTML mede o elemento no navegador). */
const AREA_LINHA = { clientWidth: 640, clientHeight: 230 };
/** `colab` tem "–" como placeholder (não é número); este valor é escolha desta extração. */
const SUBSTITUTO_PLACEHOLDER: Record<string, string> = { colab: '35' };

// ---------------------------------------------------------------- tipos do gabarito de textos

export interface CartaoTexto {
  /** Texto simples da conclusão (`tk()`). */
  tk: string;
  /** Cada trecho de texto do gráfico renderizado, na ordem do documento. */
  grafico: string[];
}

export interface CenarioTexto {
  id: string;
  ufs: string[];
  me: 'vazio' | 'preenchido';
  /** Indicador escolhido em "Tabela por estado" (S.m24) e estação em "Espaço por animal" (S.lot: 0 águas, 1 seca). */
  m24: string;
  lot: number;
  /** `true`: traz os 64 cartões; `false`: variante que traz só o cartão afetado pelo seletor. */
  completo: boolean;
  cartoes: Record<string, CartaoTexto>;
}

export interface Textos {
  /** Valores usados nos cenários `preenchido`: os placeholders do HTML (FIELDS). */
  mePreenchido: Record<string, string>;
  cenarios: CenarioTexto[];
}

// ---------------------------------------------------------------- serialização (só JSON)

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

/** Copia um valor do HTML para JSON puro. Funções só são aceitas em `below` (viram booleanos por ponto). */
function serializar(valor: unknown, caminho = 'args'): Json {
  if (valor === null) return null;
  switch (typeof valor) {
    case 'boolean':
    case 'string':
      return valor;
    case 'number':
      if (!Number.isFinite(valor)) throw new Error(`número inválido (${valor}) em ${caminho}`);
      return valor;
    case 'object':
      break;
    default:
      throw new Error(`valor não serializável (${typeof valor}) em ${caminho}`);
  }
  if (Array.isArray(valor)) {
    return valor.map((x, i) => {
      if (x === undefined) throw new Error(`undefined em ${caminho}[${i}]`);
      return serializar(x, `${caminho}[${i}]`);
    });
  }
  const origem = valor as Record<string, unknown>;
  const saida: { [k: string]: Json } = {};
  for (const chave of Object.keys(origem)) {
    const v = origem[chave];
    if (v === undefined) continue;
    if (typeof v === 'function') {
      const pontos = origem.v;
      if (chave !== 'below' || !Array.isArray(pontos)) {
        throw new Error(`função não serializável em ${caminho}.${chave}`);
      }
      saida[chave] = pontos.map((_, i) => Boolean((v as (i: number) => unknown)(i)));
      continue;
    }
    saida[chave] = serializar(v, `${caminho}.${chave}`);
  }
  return saida;
}

/** JSON determinístico: chaves na ordem do HTML; objetos e listas curtos ficam numa linha só. */
export function formatarJson(valor: unknown): string {
  const emLinha = (v: unknown): string => {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return `[${v.map(emLinha).join(', ')}]`;
    const o = v as Record<string, unknown>;
    const chaves = Object.keys(o);
    if (chaves.length === 0) return '{}';
    return `{${chaves.map((k) => `${JSON.stringify(k)}: ${emLinha(o[k])}`).join(', ')}}`;
  };
  const f = (v: unknown, recuo: string): string => {
    const linha = emLinha(v);
    const simples = Array.isArray(v) && v.every((x) => x === null || typeof x !== 'object');
    if (v === null || typeof v !== 'object' || simples || linha.length <= 100) return linha;
    const interno = `${recuo}  `;
    if (Array.isArray(v)) {
      return `[\n${v.map((x) => `${interno}${f(x, interno)}`).join(',\n')}\n${recuo}]`;
    }
    const o = v as Record<string, unknown>;
    const corpo = Object.keys(o).map((k) => `${interno}${JSON.stringify(k)}: ${f(o[k], interno)}`);
    return `{\n${corpo.join(',\n')}\n${recuo}}`;
  };
  return `${f(valor, '')}\n`;
}

// ---------------------------------------------------------------- execução do HTML no jsdom

interface ChamadaGravada {
  motor: Exclude<Motor, 'custom'>;
  args: Json[];
  saida: string;
}

interface Cartao {
  ch: string;
  fig: string;
  t: string;
  note?: string;
  tk: () => string;
  chart: () => string;
}

interface Api {
  K: Cartao[];
  CH: [string, string, string][];
  D: Record<string, unknown>;
  S: { ufs: string[]; me: unknown; m24: string; lot: number };
  FIELDS: [string, [string, string, string][]][];
  DRAW: [string, (s: unknown) => void][];
  cartoesDe: (id: string) => Cartao[];
  zerar: () => void;
}

const URL_EXTERNA = /(?:https?:)?\/\/[\w.-]+\.\w{2,}/i;

/** Aplica o patch textual no script do HTML; falha se o HTML mudou de forma que o patch não encaixa. */
function aplicarPatch(script: string): string {
  let s = script;
  const uma = (alvo: string | RegExp, troca: string, nome: string) => {
    const achados = typeof alvo === 'string' ? s.split(alvo).length - 1 : (s.match(alvo) ?? []).length;
    if (achados !== 1) throw new Error(`patch "${nome}": esperava 1 ocorrência, achei ${achados}`);
    s = s.replace(alvo, () => troca);
  };
  uma(
    'const UFN=',
    'const __rec=(motor,args,saida)=>{__LOG.push({motor,args:__snap(args),saida});return saida};\nconst UFN=',
    'registro',
  );
  for (const m of MOTORES) uma(`function ${m}(`, `function __${m}(`, `motor ${m}`);
  const envoltorios = MOTORES.map((m) => `const ${m}=(...a)=>__rec('${m}',a,__${m}(...a));`).join('\n');
  uma('/* ---------- dados ---------- */', `${envoltorios}\n/* ---------- dados ---------- */`, 'envoltórios');
  uma(
    /\n\}\s*$/,
    `
window.__API={K,CH,D,S,FIELDS,DRAW,
 cartoesDe:id=>K.filter(k=>k.ch===id).sort((a,b)=>id==='indices'?ORD.indexOf(a.fig)-ORD.indexOf(b.fig):0),
 zerar:()=>{DRAW.length=0;figN=0}};
}`,
    'exposição',
  );
  return s;
}

interface Ambiente {
  api: Api;
  log: ChamadaGravada[];
  janela: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  lerMe: Set<string>;
  verificarRede: () => void;
}

function criarAmbiente(): Ambiente {
  const html = readFileSync(daRaiz(CAMINHO_HTML), 'utf-8');
  const achados = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (achados.length !== 1) throw new Error(`esperava 1 <script> no HTML, achei ${achados.length}`);
  const script = aplicarPatch(achados[0][1]);
  // sem <link> (Google Fonts), <style> nem <script>: o jsdom só precisa do esqueleto do <body>
  const corpo = html
    .replace(/<link\b[^>]*>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<script>[\s\S]*?<\/script>/g, '');
  if (URL_EXTERNA.test(corpo) || URL_EXTERNA.test(script)) {
    throw new Error('o HTML referencia um endereço externo; a extração não pode tocar a rede');
  }

  const erros: string[] = [];
  const console_ = new VirtualConsole();
  console_.on('jsdomError', (e: Error) => erros.push(e.message));
  // qualquer pedido de recurso (imagem, folha de estilo, script) é registrado e recusado; no fim vira erro
  const pedidos: string[] = [];
  const recusar = requestInterceptor(async (pedido: { url: string }) => {
    pedidos.push(pedido.url);
    return new Response('', { status: 404 });
  });
  const dom = new JSDOM(corpo, {
    runScripts: 'outside-only',
    resources: { interceptors: [recusar] },
    virtualConsole: console_,
  });
  const janela = dom.window;

  const bloquear = (nome: string) =>
    function () {
      throw new Error(`rede bloqueada na extração: ${nome}`);
    };
  for (const nome of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'Image']) {
    Object.defineProperty(janela, nome, { value: bloquear(nome), configurable: true, writable: true });
  }
  janela.navigator.sendBeacon = bloquear('sendBeacon');

  const memoria = new Map<string, string>();
  Object.defineProperty(janela, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => (memoria.has(k) ? memoria.get(k)! : null),
      setItem: (k: string, v: string) => void memoria.set(k, String(v)),
      removeItem: (k: string) => void memoria.delete(k),
      clear: () => memoria.clear(),
    },
  });
  class Observador {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  janela.ResizeObserver = Observador;
  janela.IntersectionObserver = Observador;
  janela.matchMedia = () => ({ matches: true });

  const log: ChamadaGravada[] = [];
  janela.__LOG = log;
  janela.__snap = (v: unknown) => serializar(v);
  janela.eval(script);
  const api = janela.__API as Api | undefined;
  if (!api) throw new Error('window.__API não foi exposto: o patch não encaixou');

  const lerMe = new Set<string>();
  return {
    api,
    log,
    janela,
    lerMe,
    verificarRede: () => {
      if (pedidos.length) throw new Error(`o jsdom tentou buscar: ${pedidos.join(', ')}`);
      if (erros.length) throw new Error(`erros no jsdom: ${erros.join(' | ')}`);
    },
  };
}

interface Rodada {
  tkHtml: string;
  html: string;
  chamadas: ChamadaGravada[];
  desenhos: [string, (s: unknown) => void][];
}

/** Roda tk() e chart() de um cartão com o estado dado, como o render() do HTML (tk primeiro, depois chart). */
function rodar(amb: Ambiente, k: Cartao, est: { ufs: string[]; me: Record<string, string>; m24: string; lot: number }, lidas: Set<string>): Rodada {
  const { api, janela } = amb;
  api.S.ufs = janela.JSON.parse(JSON.stringify(est.ufs));
  const alvo = janela.JSON.parse(JSON.stringify(est.me)) as Record<string, string>;
  api.S.me = new Proxy(alvo, {
    get(t, p) {
      if (typeof p === 'string') lidas.add(p);
      return Reflect.get(t, p);
    },
  });
  api.S.m24 = est.m24;
  api.S.lot = est.lot;
  api.zerar();
  amb.log.length = 0;
  const tkHtml = k.tk();
  const html = k.chart();
  return { tkHtml, html, chamadas: amb.log.slice(), desenhos: api.DRAW.slice() };
}

/** Quebra o HTML do gráfico em chamadas de motor + trechos escritos à mão (`custom`), preservando a ordem. */
function dividirChamadas(html: string, gravadas: ChamadaGravada[], onde: string): ChamadaMotor[] {
  const saida: ChamadaMotor[] = [];
  let pos = 0;
  for (const g of gravadas) {
    const i = html.indexOf(g.saida, pos);
    if (i < 0) throw new Error(`${onde}: a saída do motor ${g.motor} não está no HTML do gráfico`);
    const antes = html.slice(pos, i);
    if (antes.trim() !== '') saida.push({ motor: 'custom', args: [antes] });
    saida.push({ motor: g.motor, args: g.args });
    pos = i + g.saida.length;
  }
  const resto = html.slice(pos);
  if (resto.trim() !== '') saida.push({ motor: 'custom', args: [resto] });
  return saida;
}

// ---------------------------------------------------------------- texto simples (gabarito)

function textosDe(amb: Ambiente, html: string): string[] {
  const doc = amb.janela.document;
  const molde = doc.createElement('template');
  molde.innerHTML = html;
  const andador = doc.createTreeWalker(molde.content, 4 /* NodeFilter.SHOW_TEXT */);
  const lista: string[] = [];
  for (let n = andador.nextNode(); n; n = andador.nextNode()) {
    const t = String(n.nodeValue).replace(/\s+/g, ' ').trim();
    if (t) lista.push(t);
  }
  return lista;
}

/** Texto do gráfico: o HTML do cartão, com os gráficos de linha "desenhados" (no HTML eles só existem após medir a tela). */
function textosDoGrafico(amb: Ambiente, r: Rodada): string[] {
  const interior = new Map<string, string>();
  for (const [id, desenhar] of r.desenhos) {
    const area = { ...AREA_LINHA, innerHTML: '' };
    desenhar(area);
    interior.set(id, area.innerHTML);
  }
  const html = r.html.replace(/<svg id="(lf\d+)"([^>]*)><\/svg>/g, (_m, id: string, resto: string) => {
    const dentro = interior.get(id);
    if (dentro === undefined) throw new Error(`gráfico de linha ${id} sem desenho`);
    return `<svg ${resto}>${dentro}</svg>`;
  });
  return textosDe(amb, html);
}

/** Texto corrido da conclusão: só tira as marcas, sem inserir espaços entre os trechos. */
function textoSimples(amb: Ambiente, html: string): string {
  const molde = amb.janela.document.createElement('template');
  molde.innerHTML = html;
  return String(molde.content.textContent).replace(/\s+/g, ' ').trim();
}

// ---------------------------------------------------------------- extração

const ORDEM_CAMPOS = (api: Api) => api.FIELDS.flatMap(([, campos]) => campos.map(([k]) => k));

function mePreenchido(api: Api): Record<string, string> {
  const valores: Record<string, string> = {};
  for (const [, campos] of api.FIELDS) {
    for (const [k, , placeholder] of campos) {
      const v = SUBSTITUTO_PLACEHOLDER[k] ?? placeholder.replace(/^ex\.:\s*/, '');
      if (!/^\d+([.,]\d+)?$/.test(v)) throw new Error(`placeholder de "${k}" não é número: "${placeholder}"`);
      valores[k] = v;
    }
  }
  return valores;
}

export function extrairTudo(): { dados: DadosBrutos; textos: Textos } {
  const amb = criarAmbiente();
  const { api } = amb;
  const padrao = { m24: 'eb', lot: 0 };
  const cheio = mePreenchido(api);
  const chavesDoCampo = ORDEM_CAMPOS(api);

  // ---- capítulos e figuras (estado do HTML vazio)
  const capitulos: CapituloBruto[] = api.CH.map(([id, titulo, abertura]) => ({ id, titulo, abertura }));
  const cartoes: Cartao[] = capitulos.flatMap((c) => api.cartoesDe(c.id));
  if (cartoes.length !== api.K.length) throw new Error('há cartões em K fora dos capítulos de CH');
  const idDe = (k: Cartao) => `${k.ch}:${k.fig}`;
  if (new Set(cartoes.map(idDe)).size !== cartoes.length) throw new Error('capítulo:fig não é único');

  const lidas = new Map<string, Set<string>>(cartoes.map((k) => [idDe(k), new Set<string>()]));
  const figuras: FiguraBruta[] = cartoes.map((k) => {
    const r = rodar(amb, k, { ufs: [], me: {}, ...padrao }, lidas.get(idDe(k))!);
    return {
      capitulo: k.ch,
      fig: k.fig,
      titulo: k.t,
      nota: k.note ?? null,
      chamadas: dividirChamadas(r.html, r.chamadas, idDe(k)),
    };
  });

  // ---- gabarito de textos (e, de passagem, as leituras de S.me para meKeys)
  const mudou = new Set<string>();
  const cenarios: CenarioTexto[] = [];
  const registrar = (
    ufs: string[], me: 'vazio' | 'preenchido', m24: string, lot: number, quais: Cartao[],
  ) => {
    const cartoesDoCenario: Record<string, CartaoTexto> = {};
    for (const k of quais) {
      const r = rodar(amb, k, { ufs, me: me === 'vazio' ? {} : cheio, m24, lot }, lidas.get(idDe(k))!);
      cartoesDoCenario[idDe(k)] = { tk: textoSimples(amb, r.tkHtml), grafico: textosDoGrafico(amb, r) };
      if (m24 === padrao.m24 && lot === padrao.lot) {
        const base = rodar(amb, k, { ufs, me: me === 'vazio' ? cheio : {}, m24, lot }, lidas.get(idDe(k))!);
        if (base.tkHtml !== r.tkHtml || base.html !== r.html) mudou.add(idDe(k));
      }
    }
    return cartoesDoCenario;
  };
  const rotulo = (ufs: string[]) => (ufs.length ? ufs.join('+') : 'nenhum');
  for (const ufs of SELECOES) {
    for (const me of ['vazio', 'preenchido'] as const) {
      cenarios.push({
        id: `ufs=${rotulo(ufs)}|me=${me}`, ufs, me, ...padrao, completo: true,
        cartoes: registrar(ufs, me, padrao.m24, padrao.lot, cartoes),
      });
    }
  }
  const estados = cartoes.find((k) => k.ch === 'indices' && k.fig === 'Tabela por estado')!;
  const lotacao = cartoes.find((k) => k.ch === 'infra' && k.fig === 'Tabela por estado')!;
  for (const m24 of METRICAS.filter((m) => m !== padrao.m24)) {
    for (const ufs of SELECOES_METRICA) {
      for (const me of ['vazio', 'preenchido'] as const) {
        cenarios.push({
          id: `m24=${m24}|ufs=${rotulo(ufs)}|me=${me}`, ufs, me, m24, lot: 0, completo: false,
          cartoes: registrar(ufs, me, m24, 0, [estados]),
        });
      }
    }
  }
  for (const ufs of SELECOES_LOTACAO) {
    for (const me of ['vazio', 'preenchido'] as const) {
      cenarios.push({
        id: `lot=1|ufs=${rotulo(ufs)}|me=${me}`, ufs, me, m24: padrao.m24, lot: 1, completo: false,
        cartoes: registrar(ufs, me, padrao.m24, 1, [lotacao]),
      });
    }
  }
  amb.verificarRede();

  // ---- meKeys: tudo o que o cartão leu de S.me em qualquer cenário; conferido contra a mudança real da saída
  for (const f of figuras) {
    const id = `${f.capitulo}:${f.fig}`;
    const desconhecidas = [...lidas.get(id)!].filter((k) => !chavesDoCampo.includes(k));
    if (desconhecidas.length) throw new Error(`${id} leu chave fora de FIELDS: ${desconhecidas.join(', ')}`);
    f.meKeys = chavesDoCampo.filter((k) => lidas.get(id)!.has(k));
    const mudaComMe = mudou.has(id);
    if (mudaComMe !== f.meKeys.length > 0) {
      throw new Error(`${id}: meKeys=[${f.meKeys}] mas a saída ${mudaComMe ? 'muda' : 'não muda'} com os números do produtor`);
    }
  }

  const D = serializar(api.D, 'D') as Record<string, unknown>;
  return {
    dados: { capitulos, figuras, D },
    textos: { mePreenchido: cheio, cenarios },
  };
}

// ---------------------------------------------------------------- linha de comando

function executar(): void {
  const conferir = process.argv.includes('--conferir');
  const { dados, textos } = extrairTudo();
  const arquivos: [string, string][] = [
    [CAMINHO_FIGURAS, formatarJson(dados)],
    [CAMINHO_TEXTOS, formatarJson(textos)],
  ];
  const diferentes: string[] = [];
  for (const [caminho, novo] of arquivos) {
    const arquivo = daRaiz(caminho);
    let atual: string | null = null;
    try {
      atual = readFileSync(arquivo, 'utf-8');
    } catch {
      atual = null;
    }
    if (conferir) {
      if (atual !== novo) diferentes.push(caminho);
    } else if (atual !== novo) {
      writeFileSync(arquivo, novo);
      console.log(`gravado: ${caminho}`);
    } else {
      console.log(`sem mudanças: ${caminho}`);
    }
  }
  if (conferir) {
    if (diferentes.length === 0) {
      console.log(
        `extração conferida: ${dados.figuras.length} figuras em ${dados.capitulos.length} capítulos, ` +
          `${textos.cenarios.length} cenários de texto, 0 diferenças`,
      );
      return;
    }
    console.error(`desatualizado em relação ao HTML do cliente: ${diferentes.join(', ')}`);
    console.error('rode `npm run extrair-html` e revise a diferença antes de commitar.');
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) executar();

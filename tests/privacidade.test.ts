// Guarda técnica da privacidade (Tarefa 10, Ruling 11): o texto mostrado ao produtor só afirma o que a arquitetura sustenta,
// e esta guarda falha se o código passar a poder enviar, guardar fora da aba ou rastrear qualquer coisa.
// A auditoria que baseia a lista está em .superpowers/sdd/…/task-10-report.md; `npm run verificar-dist` só barra ENDEREÇOS
// externos (não barra `fetch` para o próprio servidor, cookies nem `localStorage`), por isso a varredura abaixo existe.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createElement } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { TEXTO_PRIVACIDADE, TEXTO_PRIVACIDADE_CURTO } from '../src/components/AvisoPrivacidade';
import { CAMPOS } from '../src/data/campos';
import * as LINKS from '../src/data/links';
import { CHAVE_ARMAZENAMENTO, ESTADO_INICIAL, salvarEstado } from '../src/state/pagina';
import { abrirMeusIndices } from './ajuda-figuras';

const RAIZ = process.cwd();

function listar(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? listar(caminho) : [caminho];
  });
}

/** Código-fonte da ferramenta: tudo em `src` (menos os JSON de dados, que são números e textos do relatório) e `index.html`. */
const ARQUIVOS = [
  ...listar(join(RAIZ, 'src')).filter((f) => /\.(ts|tsx|css|html)$/.test(f)),
  join(RAIZ, 'index.html'),
  join(RAIZ, 'vite.config.ts'),
].map((f) => ({ nome: relative(RAIZ, f), texto: readFileSync(f, 'utf8') }));

/** Itens da auditoria: nada disto pode aparecer na ferramenta. Cada um diz por quê. */
const PROIBIDOS: Array<{ re: RegExp; porque: string }> = [
  // envio de dados
  { re: /\bfetch\s*\(/, porque: 'fetch (requisição de rede, mesmo para o próprio servidor)' },
  { re: /XMLHttpRequest/, porque: 'XMLHttpRequest' },
  { re: /\bWebSocket\b/, porque: 'WebSocket' },
  { re: /\bEventSource\b/, porque: 'EventSource' },
  { re: /sendBeacon/, porque: 'navigator.sendBeacon' },
  { re: /\bnew\s+(?:Shared)?Worker\b|importScripts/, porque: 'Worker/importScripts (código e rede fora da página)' },
  { re: /\bBroadcastChannel\b/, porque: 'BroadcastChannel' },
  { re: /\bimport\s*\(/, porque: 'import() dinâmico (poderia carregar código por endereço)' },
  { re: /<(?:iframe|embed|object|form)\b/i, porque: 'iframe/embed/object/form (carrega ou envia para fora)' },
  { re: /\bonSubmit\b|\baction\s*=/, porque: 'envio de formulário' },
  { re: /<(?:img|script|link|source|video|audio)\b[^>]*\b(?:src|href)\s*=\s*["']?\s*(?:https?:)?\/\//i, porque: 'recurso externo por endereço' },
  { re: /\bnew\s+Image\s*\(/, porque: 'new Image() (usado como pixel de rastreio)' },
  // guarda fora da aba
  { re: /localStorage/, porque: 'localStorage (sobreviveria ao fechar a aba)' },
  { re: /document\s*\.\s*cookie|\bcookieStore\b/, porque: 'cookies (iriam em toda requisição ao servidor)' },
  { re: /indexedDB|openDatabase/, porque: 'bancos do navegador (IndexedDB/WebSQL)' },
  { re: /\bcaches\s*\.|serviceWorker/, porque: 'cache/service worker' },
  { re: /window\s*\.\s*name\b/, porque: 'window.name (sobrevive a mudança de página)' },
  // dados no endereço
  { re: /\b(?:pushState|replaceState)\b/, porque: 'history com dados' },
  { re: /location\s*\.\s*(?:assign|replace|search)\b|location\s*\.\s*(?:hash|href)\s*=/, porque: 'escrever dados no endereço da página' },
  // analytics e telemetria
  { re: /gtag|\bga\s*\(|googletagmanager|google-analytics|\bfbq\b/i, porque: 'Google Analytics/Tag Manager/Meta Pixel' },
  { re: /analytics|telemetr|hotjar|matomo|plausible|sentry|clarity|mixpanel|datadog|logrocket|fullstory|\btracker\b|\bpixel\b/i, porque: 'biblioteca ou termo de análise/telemetria' },
];

describe('varredura do código (src, index.html, vite.config.ts)', () => {
  it('encontra os arquivos esperados (a varredura não está vazia)', () => {
    expect(ARQUIVOS.length).toBeGreaterThan(60);
    expect(ARQUIVOS.some((a) => a.nome === 'index.html')).toBe(true);
    expect(ARQUIVOS.some((a) => a.nome === 'src/App.tsx')).toBe(true);
  });

  for (const { re, porque } of PROIBIDOS) {
    it(`não aparece: ${porque}`, () => {
      const achados = ARQUIVOS.filter((a) => re.test(a.texto)).map((a) => a.nome);
      expect(achados, `${porque} em: ${achados.join(', ')}`).toEqual([]);
    });
  }

  it('a lista proibida pega de verdade (cada padrão reconhece um exemplo)', () => {
    const exemplos = [
      'await fetch("/x")', 'new XMLHttpRequest()', 'new WebSocket(u)', 'new EventSource(u)', 'navigator.sendBeacon(u)',
      'new Worker(u)', 'import("https://x")', '<form>', '<img src="https://a.com/p.gif">', 'new Image()',
      'localStorage.setItem()', 'document.cookie = "a=1"', 'indexedDB.open()', 'caches.open()', 'window.name = "x"',
      'history.pushState({}, "")', 'location.search', 'location.hash = "#x"', 'gtag("event")', 'ga("send")', 'Sentry.init()',
    ];
    const pegos = exemplos.filter((e) => PROIBIDOS.some((p) => p.re.test(e)));
    expect(pegos).toEqual(exemplos);
  });

  it('o único uso do endereço é LER o "#" (âncora) e os links "#…" são fixos, sem dado do produtor', () => {
    const lendoHash = ARQUIVOS.filter((a) => /location\s*\.\s*hash/.test(a.texto)).map((a) => a.nome);
    expect(lendoHash).toEqual(['src/lib/useTemasAbertos.ts']);
    const links = ARQUIVOS.flatMap((a) => [...a.texto.matchAll(/href=\{?[`"']#([^`"'}]*)[`"']?\}?/g)].map((m) => `${a.nome}: ${m[1]}`));
    // Só id fixo ou id de tema/capítulo/figura/resultado de busca (todos vêm dos dados do relatório); nunca `valores`/`estado`.
    for (const l of links) expect(l, l).not.toMatch(/valor|estado|texto|digit|ufs/i);
  });
});

describe('endereços externos: só os três links do cliente, em src/data/links.ts, e só como href de link', () => {
  const LIBERADOS = [
    'https://www.scotconsultoria.com.br/',
    'https://confinabrasil.com/',
    'https://materiais.confinabrasil.com/baixar-benchmarking-cb-2026',
  ];
  const ENDERECO = /(?:https?|wss?|ftp):\/\/|(?<![\w:/.])\/\/[a-z0-9-]+\.[a-z0-9-]+/i;
  const CONSTANTES = ['LINK_SCOT', 'LINK_CONFINA', 'LINK_BENCHMARKING_COMPLETO'];

  it('src/data/links.ts tem exatamente os três endereços liberados, e nenhum outro', () => {
    expect(LINKS.LINKS_EXTERNOS).toEqual(LIBERADOS);
    expect([LINKS.LINK_SCOT, LINKS.LINK_CONFINA, LINKS.LINK_BENCHMARKING_COMPLETO]).toEqual(LIBERADOS);
    const links = ARQUIVOS.find((a) => a.nome === 'src/data/links.ts')!;
    const achados = [...mascararSoComentarios(links.texto).matchAll(/https?:\/\/[^\s'"`]+/g)].map((m) => m[0]);
    expect(achados.sort()).toEqual([...LIBERADOS].sort());
  });

  it('nenhum outro arquivo de src, index.html ou vite.config.ts tem endereço externo escrito', () => {
    const fora = ARQUIVOS.filter((a) => a.nome !== 'src/data/links.ts' && ENDERECO.test(a.texto)).map((a) => a.nome);
    expect(fora).toEqual([]);
  });

  it('o detector reconhece endereço completo e de protocolo relativo, e ignora caminhos', () => {
    for (const e of ['"https://x.com/"', "'http://x.com'", '"wss://x.com"', '"//cdn.x.com/a.js"']) expect(ENDERECO.test(e), e).toBe(true);
    for (const e of ['"./a//b.png"', 'a // comentário', '"/x/y"']) expect(ENDERECO.test(e), e).toBe(false);
  });

  /** Cada uso de uma constante de link em .tsx/.ts (fora de links.ts) tem de ser `href={LINK_X}` num <a target="_blank" rel="noopener noreferrer">. */
  const usos = ARQUIVOS.filter((a) => a.nome !== 'src/data/links.ts' && !a.nome.endsWith('.css')).flatMap((a) =>
    [...mascarar(a.texto).matchAll(/\bLINK(?:S_EXTERNOS|_[A-Z_]+)\b/g)].map((m) => ({ arquivo: a, nome: m[0], indice: m.index! })),
  );

  it('as constantes só são usadas como href={…} de <a> com target="_blank" e rel="noopener noreferrer" (ou importadas)', () => {
    expect(usos.length).toBeGreaterThan(0);
    for (const u of usos) {
      const linha = u.arquivo.texto.slice(0, u.indice).split('\n').pop()! + u.arquivo.texto.slice(u.indice).split('\n')[0];
      if (/^\s*import\b/.test(linha) || /^\s*\*|^\s*\/\//.test(linha)) continue; // importação ou comentário
      expect(CONSTANTES, `${u.arquivo.nome}: ${u.nome}`).toContain(u.nome);
      const tag = achaTagAbertura(u.arquivo.texto, u.indice);
      expect(tag, `${u.arquivo.nome}: ${u.nome} fora de uma tag`).not.toBeNull();
      expect(tag, u.arquivo.nome).toMatch(/^<a\b/);
      expect(tag, u.arquivo.nome).toContain(`href={${u.nome}}`);
      expect(tag, u.arquivo.nome).toContain('target="_blank"');
      expect(tag, u.arquivo.nome).toContain('rel="noopener noreferrer"');
    }
  });

  it('o cabeçalho usa os dois links das logos', () => {
    const nomes = usos.filter((u) => u.arquivo.nome === 'src/components/Cabecalho.tsx').map((u) => u.nome);
    expect(nomes).toContain('LINK_SCOT');
    expect(nomes).toContain('LINK_CONFINA');
  });

  it('o verificador de uso reprova um link fora do padrão (href sem target, ou constante em outro lugar)', () => {
    expect(achaTagAbertura('<a href={LINK_SCOT}>x</a>', 10)).not.toContain('target="_blank"');
    expect(achaTagAbertura('const x = LINK_SCOT;', 12)).toBeNull();
  });
});

/** Só os comentários viram espaços (os textos entre aspas ficam, para achar endereços escritos neles). */
function mascararSoComentarios(texto: string): string {
  return texto.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/(^|[^:])\/\/[^\n]*/g, (_, p) => p);
}

/** A tag JSX de abertura (de `<` a `>`) que contém a posição, ou null. */
function achaTagAbertura(texto: string, indice: number): string | null {
  const ini = texto.lastIndexOf('<', indice);
  if (ini === -1 || texto.slice(ini, indice).includes('>')) return null;
  const fim = texto.indexOf('>', indice);
  return fim === -1 ? null : texto.slice(ini, fim + 1);
}

/** Troca por espaços o conteúdo de comentários e de textos entre aspas, mantendo as posições (as chaves dentro deles não contam). */
function mascarar(texto: string): string {
  let saida = '';
  let i = 0;
  while (i < texto.length) {
    const c = texto[i];
    const d = texto[i + 1];
    if (c === '/' && d === '/') {
      while (i < texto.length && texto[i] !== '\n') { saida += ' '; i++; }
    } else if (c === '/' && d === '*') {
      const fim = texto.indexOf('*/', i + 2);
      const ate = fim === -1 ? texto.length : fim + 2;
      saida += texto.slice(i, ate).replace(/[^\n]/g, ' ');
      i = ate;
    } else if (c === '"' || c === "'" || c === '`') {
      saida += c;
      i++;
      while (i < texto.length && texto[i] !== c) {
        if (texto[i] === '\\') { saida += ' '; i++; }
        saida += texto[i] === '\n' ? '\n' : ' ';
        i++;
      }
      if (i < texto.length) { saida += c; i++; }
    } else {
      saida += c;
      i++;
    }
  }
  return saida;
}

/** Intervalos [início, fim) dos blocos `try { … }` que são seguidos de `catch`. */
function blocosTry(codigo: string): Array<[number, number]> {
  const blocos: Array<[number, number]> = [];
  for (const m of codigo.matchAll(/\btry\s*\{/g)) {
    const abre = m.index! + m[0].length - 1;
    let nivel = 0;
    let j = abre;
    for (; j < codigo.length; j++) {
      if (codigo[j] === '{') nivel++;
      else if (codigo[j] === '}' && --nivel === 0) break;
    }
    if (/^\s*catch\b/.test(codigo.slice(j + 1))) blocos.push([abre, j]);
  }
  return blocos;
}

describe('sessionStorage: único lugar de guarda, sempre dentro de try/catch', () => {
  const ARMAZENAMENTO = ['src/App.tsx', 'src/state/pagina.ts'];
  const dentroDeTry = (a: { nome: string; texto: string }, re: RegExp) => {
    const codigo = mascarar(a.texto);
    const blocos = blocosTry(codigo);
    return [...codigo.matchAll(re)].map((m) => ({
      indice: m.index!,
      dentro: blocos.some(([ini, fim]) => m.index! > ini && m.index! < fim),
    }));
  };

  it('só App.tsx (abre o armazenamento) e state/pagina.ts (lê e grava) o usam', () => {
    const usam = ARQUIVOS.filter((a) => /sessionStorage|\.(?:getItem|setItem|removeItem)\s*\(|\.clear\s*\(\)/.test(mascarar(a.texto))).map((a) => a.nome);
    expect(usam.sort()).toEqual([...ARMAZENAMENTO].sort());
  });

  it('toda menção a sessionStorage, getItem e setItem está dentro de um try que tem catch', () => {
    for (const nome of ARMAZENAMENTO) {
      const a = ARQUIVOS.find((x) => x.nome === nome)!;
      const usos = dentroDeTry(a, /sessionStorage|\.(?:getItem|setItem|removeItem)\s*\(/g);
      expect(usos.length, nome).toBeGreaterThan(0);
      for (const u of usos) expect(u.dentro, `${nome} @${u.indice}`).toBe(true);
    }
  });

  it('o detector de try/catch reconhece o certo e o errado', () => {
    const certo = { nome: 'x', texto: 'function f(){ try { return window.sessionStorage; } catch { return null; } }' };
    const errado = { nome: 'x', texto: 'function f(){ return window.sessionStorage; }' };
    const semCatch = { nome: 'x', texto: 'function f(){ try { return window.sessionStorage; } finally { } }' };
    expect(dentroDeTry(certo, /sessionStorage/g).map((u) => u.dentro)).toEqual([true]);
    expect(dentroDeTry(errado, /sessionStorage/g).map((u) => u.dentro)).toEqual([false]);
    expect(dentroDeTry(semCatch, /sessionStorage/g).map((u) => u.dentro)).toEqual([false]);
  });
});

describe('o que é guardado (e o que nunca é)', () => {
  it('só as cinco chaves do estado da página, em uma única chave de sessionStorage, sem identidade', () => {
    const gravado: Record<string, string> = {};
    salvarEstado({ setItem: (k, v) => { gravado[k] = v; } }, {
      ...ESTADO_INICIAL, ufs: ['GO'], depreciacao: 'sim', valores: { 'machos.gmd': '1,6' }, calcularAuto: true,
    });
    expect(Object.keys(gravado)).toEqual([CHAVE_ARMAZENAMENTO]);
    expect(Object.keys(JSON.parse(gravado[CHAVE_ARMAZENAMENTO])).sort()).toEqual(['calcularAuto', 'decisoes', 'depreciacao', 'ufs', 'valores']);
  });

  it('nenhum campo da ferramenta pede identidade (nome, e-mail, telefone, documento, login, senha)', () => {
    const identidade = /e-?mail|telefone|celular|whats|cpf|cnpj|documento|login|senha|propriet[áa]rio|fazenda|munic[ií]pio|endere[çc]o/i;
    for (const c of CAMPOS) expect(`${c.chave} ${c.nome}`, c.chave).not.toMatch(identidade);
    const naoUsaCampoDeTexto = ARQUIVOS.filter((a) => /type=["'](?:email|tel|password|url)["']/.test(a.texto)).map((a) => a.nome);
    expect(naoUsaCampoDeTexto).toEqual([]);
  });
});

describe('na prática: usar a página não envia nem guarda nada fora da aba', () => {
  beforeEach(() => window.sessionStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('digitar, escolher estados e limpar não chama rede, não grava cookie nem localStorage', async () => {
    const rede = {
      fetch: vi.fn(),
      xhr: vi.spyOn(XMLHttpRequest.prototype, 'send'),
      beacon: vi.fn(),
      ws: vi.fn(),
    };
    vi.stubGlobal('fetch', rede.fetch);
    vi.stubGlobal('WebSocket', rede.ws);
    Object.defineProperty(navigator, 'sendBeacon', { value: rede.beacon, configurable: true });
    const gravaLocal = vi.spyOn(Storage.prototype, 'setItem');

    const u = userEvent.setup();
    render(createElement(App));
    await u.click(screen.getByRole('button', { name: 'Goiás (GO)' }));
    abrirMeusIndices();
    const campo = screen.getAllByRole('textbox').find((c) => (c as HTMLInputElement).type === 'text' && c.getAttribute('inputmode') === 'decimal')!;
    await u.type(campo, '1,75');
    expect(window.sessionStorage.getItem(CHAVE_ARMAZENAMENTO)).toContain('1,75');

    expect(rede.fetch).not.toHaveBeenCalled();
    expect(rede.xhr).not.toHaveBeenCalled();
    expect(rede.beacon).not.toHaveBeenCalled();
    expect(rede.ws).not.toHaveBeenCalled();
    expect(document.cookie).toBe('');
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(1);
    expect(window.location.hash).toBe('');
    // Toda gravação foi para a sessionStorage da aba (o jsdom usa o mesmo protótipo para as duas; o localStorage ficou vazio).
    expect(gravaLocal).toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
  });
});

const normalizar = (s: string) => s.replace(/\s+/g, ' ').trim();

describe('o texto mostrado ao produtor', () => {
  const FRASES = [
    'Seus números ficam só no seu aparelho.',
    'Eles não são enviados à Scot nem a ninguém, e a Scot não tem como consultá-los.',
    'A ferramenta não pede nome, e-mail nem login.',
    'Ficam só nesta aba do navegador, que os descarta ao fechá-la.',
    'Para apagá-los agora, use Limpar meus dados.',
  ];

  it('as quatro afirmações verdadeiras estão no texto, na ordem', () => {
    expect(TEXTO_PRIVACIDADE).toBe(FRASES.join(' '));
  });

  it('aparece no início do painel "Comece por você", sem abrir nada, antes dos estados', () => {
    render(createElement(App));
    const painel = document.getElementById('comece') as HTMLElement;
    const aviso = within(painel).getByTestId('aviso-privacidade');
    expect(normalizar(aviso.textContent ?? '')).toBe(TEXTO_PRIVACIDADE);
    expect(aviso).not.toHaveAttribute('hidden');
    expect(aviso.closest('[hidden]')).toBeNull();
    expect(aviso.closest('button, details')).toBeNull();
    const estados = within(painel).getByRole('heading', { level: 3, name: '1. Estados' });
    expect(aviso.compareDocumentPosition(estados) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(painel.textContent).not.toMatch(/Nada sai do seu aparelho/);
  });

  it('a versão curta fica junto ao botão "Limpar meus dados"', () => {
    render(createElement(App));
    abrirMeusIndices();
    const painel = document.getElementById('comece') as HTMLElement;
    const curto = within(painel).getByTestId('aviso-privacidade-curto');
    expect(normalizar(curto.textContent ?? '')).toBe(TEXTO_PRIVACIDADE_CURTO);
    expect(TEXTO_PRIVACIDADE_CURTO.length).toBeLessThan(TEXTO_PRIVACIDADE.length);
    const limpar = within(painel).getByRole('button', { name: 'Limpar meus dados' });
    expect(limpar.parentElement).toBe(curto.parentElement);
  });

  it('nenhum texto da página promete o que a arquitetura não sustenta', () => {
    render(createElement(App));
    const proibidas = [/criptograf/i, /servidor seguro/i, /armazenad[oa]s? com seguran/i, /anonimiz/i, /an[ôo]nim/i, /100% (?:seguro|privad)/i, /ninguém consegue consultá/i, /eles somem/i, /somem ao fechar/i, /apagad[oa]s? para sempre/i];
    const textoDaPagina = document.body.textContent ?? '';
    for (const re of proibidas) expect(textoDaPagina, String(re)).not.toMatch(re);
    for (const a of ARQUIVOS.filter((x) => x.nome.endsWith('.tsx') || x.nome.endsWith('.ts'))) {
      for (const re of proibidas) expect(a.texto, `${a.nome} ${re}`).not.toMatch(re);
    }
  });
});

describe('documentos', () => {
  const guia = normalizar(readFileSync(join(RAIZ, 'GUIA-TI.md'), 'utf8'));
  const leia = normalizar(readFileSync(join(RAIZ, 'README.md'), 'utf8'));

  it('GUIA-TI e README trazem o mesmo texto que o produtor lê', () => {
    expect(guia).toContain(TEXTO_PRIVACIDADE);
    expect(leia).toContain(TEXTO_PRIVACIDADE);
  });

  it('GUIA-TI e README dizem que o site anfitrião pode ter registros e rastreadores próprios e pedem à TI que não acrescente os seus', () => {
    for (const doc of [guia, leia]) {
      expect(doc).toMatch(/site que hospeda/i);
      expect(doc).toMatch(/registros? de acesso/i);
      expect(doc).toMatch(/rastreadores/i);
      expect(doc).toMatch(/não acrescente/i);
    }
    expect(guia).toMatch(/sem avisar o produtor/i);
  });
});

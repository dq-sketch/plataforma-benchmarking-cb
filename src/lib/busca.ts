import { CHAVES_TABELA_18 } from '../components/figuras/indices';
import { figurasDoCapitulo } from '../components/figuras/registro';
import { DADOS } from '../data/relatorio/dados';
import { CAPITULOS } from './capitulos';
import { TEMAS, temaDoCapitulo } from './temas';

/** Uma coisa que a busca acha: um tema, um capítulo ou uma figura. `alvo` é o id do elemento na página (`#alvo`). */
export interface EntradaBusca {
  alvo: string;
  /** Título do tema onde o alvo está. */
  tema: string;
  /** Título do capítulo (vazio nas entradas de tema). */
  capitulo: string;
  /** Rótulo da figura no relatório ("Figura 34", "Tabela 18"); vazio em temas e capítulos. */
  rotulo: string;
  titulo: string;
  /** Tudo o que a busca lê além do título. */
  texto: string;
}

/** Minúsculas, sem acentos e com os espaços colapsados: "  Nutrição " → "nutricao". */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Alguns argumentos do figuras.json são trechos de HTML escritos à mão: fica só o texto (sem marcas nem entidades). */
function textoSemMarcas(s: string): string {
  return s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:#\d+|#x[\da-f]+|[a-z]+);/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Réguas (`k`, chave do indicador no HTML) que o cartão da figura realmente mostra, quando o figuras.json tem mais linhas
 * do que a página: o resultado da busca nunca pode apontar para um texto que o cartão não exibe. Figura fora da lista
 * mostra tudo o que está no figuras.json. (Tabela 18: as idades de entrada e de saída saíram da ferramenta.)
 */
const REGUAS_MOSTRADAS: Readonly<Record<string, readonly string[]>> = {
  'indices:Tabela 18': CHAVES_TABELA_18,
};

/** Todas as strings (recursivo) de um valor do figuras.json, na ordem em que aparecem; objetos com `k` fora de `permitidas` ficam de fora. */
function strings(valor: unknown, saida: string[] = [], permitidas?: readonly string[]): string[] {
  if (typeof valor === 'string') {
    if (valor.trim() !== '') saida.push(valor.includes('<') ? textoSemMarcas(valor) : valor);
  } else if (Array.isArray(valor)) {
    for (const v of valor) strings(v, saida, permitidas);
  } else if (valor !== null && typeof valor === 'object') {
    const k = (valor as { k?: unknown }).k;
    if (permitidas && typeof k === 'string' && !permitidas.includes(k)) return saida;
    for (const v of Object.values(valor)) strings(v, saida, permitidas);
  }
  return saida;
}

let cache: readonly EntradaBusca[] | null = null;

/**
 * Índice da busca, montado uma vez: os 5 temas, os 11 capítulos e as figuras do registro (`fig-<capítulo>-<n>`, a mesma
 * ordem e os mesmos títulos da página). O texto de cada figura vem do `figuras.json` (nada digitado à mão); as conclusões
 * calculadas na hora (ReactNode) não entram.
 */
export function montarIndice(): readonly EntradaBusca[] {
  if (cache) return cache;
  const entradas: EntradaBusca[] = [];
  for (const t of TEMAS) {
    entradas.push({ alvo: t.id, tema: t.titulo, capitulo: '', rotulo: '', titulo: t.titulo, texto: t.descricao });
  }
  for (const c of CAPITULOS) {
    const tema = temaDoCapitulo(c.id)?.titulo ?? '';
    entradas.push({ alvo: c.id, tema, capitulo: c.titulo, rotulo: '', titulo: c.titulo, texto: c.abertura });
  }
  for (const c of CAPITULOS) {
    const tema = temaDoCapitulo(c.id)?.titulo ?? '';
    figurasDoCapitulo(c.id).forEach((f, i) => {
      // O rótulo repete-se entre capítulos ("Tabela por estado"): a figura do figuras.json se acha pelo capítulo e pelo rótulo.
      const bruta = DADOS.figuras.find((b) => b.capitulo === c.id && b.fig === f.fig);
      const partes = [f.fig, f.titulo, f.nota ?? '', c.titulo, c.abertura];
      if (bruta) {
        const permitidas = Object.hasOwn(REGUAS_MOSTRADAS, `${c.id}:${f.fig}`) ? REGUAS_MOSTRADAS[`${c.id}:${f.fig}`] : undefined;
        for (const chamada of bruta.chamadas) strings(chamada.args, partes, permitidas);
        strings((bruta.meKeys ?? []).filter((k) => !permitidas || permitidas.includes(k)), partes);
      }
      entradas.push({
        alvo: `fig-${c.id}-${i + 1}`,
        tema,
        capitulo: c.titulo,
        rotulo: f.fig,
        titulo: f.titulo,
        texto: partes.filter((p) => p !== '').join(' '),
      });
    });
  }
  cache = entradas;
  return entradas;
}

/** Só palavras (letras e números, sem acento), cada uma cercada de espaços: " mortalidade anual ". */
function palavras(texto: string): string {
  const p = normalizar(texto).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return p === '' ? ' ' : ` ${p} `;
}

const normalizadas = new WeakMap<EntradaBusca, { titulo: string; tudo: string }>();

function normalizada(e: EntradaBusca): { titulo: string; tudo: string } {
  let n = normalizadas.get(e);
  if (!n) {
    n = { titulo: palavras(`${e.rotulo} ${e.titulo}`), tudo: palavras(`${e.rotulo} ${e.titulo} ${e.texto}`) };
    normalizadas.set(e, n);
  }
  return n;
}

/**
 * Entradas em que todos os termos da consulta aparecem (no título ou no texto, sem importar acento nem caixa). Cada termo
 * vale como começo de palavra: "nutri" acha "nutrição", mas "idade" não acha "mortalidade" nem "sanidade".
 * Primeiro vêm as que têm todos os termos no título, depois as que têm mais termos no título; o resto segue a ordem do índice.
 * Consulta vazia devolve lista vazia.
 */
export function buscar(indice: readonly EntradaBusca[], consulta: string, limite = 12): EntradaBusca[] {
  const termos = palavras(consulta).split(' ').filter(Boolean);
  if (termos.length === 0) return [];
  const achados: { e: EntradaBusca; noTitulo: number; posicao: number }[] = [];
  indice.forEach((e, posicao) => {
    const n = normalizada(e);
    if (!termos.every((t) => n.tudo.includes(` ${t}`))) return;
    achados.push({ e, noTitulo: termos.filter((t) => n.titulo.includes(` ${t}`)).length, posicao });
  });
  achados.sort((a, b) => {
    const todosA = a.noTitulo === termos.length ? 1 : 0;
    const todosB = b.noTitulo === termos.length ? 1 : 0;
    return todosB - todosA || b.noTitulo - a.noTitulo || a.posicao - b.posicao;
  });
  return achados.slice(0, Math.max(0, limite)).map((a) => a.e);
}

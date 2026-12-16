import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { BaseReferencia, Estatistica, Grupo, IndicadorId } from '../src/data/tipos';

/** Nome curto de cada indicador nas mensagens de divergência. */
const ROTULO: Record<IndicadorId, string> = {
  peso_entrada: 'Peso de entrada',
  peso_saida: 'Peso de saída',
  dias_cocho: 'Dias de cocho',
  cms: 'CMS',
  gmd: 'GMD',
  gmc: 'GMC',
  ca: 'CA',
  eb: 'EB',
  rc: 'RC',
  custo_nutricional: 'Custo nutricional',
  custo_operacional: 'Custo operacional',
  diaria: 'Diária',
  custo_arroba: 'Custo por @',
};

type Celula = number | null | boolean;
type Tabela = { cabecalho: string[]; linhas: string[][] };

const ESTATISTICAS = ['min', 'media', 'mediana', 'max'] as const;
const NAO_REPORTADAS = ['q1', 'q3', 'n'] as const;

// ---------------------------------------------------------------- leitura do relatório

function celulaTexto(c: string): string {
  return c.replace(/\*\*/g, '').trim();
}

function linhaDeTabela(linha: string): string[] {
  return linha.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(celulaTexto);
}

/** Localiza a tabela pela legenda em negrito (`**Tabela N.` / `**Figura N.`). */
function acharTabela(linhas: string[], legenda: string): Tabela | null {
  const i = linhas.findIndex((l) => l.startsWith(`**${legenda}.`));
  if (i < 0) return null;
  let k = i + 1;
  while (k < linhas.length && !linhas[k].startsWith('|')) {
    if (linhas[k].startsWith('**')) return null; // outra legenda antes de achar a tabela
    k++;
  }
  const bloco: string[][] = [];
  while (k < linhas.length && linhas[k].startsWith('|')) {
    bloco.push(linhaDeTabela(linhas[k]));
    k++;
  }
  if (bloco.length < 3) return null; // cabeçalho + separador + ao menos uma linha
  return { cabecalho: bloco[0], linhas: bloco.slice(2) };
}

/** `379,9` → 379.9; `-` → null; qualquer outra coisa → undefined (ilegível). */
function numeroPtBr(texto: string): number | null | undefined {
  const t = texto.replace(/\*+$/, '').trim();
  if (t === '-') return null;
  if (!/^\d+(,\d+)?$/.test(t)) return undefined;
  return Number(t.replace(',', '.'));
}

function mostrar(v: Celula | undefined): string {
  if (v === undefined) return 'ausente';
  if (typeof v === 'boolean') return v ? 'sim' : 'não';
  return v === null ? 'null' : String(v);
}

// ---------------------------------------------------------------- comparação

class Confere {
  divergencias: string[] = [];
  /** Compara uma célula; `undefined` = a célula não existe naquele lado. */
  comparar(caminho: string, relatorio: Celula | undefined, json: Celula | undefined): void {
    if (relatorio === json) return;
    this.divergencias.push(`${caminho}: relatório ${mostrar(relatorio)} ≠ JSON ${mostrar(json)}`);
  }
  erro(mensagem: string): void {
    this.divergencias.push(mensagem);
  }
}

function compararMapas(
  c: Confere,
  prefixo: string,
  relatorio: Map<string, Celula>,
  json: Map<string, Celula>,
): void {
  const chaves = new Set([...relatorio.keys(), ...json.keys()]);
  for (const chave of chaves) {
    c.comparar(`${prefixo} / ${chave}`, relatorio.get(chave), json.get(chave));
  }
}

// ---------------------------------------------------------------- amostra (Tabelas 18–21 e 29)

const LINHAS_ZOOTECNICAS: [string, IndicadorId][] = [
  ['Peso de entrada', 'peso_entrada'],
  ['Peso de saída', 'peso_saida'],
  ['Dias de cocho', 'dias_cocho'],
  ['Consumo de MS', 'cms'],
  ['GMD', 'gmd'],
  ['GCM', 'gmc'], // o relatório escreve "GCM"; a ferramenta usa GMC
  ['GMC', 'gmc'],
  ['Conversão alimentar', 'ca'],
  ['Eficiência biológica', 'eb'],
  ['Rendimento de carcaça', 'rc'],
];

const LINHAS_CUSTOS: [string, IndicadorId][] = [
  ['Nutricional', 'custo_nutricional'],
  ['Operacional', 'custo_operacional'],
  ['Diária', 'diaria'],
  ['Custo por @', 'custo_arroba'],
];

function tabelaDoIndicador(grupo: 'machos' | 'femeas' | 'unica', id: IndicadorId): string {
  if (grupo === 'unica') return 'Tabela 29';
  const pesos = id === 'peso_entrada' || id === 'peso_saida';
  if (grupo === 'machos') return pesos ? 'Tabela 18' : 'Tabela 20';
  return pesos ? 'Tabela 19' : 'Tabela 21';
}

function lerEstatisticas(
  c: Confere,
  tabela: Tabela,
  nome: string,
  linhas: [string, IndicadorId][],
  alvo: Map<string, Celula>,
): void {
  for (const linha of tabela.linhas) {
    const rotulo = linha[0];
    const achado = linhas.find(([prefixo]) => rotulo.startsWith(prefixo));
    if (!achado) continue; // linhas de idade, que a ferramenta não usa
    const id = achado[1];
    ESTATISTICAS.forEach((estat, i) => {
      const valor = numeroPtBr(linha[i + 1] ?? '');
      if (valor === undefined) {
        c.erro(`${nome} / ${ROTULO[id]} / ${estat}: célula ilegível "${linha[i + 1]}"`);
        return;
      }
      alvo.set(`${id}|${estat}`, valor);
    });
  }
}

function conferirAmostra(c: Confere, linhas: string[], base: BaseReferencia): void {
  const fontes: { grupo: 'machos' | 'femeas' | 'unica'; legendas: [string, [string, IndicadorId][]][] }[] = [
    { grupo: 'machos', legendas: [['Tabela 18', LINHAS_ZOOTECNICAS], ['Tabela 20', LINHAS_ZOOTECNICAS]] },
    { grupo: 'femeas', legendas: [['Tabela 19', LINHAS_ZOOTECNICAS], ['Tabela 21', LINHAS_ZOOTECNICAS]] },
    { grupo: 'unica', legendas: [['Tabela 29', LINHAS_CUSTOS]] },
  ];
  for (const { grupo, legendas } of fontes) {
    const relatorio = new Map<string, Celula>();
    for (const [nome, mapa] of legendas) {
      const tabela = acharTabela(linhas, nome);
      if (!tabela) {
        c.erro(`${nome}: tabela não encontrada no relatório`);
        continue;
      }
      lerEstatisticas(c, tabela, nome, mapa, relatorio);
    }
    const json = new Map<string, Celula>();
    const origem: Partial<Record<IndicadorId, Estatistica>> = base.amostra[grupo];
    for (const [id, est] of Object.entries(origem) as [IndicadorId, Estatistica][]) {
      for (const e of ESTATISTICAS) json.set(`${id}|${e}`, est[e]);
      for (const e of NAO_REPORTADAS) {
        // o relatório não traz q1, q3 nem n: se aparecerem no JSON, foram inventados
        if (est[e] !== null) c.erro(`${tabelaDoIndicador(grupo, id)} / ${ROTULO[id]} / ${e}: relatório não traz ≠ JSON ${est[e]}`);
      }
    }
    const chaves = new Set([...relatorio.keys(), ...json.keys()]);
    for (const chave of chaves) {
      const [id, estat] = chave.split('|') as [IndicadorId, string];
      c.comparar(
        `${tabelaDoIndicador(grupo, id)} / ${ROTULO[id]} / ${estat}`,
        relatorio.get(chave),
        json.get(chave),
      );
    }
  }
}

// ---------------------------------------------------------------- estados (Tabelas 22/23 e Figura 60)

const COLUNAS_ZOOTECNICAS: [string, IndicadorId][] = [
  ['Peso entrada', 'peso_entrada'],
  ['Peso saída', 'peso_saida'],
  ['Dias de cocho', 'dias_cocho'],
  ['GMD', 'gmd'],
  ['GMC', 'gmc'],
  ['CMS', 'cms'],
  ['EB', 'eb'],
  ['RC', 'rc'],
];

const COLUNAS_CUSTOS: [string, IndicadorId][] = [
  ['Nutricional', 'custo_nutricional'],
  ['Operacional', 'custo_operacional'],
  ['Diária', 'diaria'],
];

function conferirEstados(
  c: Confere,
  linhas: string[],
  base: BaseReferencia,
  nome: string,
  grupo: Grupo,
  colunasConhecidas: [string, IndicadorId][],
): void {
  const tabela = acharTabela(linhas, nome);
  if (!tabela) {
    c.erro(`${nome}: tabela não encontrada no relatório`);
    return;
  }
  const colunas: (IndicadorId | null)[] = tabela.cabecalho.slice(1).map((h) => {
    const achado = colunasConhecidas.find(([prefixo]) => h.startsWith(prefixo));
    if (!achado) c.erro(`${nome}: coluna desconhecida "${h}"`);
    return achado ? achado[1] : null;
  });

  const rel = new Map<string, Celula>();
  const relGeral = new Map<string, Celula>();
  const vistos = new Set<string>();
  for (const linha of tabela.linhas) {
    const reduzida = linha[0].endsWith('*');
    const uf = linha[0].replace(/\*+$/, '').trim();
    if (vistos.has(uf)) c.erro(`${nome} / ${uf}: linha repetida no relatório`);
    vistos.add(uf);
    colunas.forEach((id, i) => {
      if (!id) return;
      const valor = numeroPtBr(linha[i + 1] ?? '');
      if (valor === undefined) {
        c.erro(`${nome} / ${uf} / ${ROTULO[id]}: célula ilegível "${linha[i + 1]}"`);
        return;
      }
      if (uf === 'Geral') {
        relGeral.set(id, valor);
      } else {
        rel.set(`${uf} / ${ROTULO[id]} / valor`, valor);
        rel.set(`${uf} / ${ROTULO[id]} / amostra reduzida`, reduzida);
      }
    });
  }

  const json = new Map<string, Celula>();
  for (const [uf, indicadores] of Object.entries(base.estados[grupo])) {
    for (const [id, celula] of Object.entries(indicadores) as [IndicadorId, { valor: number | null; amostraReduzida: boolean }][]) {
      json.set(`${uf} / ${ROTULO[id]} / valor`, celula.valor);
      json.set(`${uf} / ${ROTULO[id]} / amostra reduzida`, celula.amostraReduzida);
    }
  }
  compararMapas(c, nome, rel, json);

  const jsonGeral = new Map<string, Celula>();
  for (const [id, valor] of Object.entries(base.mediaGeralEstados[grupo]) as [IndicadorId, number][]) {
    jsonGeral.set(id, valor);
  }
  const ids = new Set([...relGeral.keys(), ...jsonGeral.keys()]);
  for (const id of ids) {
    c.comparar(`${nome} / Geral / ${ROTULO[id as IndicadorId]}`, relGeral.get(id), jsonGeral.get(id));
  }
}

// ---------------------------------------------------------------- Geral × amostra, diária e texto

function conferirGeralContraAmostra(c: Confere, base: BaseReferencia): void {
  const quadros: [string, 'machos' | 'femeas' | 'custos', Partial<Record<IndicadorId, Estatistica>>][] = [
    ['Tabela 22', 'machos', base.amostra.machos],
    ['Tabela 23', 'femeas', base.amostra.femeas],
    ['Figura 60', 'custos', base.amostra.unica],
  ];
  for (const [nome, grupo, amostra] of quadros) {
    for (const [id, geral] of Object.entries(base.mediaGeralEstados[grupo]) as [IndicadorId, number][]) {
      // única exceção documentada: a diária da Figura 60 (14,67, média dos estados) × Tabela 29 (14,44)
      if (grupo === 'custos' && id === 'diaria') continue;
      const media = amostra[id]?.media;
      if (media !== geral) {
        c.erro(`${nome} / Geral / ${ROTULO[id]}: média geral ${geral} ≠ média da amostra ${mostrar(media)}`);
      }
    }
  }
  // A diária é a exceção, conferida explicitamente: 14,67 (Figura 60) × 14,44 (Tabela 29).
  const geralDiaria = base.mediaGeralEstados.custos.diaria;
  const mediaDiaria = base.amostra.unica.diaria?.media;
  if (geralDiaria !== 14.67) c.erro(`Figura 60 / Geral / Diária: relatório 14.67 ≠ JSON ${mostrar(geralDiaria)}`);
  if (mediaDiaria !== 14.44) c.erro(`Tabela 29 / Diária / media: relatório 14.44 ≠ JSON ${mostrar(mediaDiaria)}`);
}

function numeroDoTexto(texto: string, regex: RegExp): number | undefined {
  const m = regex.exec(texto);
  return m ? Number(m[1].replace(',', '.')) : undefined;
}

function conferirTextos(c: Confere, texto: string, base: BaseReferencia): void {
  const diariaMedia = numeroDoTexto(texto, /diária média declarada foi de R\$\s?(\d+,\d+)/);
  c.comparar('Texto 3.6.2 / diária média', diariaMedia, base.amostra.unica.diaria?.media);
  const diariaGeral = numeroDoTexto(texto, /média geral da amostra foi de R\$\s?(\d+,\d+)/);
  c.comparar('Texto 3.6.2.1 / média geral da diária', diariaGeral, base.mediaGeralEstados.custos.diaria);
  const inclui = numeroDoTexto(texto, /custo operacional médio de R\$\s?(\d+,\d+), contra R\$\s?\d+,\d+ das que não consideram/);
  const naoInclui = numeroDoTexto(texto, /custo operacional médio de R\$\s?\d+,\d+, contra R\$\s?(\d+,\d+) das que não consideram/);
  c.comparar('Seção 3.6.2.3 / depreciação inclui', inclui, base.depreciacao.inclui);
  c.comparar('Seção 3.6.2.3 / depreciação não inclui', naoInclui, base.depreciacao.naoInclui);
}

// ---------------------------------------------------------------- API

/** Compara o JSON de referência com o relatório-fonte; devolve a lista de divergências (`[]` se idêntico). */
export function conferirDados(mdTexto: string, base: BaseReferencia): string[] {
  const linhas = mdTexto.split(/\r?\n/);
  const c = new Confere();
  if (base.edicao !== '2026') c.erro(`edição: esperado 2026 ≠ JSON ${base.edicao}`);
  conferirAmostra(c, linhas, base);
  conferirEstados(c, linhas, base, 'Tabela 22', 'machos', COLUNAS_ZOOTECNICAS);
  conferirEstados(c, linhas, base, 'Tabela 23', 'femeas', COLUNAS_ZOOTECNICAS);
  conferirEstados(c, linhas, base, 'Figura 60', 'custos', COLUNAS_CUSTOS);
  conferirGeralContraAmostra(c, base);
  conferirTextos(c, mdTexto, base);
  return c.divergencias;
}

// ---------------------------------------------------------------- linha de comando

function executar(): void {
  const raiz = new URL('..', import.meta.url);
  const md = readFileSync(
    fileURLToPath(new URL('docs/fonte/topico-3.6-benchmarking-confina-brasil-2026.md', raiz)),
    'utf-8',
  );
  const base = JSON.parse(
    readFileSync(fileURLToPath(new URL('src/data/benchmarking-2026.json', raiz)), 'utf-8'),
  ) as BaseReferencia;
  const divergencias = conferirDados(md, base);
  if (divergencias.length === 0) {
    console.log('dados conferidos: 0 divergências');
    return;
  }
  console.error(`dados com ${divergencias.length} divergência(s):`);
  for (const d of divergencias) console.error(`- ${d}`);
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) executar();

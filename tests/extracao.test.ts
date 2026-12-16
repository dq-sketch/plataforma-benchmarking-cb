import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { base2026, estatisticaDaAmostra } from '../src/data/base';
import type { IndicadorId } from '../src/data/tipos';
import type { DadosBrutos, FiguraBruta } from '../src/data/relatorio/tipos';
import figurasJson from '../src/data/relatorio/figuras.json';
import { extrairTudo, formatarJson, type Textos } from '../scripts/extrair-html.mjs';

const dados = figurasJson as unknown as DadosBrutos;

const CAPITULOS: [string, number][] = [
  ['indices', 8],
  ['iep', 4],
  ['custos', 3],
  ['manejo', 4],
  ['reposicao', 7],
  ['venda', 4],
  ['gestao', 4],
  ['nutricao', 12],
  ['sanidade', 6],
  ['infra', 8],
  ['pessoas', 4],
];

function figura(capitulo: string, fig: string): FiguraBruta {
  const f = dados.figuras.find((x) => x.capitulo === capitulo && x.fig === fig);
  if (!f) throw new Error(`figura não encontrada: ${capitulo} / ${fig}`);
  return f;
}

describe('figuras.json (dados do HTML do cliente)', () => {
  it('traz os 11 capítulos na ordem do HTML', () => {
    expect(dados.capitulos.map((c) => c.id)).toEqual(CAPITULOS.map(([id]) => id));
    for (const c of dados.capitulos) {
      expect(c.titulo.length).toBeGreaterThan(0);
      expect(c.abertura.length).toBeGreaterThan(0);
    }
  });

  it('traz 64 figuras, com a contagem esperada por capítulo e agrupadas na ordem dos capítulos', () => {
    expect(dados.figuras).toHaveLength(64);
    for (const [id, quantas] of CAPITULOS) {
      expect(dados.figuras.filter((f) => f.capitulo === id), id).toHaveLength(quantas);
    }
    const ordem = dados.figuras.map((f) => CAPITULOS.findIndex(([id]) => id === f.capitulo));
    expect(ordem).toEqual([...ordem].sort((a, b) => a - b));
  });

  it('toda figura tem fig, título e ao menos uma chamada; o motor é conhecido', () => {
    const motores = ['bars', 'groups', 'stack', 'line', 'donut', 'ranges', 'spans', 'custom'];
    for (const f of dados.figuras) {
      expect(f.fig.length, JSON.stringify(f.titulo)).toBeGreaterThan(0);
      expect(f.titulo.length).toBeGreaterThan(0);
      expect(f.chamadas.length, `${f.capitulo} / ${f.fig}`).toBeGreaterThan(0);
      for (const c of f.chamadas) {
        expect(motores).toContain(c.motor);
        expect(Array.isArray(c.args)).toBe(true);
        if (c.motor === 'custom') expect(typeof c.args[0]).toBe('string');
      }
      expect(Array.isArray(f.meKeys)).toBe(true);
    }
  });

  it('figuras montadas à mão ficam como custom com o HTML em texto', () => {
    expect(figura('indices', 'Para entender').chamadas).toEqual([
      { motor: 'custom', args: [expect.stringContaining('densidade energética')] },
    ]);
    const matriz = figura('iep', 'Tabela 28').chamadas;
    expect(matriz).toHaveLength(1);
    expect(matriz[0].motor).toBe('custom');
    expect(String(matriz[0].args[0])).toContain('class=mx');
    const grupos = figura('iep', 'Tabela 24').chamadas;
    expect(grupos.every((c) => c.motor === 'custom')).toBe(true);
    // gráfico com cabeçalhos escritos à mão entre os motores: cabeçalhos ficam como custom, na ordem
    expect(figura('infra', 'Figuras 109 e 111').chamadas.map((c) => c.motor)).toEqual([
      'custom', 'donut', 'custom', 'donut',
    ]);
    expect(figura('infra', 'Tabela por estado').chamadas.map((c) => c.motor)).toEqual(['custom', 'spans']);
  });

  it('funções dos argumentos são gravadas pelo resultado (below das séries de linha)', () => {
    const linha = figura('venda', 'Figura 66').chamadas[0];
    expect(linha.motor).toBe('line');
    const series = linha.args[1] as { n: string; below?: boolean[] }[];
    expect(series[0].below).toBeUndefined();
    expect(series[1].below).toEqual([true, true, true, true, true]);
    expect(JSON.stringify(dados)).not.toContain('=>');
  });

  it('meKeys: quais números do produtor cada figura lê', () => {
    const chaves = (c: string, f: string) => figura(c, f).meKeys;
    expect(chaves('manejo', 'Figura 34')).toEqual(['giros']);
    expect(chaves('reposicao', 'Figura 39')).toEqual(['raio']);
    expect(chaves('reposicao', 'Figura 40')).toEqual(['cap', 'raio']);
    expect(chaves('custos', 'Tabela 29')).toEqual(['nutr', 'oper', 'diaria', 'arroba']);
    expect(chaves('custos', 'Figura 60')).toEqual(['nutr', 'oper']);
    expect(chaves('custos', 'Figura 65')).toEqual(['cap']);
    expect(chaves('indices', 'Tabela 18')).toEqual(['ie', 'is', 'pe', 'ps']);
    expect(chaves('indices', 'Tabela 20')).toEqual(['dias', 'cms', 'gmd', 'gmc', 'ca', 'eb', 'rc']);
    expect(chaves('indices', 'Tabela por estado')).toEqual(['pe', 'ps', 'dias', 'cms', 'gmd', 'gmc', 'eb', 'rc']);
    expect(chaves('iep', 'Tabela 24')).toEqual(['gmc', 'eb']);
    expect(chaves('iep', 'Tabela 25')).toEqual(['gmc', 'eb']);
    expect(chaves('nutricao', 'Figura 89')).toEqual(['tratos']);
    expect(chaves('nutricao', 'Figura 72')).toEqual(['vol']);
    expect(chaves('pessoas', 'Figura 129')).toEqual(['cap', 'colab']);
    expect(chaves('pessoas', 'Tabela 39')).toEqual(['cap', 'colab']);
    expect(chaves('indices', 'Tabela 38')).toEqual(['mort']);
    expect(chaves('venda', 'Figura 48')).toEqual([]);
    expect(chaves('indices', 'Figura 56')).toEqual([]);
  });
});

describe('a extração é reproduzível', () => {
  let nova: { dados: DadosBrutos; textos: Textos };
  beforeAll(() => {
    nova = extrairTudo();
  }, 120_000);

  it('reexecutar a extração em memória gera exatamente figuras.json versionado', () => {
    const versionado = readFileSync('src/data/relatorio/figuras.json', 'utf-8');
    expect(formatarJson(nova.dados)).toBe(versionado);
  });

  it('reexecutar a extração em memória gera exatamente html-textos.json versionado', () => {
    const versionado = readFileSync('tests/fixtures/html-textos.json', 'utf-8');
    expect(formatarJson(nova.textos)).toBe(versionado);
  });

  it('o gabarito de textos cobre as 4 seleções, com números do produtor vazios e preenchidos', () => {
    const base = nova.textos.cenarios.filter((c) => c.completo);
    expect(base.map((c) => `${JSON.stringify(c.ufs)}|${c.me}`).sort()).toEqual(
      [
        '[]|vazio', '[]|preenchido',
        '["GO"]|vazio', '["GO"]|preenchido',
        '["GO","TO","MT"]|vazio', '["GO","TO","MT"]|preenchido',
        '["AC","RJ"]|vazio', '["AC","RJ"]|preenchido',
      ].sort(),
    );
    for (const c of base) expect(Object.keys(c.cartoes)).toHaveLength(64);
    const go = base.find((c) => c.ufs.join() === 'GO' && c.me === 'vazio')!;
    expect(go.cartoes['manejo:Figura 34'].tk).toContain('GO roda 1,8 giros, abaixo da média');
    // os campos preenchidos usam os placeholders do HTML
    expect(nova.textos.mePreenchido.giros).toBe('2,1');
    expect(nova.textos.mePreenchido.cap).toBe('8000');
  });
});

describe('D.st (quadro por estado, machos) contra base2026', () => {
  const IDS: IndicadorId[] = [
    'peso_entrada', 'peso_saida', 'dias_cocho', 'gmd', 'gmc', 'cms', 'eb', 'rc',
  ];
  const st = dados.D.st as Record<string, [string, ...(number | null)[]]>;

  it('tem os mesmos 17 estados', () => {
    expect(Object.keys(st).sort()).toEqual(Object.keys(base2026.estados.machos).sort());
  });

  it('as 136 células (valor e amostra reduzida) são iguais às de base2026', () => {
    let celulas = 0;
    const divergencias: string[] = [];
    for (const [uf, linha] of Object.entries(st)) {
      const reduzida = linha[0] === '*';
      IDS.forEach((id, i) => {
        celulas++;
        const esperado = base2026.estados.machos[uf]?.[id];
        const html = { valor: linha[i + 1], amostraReduzida: reduzida };
        if (JSON.stringify(esperado) !== JSON.stringify(html)) {
          divergencias.push(`${uf}/${id}: HTML ${JSON.stringify(html)} ≠ base ${JSON.stringify(esperado)}`);
        }
      });
    }
    expect(celulas).toBe(136);
    expect(divergencias).toEqual([]);
  });

  it('D.geral bate com mediaGeralEstados.machos', () => {
    const geral = dados.D.geral as number[];
    expect(geral).toHaveLength(8);
    IDS.forEach((id, i) => expect(geral[i], id).toBe(base2026.mediaGeralEstados.machos[id]));
  });
});

describe('D.custo (Figura 60, diária por estado) contra base2026', () => {
  it('as 14 linhas (nutricional, operacional, diária e amostra reduzida) são iguais às de base2026', () => {
    const linhas = dados.D.custo as [string, number, number, number][];
    expect(linhas).toHaveLength(Object.keys(base2026.estados.custos).length);
    for (const [rotulo, nutricional, operacional, diaria] of linhas) {
      const uf = rotulo.replace('*', '');
      const base = base2026.estados.custos[uf];
      expect(base, uf).toBeDefined();
      expect([nutricional, operacional, diaria], uf).toEqual([
        base.custo_nutricional?.valor, base.custo_operacional?.valor, base.diaria?.valor,
      ]);
      expect(rotulo.includes('*'), `${uf} amostra reduzida`).toBe(base.diaria?.amostraReduzida);
    }
  });
});

describe('faixas (mín/mediana/média/máx) contra estatisticaDaAmostra', () => {
  interface Faixa { l: string; min: number; mean: number; med: number; max: number; k: string }
  const faixas = (capitulo: string, fig: string): Faixa[] => {
    const chamada = figura(capitulo, fig).chamadas.find((c) => c.motor === 'ranges');
    if (!chamada) throw new Error(`sem ranges em ${fig}`);
    return chamada.args[0] as Faixa[];
  };

  const MACHOS: Record<string, IndicadorId> = {
    pe: 'peso_entrada', ps: 'peso_saida', dias: 'dias_cocho', cms: 'cms', gmd: 'gmd',
    gmc: 'gmc', ca: 'ca', eb: 'eb', rc: 'rc',
  };
  const CUSTOS: Record<string, IndicadorId> = {
    nutr: 'custo_nutricional', oper: 'custo_operacional', diaria: 'diaria', arroba: 'custo_arroba',
  };

  function conferir(linhas: Faixa[], mapa: Record<string, IndicadorId>, grupo: 'machos' | 'custos') {
    const vistos: string[] = [];
    for (const f of linhas) {
      const id = mapa[f.k];
      if (!id) continue; // idade de entrada/saída: a ferramenta não usa
      vistos.push(f.k);
      const base = estatisticaDaAmostra(base2026, grupo, id);
      expect(base, id).not.toBeNull();
      expect({ id, min: f.min, mediana: f.med, media: f.mean, max: f.max }).toEqual({
        id, min: base!.min, mediana: base!.mediana, media: base!.media, max: base!.max,
      });
    }
    return vistos;
  }

  it('Tabelas 18 e 20 (machos): peso de entrada e saída, dias, CMS, GMD, GMC, CA, EB e RC', () => {
    const vistos = [
      ...conferir(faixas('indices', 'Tabela 18'), MACHOS, 'machos'),
      ...conferir(faixas('indices', 'Tabela 20'), MACHOS, 'machos'),
    ];
    expect(vistos.sort()).toEqual(Object.keys(MACHOS).sort());
  });

  it('Tabela 29 (custos): nutricional, operacional, diária (média 14,44) e custo por @', () => {
    const linhas = faixas('custos', 'Tabela 29');
    const vistos = conferir(linhas, CUSTOS, 'custos');
    expect(vistos.sort()).toEqual(Object.keys(CUSTOS).sort());
    expect(linhas.find((f) => f.k === 'diaria')!.mean).toBe(14.44);
  });
});

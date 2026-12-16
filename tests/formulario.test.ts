import { describe, expect, it } from 'vitest';
import {
  CHAVE_ARMAZENAMENTO,
  ESTADO_INICIAL,
  carregarEstado,
  contagem,
  indicadoresPreenchidos,
  reduzir,
  salvarEstado,
  type Acao,
  type EstadoFormulario,
} from '../src/state/formulario';
import { INDICADORES_CUSTOS, INDICADORES_ZOOTECNICOS } from '../src/data/indicadores';

function aplicar(e: EstadoFormulario, ...acoes: Acao[]): EstadoFormulario {
  return acoes.reduce(reduzir, e);
}

const soMachos: Acao = { tipo: 'definirCategorias', machos: true, femeas: false };
const soFemeas: Acao = { tipo: 'definirCategorias', machos: false, femeas: true };
const ambas: Acao = { tipo: 'definirCategorias', machos: true, femeas: true };
const gmdMachos: Acao = { tipo: 'definirValor', grupo: 'machos', id: 'gmd', texto: '1,8' };

function armazenamento(inicial: string | null = null) {
  let guardado = inicial;
  return {
    getItem: (chave: string) => (chave === CHAVE_ARMAZENAMENTO ? guardado : null),
    setItem: (chave: string, valor: string) => {
      if (chave === CHAVE_ARMAZENAMENTO) guardado = valor;
    },
  };
}

describe('estado inicial', () => {
  it('começa na etapa 1, sem categoria nem valores', () => {
    expect(ESTADO_INICIAL).toEqual({
      etapa: 1,
      categorias: { machos: false, femeas: false },
      uf: null,
      depreciacao: null,
      valores: { machos: {}, femeas: {}, custos: {} },
    });
  });

  it('as contagens do total acompanham os dados (9 por categoria, 4 de custos)', () => {
    expect(INDICADORES_ZOOTECNICOS).toHaveLength(9);
    expect(INDICADORES_CUSTOS).toHaveLength(4);
  });
});

describe('irParaEtapa', () => {
  it('etapa 2 sem categoria: inalterado', () => {
    expect(reduzir(ESTADO_INICIAL, { tipo: 'irParaEtapa', etapa: 2 })).toEqual(ESTADO_INICIAL);
  });

  it('etapa 2 com categoria marcada: permitida', () => {
    const e = aplicar(ESTADO_INICIAL, soMachos, { tipo: 'irParaEtapa', etapa: 2 });
    expect(e.etapa).toBe(2);
  });

  it('etapa 3 com 0 preenchidos: inalterada', () => {
    const e2 = aplicar(ESTADO_INICIAL, soMachos, { tipo: 'irParaEtapa', etapa: 2 });
    expect(reduzir(e2, { tipo: 'irParaEtapa', etapa: 3 })).toEqual(e2);
    expect(reduzir(e2, { tipo: 'irParaEtapa', etapa: 5 })).toEqual(e2);
  });

  it('etapa 3 com um valor válido: permitida', () => {
    const e = aplicar(ESTADO_INICIAL, soMachos, gmdMachos, { tipo: 'irParaEtapa', etapa: 3 });
    expect(e.etapa).toBe(3);
  });

  it('voltar para a etapa 1 é sempre permitido e mantém os dados', () => {
    const e = aplicar(ESTADO_INICIAL, soMachos, gmdMachos, { tipo: 'irParaEtapa', etapa: 3 });
    const volta = reduzir(e, { tipo: 'irParaEtapa', etapa: 1 });
    expect(volta.etapa).toBe(1);
    expect(volta.valores.machos.gmd).toBe('1,8');
  });
});

describe('valores', () => {
  it('texto inválido não conta', () => {
    const e = aplicar(ESTADO_INICIAL, soMachos, {
      tipo: 'definirValor',
      grupo: 'machos',
      id: 'gmd',
      texto: 'abc',
    });
    expect(indicadoresPreenchidos(e)).toEqual([]);
    expect(contagem(e).preenchidos).toBe(0);
  });

  it('guarda o texto exatamente como digitado', () => {
    const e = aplicar(ESTADO_INICIAL, soMachos, {
      tipo: 'definirValor',
      grupo: 'machos',
      id: 'gmd',
      texto: ' 1,8 ',
    });
    expect(e.valores.machos.gmd).toBe(' 1,8 ');
    expect(indicadoresPreenchidos(e)).toEqual([{ grupo: 'machos', id: 'gmd', valor: 1.8 }]);
  });

  it('vazio remove a chave e nunca vira zero', () => {
    const com = aplicar(ESTADO_INICIAL, soMachos, gmdMachos);
    const sem = reduzir(com, { tipo: 'definirValor', grupo: 'machos', id: 'gmd', texto: '' });
    expect('gmd' in sem.valores.machos).toBe(false);
    expect(indicadoresPreenchidos(sem)).toEqual([]);
  });

  it('só espaços não conta nem aparece', () => {
    const e = aplicar(ESTADO_INICIAL, soMachos, {
      tipo: 'definirValor',
      grupo: 'machos',
      id: 'gmd',
      texto: '   ',
    });
    expect(indicadoresPreenchidos(e)).toEqual([]);
    expect(contagem(e).preenchidos).toBe(0);
  });

  it('zero e negativo não contam', () => {
    const e = aplicar(
      ESTADO_INICIAL,
      soMachos,
      { tipo: 'definirValor', grupo: 'machos', id: 'gmd', texto: '0' },
      { tipo: 'definirValor', grupo: 'machos', id: 'cms', texto: '-2' },
    );
    expect(indicadoresPreenchidos(e)).toEqual([]);
  });

  it('id que não pertence ao grupo é ignorado', () => {
    const e = aplicar(ESTADO_INICIAL, soMachos, {
      tipo: 'definirValor',
      grupo: 'custos',
      id: 'gmd',
      texto: '1,8',
    });
    expect(e).toEqual(aplicar(ESTADO_INICIAL, soMachos));
  });

  it('lista na ordem machos, fêmeas, custos e na ordem de INDICADORES', () => {
    const e = aplicar(
      ESTADO_INICIAL,
      ambas,
      { tipo: 'definirValor', grupo: 'custos', id: 'diaria', texto: '14,44' },
      { tipo: 'definirValor', grupo: 'femeas', id: 'gmd', texto: '1,4' },
      { tipo: 'definirValor', grupo: 'machos', id: 'rc', texto: '54,5' },
      { tipo: 'definirValor', grupo: 'machos', id: 'peso_entrada', texto: '380' },
    );
    expect(indicadoresPreenchidos(e)).toEqual([
      { grupo: 'machos', id: 'peso_entrada', valor: 380 },
      { grupo: 'machos', id: 'rc', valor: 54.5 },
      { grupo: 'femeas', id: 'gmd', valor: 1.4 },
      { grupo: 'custos', id: 'diaria', valor: 14.44 },
    ]);
  });
});

describe('categorias', () => {
  it('desmarcar machos mantém o texto mas tira de preenchidos e do total', () => {
    const e = aplicar(ESTADO_INICIAL, soMachos, gmdMachos, soFemeas);
    expect(e.valores.machos.gmd).toBe('1,8');
    expect(indicadoresPreenchidos(e)).toEqual([]);
    expect(contagem(e)).toEqual({ preenchidos: 0, total: 13 });
  });

  it('remarcar machos traz o texto de volta', () => {
    const e = aplicar(ESTADO_INICIAL, soMachos, gmdMachos, soFemeas, ambas);
    expect(indicadoresPreenchidos(e)).toEqual([{ grupo: 'machos', id: 'gmd', valor: 1.8 }]);
  });

  it('total: 13 com uma categoria e 22 com as duas', () => {
    expect(contagem(aplicar(ESTADO_INICIAL, soMachos)).total).toBe(13);
    expect(contagem(aplicar(ESTADO_INICIAL, ambas)).total).toBe(22);
  });

  it('preenchidos conta o mesmo conjunto de indicadoresPreenchidos', () => {
    const e = aplicar(
      ESTADO_INICIAL,
      ambas,
      gmdMachos,
      { tipo: 'definirValor', grupo: 'femeas', id: 'gmd', texto: 'x' },
      { tipo: 'definirValor', grupo: 'custos', id: 'diaria', texto: '14,44' },
    );
    expect(contagem(e).preenchidos).toBe(indicadoresPreenchidos(e).length);
    expect(contagem(e).preenchidos).toBe(2);
  });

  it('desmarcar todas na etapa 2 ou mais volta para a etapa 1', () => {
    const e2 = aplicar(ESTADO_INICIAL, soMachos, { tipo: 'irParaEtapa', etapa: 2 });
    const e = reduzir(e2, { tipo: 'definirCategorias', machos: false, femeas: false });
    expect(e.etapa).toBe(1);
    const e4 = aplicar(ESTADO_INICIAL, soMachos, gmdMachos, { tipo: 'irParaEtapa', etapa: 4 });
    expect(e4.etapa).toBe(4);
    expect(reduzir(e4, { tipo: 'definirCategorias', machos: false, femeas: false }).etapa).toBe(1);
  });

  it('desmarcar a categoria com todos os valores na etapa 3+ recua para a etapa 2', () => {
    const e = aplicar(ESTADO_INICIAL, ambas, gmdMachos, { tipo: 'irParaEtapa', etapa: 3 });
    const sem = reduzir(e, soFemeas);
    expect(sem.etapa).toBe(2);
    expect(sem.valores.machos.gmd).toBe('1,8');
  });

  it('desmarcar uma categoria sem perder todos os valores mantém a etapa', () => {
    const e = aplicar(
      ESTADO_INICIAL,
      ambas,
      gmdMachos,
      { tipo: 'definirValor', grupo: 'custos', id: 'diaria', texto: '14,44' },
      { tipo: 'irParaEtapa', etapa: 3 },
    );
    expect(reduzir(e, soFemeas).etapa).toBe(3);
  });

  it('apagar o único valor estando na etapa 3+ recua para a etapa 2', () => {
    const e = aplicar(ESTADO_INICIAL, soMachos, gmdMachos, { tipo: 'irParaEtapa', etapa: 3 });
    const sem = reduzir(e, { tipo: 'definirValor', grupo: 'machos', id: 'gmd', texto: '' });
    expect(sem.etapa).toBe(2);
  });
});

describe('uf, depreciação e limpar', () => {
  it('definirUf aceita texto ou null', () => {
    expect(reduzir(ESTADO_INICIAL, { tipo: 'definirUf', uf: 'MT' }).uf).toBe('MT');
    expect(reduzir(ESTADO_INICIAL, { tipo: 'definirUf', uf: 'OUTRO' }).uf).toBe('OUTRO');
    const e = aplicar(ESTADO_INICIAL, { tipo: 'definirUf', uf: 'MT' }, { tipo: 'definirUf', uf: null });
    expect(e.uf).toBeNull();
  });

  it('definirDepreciacao guarda o valor', () => {
    expect(reduzir(ESTADO_INICIAL, { tipo: 'definirDepreciacao', valor: 'nao_sei' }).depreciacao).toBe(
      'nao_sei',
    );
  });

  it('limpar volta ao estado inicial', () => {
    const e = aplicar(
      ESTADO_INICIAL,
      ambas,
      gmdMachos,
      { tipo: 'definirUf', uf: 'GO' },
      { tipo: 'definirDepreciacao', valor: 'sim' },
      { tipo: 'irParaEtapa', etapa: 3 },
    );
    expect(reduzir(e, { tipo: 'limpar' })).toEqual(ESTADO_INICIAL);
  });

  it('dois resultados de limpar não compartilham referências mutáveis', () => {
    const a = reduzir(ESTADO_INICIAL, { tipo: 'limpar' });
    const b = reduzir(ESTADO_INICIAL, { tipo: 'limpar' });
    expect(a.valores).not.toBe(b.valores);
    expect(a.valores.machos).not.toBe(b.valores.machos);
    expect(a.categorias).not.toBe(b.categorias);
    a.valores.machos.gmd = '9';
    expect(b.valores.machos.gmd).toBeUndefined();
    expect(ESTADO_INICIAL.valores.machos.gmd).toBeUndefined();
  });

  it('o reducer nunca altera o estado recebido', () => {
    const base = aplicar(ESTADO_INICIAL, ambas, gmdMachos, { tipo: 'irParaEtapa', etapa: 3 });
    const foto = structuredClone(base);
    const acoes: Acao[] = [
      soFemeas,
      { tipo: 'definirUf', uf: 'MT' },
      { tipo: 'definirDepreciacao', valor: 'nao' },
      { tipo: 'definirValor', grupo: 'machos', id: 'gmd', texto: '' },
      { tipo: 'definirValor', grupo: 'custos', id: 'diaria', texto: '1' },
      { tipo: 'irParaEtapa', etapa: 1 },
      { tipo: 'limpar' },
    ];
    for (const a of acoes) {
      reduzir(base, a);
      expect(base).toEqual(foto);
    }
  });
});

describe('persistência', () => {
  it('ida e volta com um armazenamento em memória', () => {
    const e = aplicar(
      ESTADO_INICIAL,
      ambas,
      gmdMachos,
      { tipo: 'definirValor', grupo: 'custos', id: 'diaria', texto: '14,44' },
      { tipo: 'definirUf', uf: 'MT' },
      { tipo: 'definirDepreciacao', valor: 'sim' },
      { tipo: 'irParaEtapa', etapa: 3 },
    );
    const s = armazenamento();
    salvarEstado(s, e);
    expect(carregarEstado(s)).toEqual(e);
  });

  it('só guarda texto, nunca números', () => {
    const s = armazenamento();
    salvarEstado(s, aplicar(ESTADO_INICIAL, soMachos, gmdMachos));
    expect(JSON.parse(s.getItem(CHAVE_ARMAZENAMENTO) as string).valores.machos).toEqual({ gmd: '1,8' });
  });

  it('a chave é confina-benchmarking-2026', () => {
    expect(CHAVE_ARMAZENAMENTO).toBe('confina-benchmarking-2026');
  });

  it('salvarEstado engole erro de setItem (cota ou modo privado)', () => {
    const s = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(() => salvarEstado(s, ESTADO_INICIAL)).not.toThrow();
  });

  it('getItem que lança → estado inicial', () => {
    const s = {
      getItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(carregarEstado(s)).toEqual(ESTADO_INICIAL);
  });

  it.each([
    ['nulo', null],
    ['JSON inválido', '{'],
    ['etapa fora de 1 a 5', '{"etapa":9}'],
    ['literal null', 'null'],
    ['array', '[]'],
    ['número', '42'],
    ['texto', '"abc"'],
    ['vazio', ''],
  ])('%s → estado inicial', (_nome, bruto) => {
    expect(carregarEstado({ getItem: () => bruto })).toEqual(ESTADO_INICIAL);
  });

  function bruto(parcial: Record<string, unknown>): string {
    return JSON.stringify({
      etapa: 2,
      categorias: { machos: true, femeas: false },
      uf: 'MT',
      depreciacao: null,
      valores: { machos: {}, femeas: {}, custos: {} },
      ...parcial,
    });
  }
  const ler = (texto: string) => carregarEstado({ getItem: () => texto });

  it('valores ausente ou de tipo errado → estado inicial', () => {
    expect(ler(bruto({ valores: undefined }))).toEqual(ESTADO_INICIAL);
    expect(ler(bruto({ valores: 'x' }))).toEqual(ESTADO_INICIAL);
    expect(ler(bruto({ valores: { machos: {}, femeas: {} } }))).toEqual(ESTADO_INICIAL);
  });

  it.each([
    ['etapa decimal', { etapa: 2.5 }],
    ['etapa texto', { etapa: '2' }],
    ['categorias com texto', { categorias: { machos: 'true', femeas: false } }],
    ['categorias ausente', { categorias: undefined }],
    ['uf numérica', { uf: 7 }],
    ['depreciação inválida', { depreciacao: 'talvez' }],
  ])('%s → estado inicial', (_nome, parcial) => {
    expect(ler(bruto(parcial))).toEqual(ESTADO_INICIAL);
  });

  it('ids desconhecidos ou do grupo errado são descartados, o resto fica', () => {
    const e = ler(
      bruto({
        valores: {
          machos: { gmd: '1,8', inventado: '5', diaria: '3' },
          femeas: {},
          custos: { diaria: '14,44', gmd: '1' },
        },
      }),
    );
    expect(e.valores.machos).toEqual({ gmd: '1,8' });
    expect(e.valores.custos).toEqual({ diaria: '14,44' });
  });

  it('valor numérico no lugar de texto é descartado', () => {
    const e = ler(bruto({ valores: { machos: { gmd: 1.8, cms: '10' }, femeas: {}, custos: {} } }));
    expect(e.valores.machos).toEqual({ cms: '10' });
  });

  it('uf fora da lista vira null; OUTRO e siglas válidas ficam', () => {
    expect(ler(bruto({ uf: 'XX' })).uf).toBeNull();
    expect(ler(bruto({ uf: 'OUTRO' })).uf).toBe('OUTRO');
    expect(ler(bruto({ uf: 'GO' })).uf).toBe('GO');
    expect(ler(bruto({ uf: null })).uf).toBeNull();
  });

  it('etapa 2 ou mais sem categoria → estado inicial', () => {
    expect(ler(bruto({ categorias: { machos: false, femeas: false } }))).toEqual(ESTADO_INICIAL);
  });

  it('etapa 3 sem nenhum valor preenchido recua para 2 mantendo os dados', () => {
    const e = ler(bruto({ etapa: 3, valores: { machos: { gmd: 'abc' }, femeas: {}, custos: {} } }));
    expect(e.etapa).toBe(2);
    expect(e.valores.machos.gmd).toBe('abc');
    expect(e.uf).toBe('MT');
  });

  it('etapa 3 com valor preenchido é mantida', () => {
    const e = ler(bruto({ etapa: 3, valores: { machos: { gmd: '1,8' }, femeas: {}, custos: {} } }));
    expect(e.etapa).toBe(3);
  });
});

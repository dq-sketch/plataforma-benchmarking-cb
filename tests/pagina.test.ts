import { describe, expect, it } from 'vitest';
import {
  CHAVE_ARMAZENAMENTO,
  ESTADO_INICIAL,
  carregarEstado,
  numeroPreenchidos,
  reduzir,
  salvarEstado,
  valorNumerico,
  type Acao,
  type EstadoPagina,
} from '../src/state/pagina';

function aplicar(e: EstadoPagina, ...acoes: Acao[]): EstadoPagina {
  return acoes.reduce(reduzir, e);
}

const valor = (chave: string, texto: string): Acao => ({ tipo: 'definirValor', chave, texto });

function congelar<T>(x: T): T {
  if (typeof x === 'object' && x !== null && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const v of Object.values(x)) congelar(v);
  }
  return x;
}

function armazenamento(inicial: string | null = null) {
  let guardado = inicial;
  return {
    getItem: (chave: string) => (chave === CHAVE_ARMAZENAMENTO ? guardado : null),
    setItem: (chave: string, v: string) => {
      if (chave === CHAVE_ARMAZENAMENTO) guardado = v;
    },
  };
}

describe('estado inicial', () => {
  it('começa vazio', () => {
    expect(ESTADO_INICIAL).toEqual({ ufs: [], depreciacao: null, valores: {} });
    expect(numeroPreenchidos(ESTADO_INICIAL)).toBe(0);
  });
});

describe('estados em destaque', () => {
  it('alterna GO e TO mantendo a ordem de UFS', () => {
    expect(aplicar(ESTADO_INICIAL, { tipo: 'alternarUf', uf: 'TO' }, { tipo: 'alternarUf', uf: 'GO' }).ufs).toEqual([
      'GO',
      'TO',
    ]);
  });

  it('alternar de novo remove', () => {
    const e = aplicar(
      ESTADO_INICIAL,
      { tipo: 'alternarUf', uf: 'GO' },
      { tipo: 'alternarUf', uf: 'TO' },
      { tipo: 'alternarUf', uf: 'GO' },
    );
    expect(e.ufs).toEqual(['TO']);
  });

  it('ignora sigla desconhecida', () => {
    const e = aplicar(ESTADO_INICIAL, { tipo: 'alternarUf', uf: 'XX' });
    expect(e).toBe(ESTADO_INICIAL);
    expect(aplicar(ESTADO_INICIAL, { tipo: 'alternarUf', uf: 'go' }).ufs).toEqual([]);
  });
});

describe('valores digitados', () => {
  it('guarda o texto como veio e lê o número', () => {
    const e = aplicar(ESTADO_INICIAL, valor('machos.gmd', '1,8'));
    expect(e.valores['machos.gmd']).toBe('1,8');
    expect(valorNumerico(e, 'machos.gmd')).toBe(1.8);
  });

  it('texto não numérico, vazio, zero e negativo viram null', () => {
    for (const texto of ['abc', '', '0', '-1', '  ', '1e3', 'R$ 14,44']) {
      const e = aplicar(ESTADO_INICIAL, valor('machos.gmd', texto));
      expect(valorNumerico(e, 'machos.gmd')).toBeNull();
    }
  });

  it('texto vazio remove a chave', () => {
    const e = aplicar(ESTADO_INICIAL, valor('machos.gmd', '1,8'), valor('machos.gmd', ''));
    expect(Object.keys(e.valores)).toEqual([]);
  });

  it('rendimento de carcaça acima de 100 é null; 55,8 vale', () => {
    const e = aplicar(ESTADO_INICIAL, valor('femeas.rc', '101'), valor('machos.rc', '55,8'));
    expect(valorNumerico(e, 'femeas.rc')).toBeNull();
    expect(valorNumerico(e, 'machos.rc')).toBe(55.8);
  });

  it('1.250 em custo por arroba vale 1,25 (a dica é da tela)', () => {
    const e = aplicar(ESTADO_INICIAL, valor('custos.custo_arroba', '1.250'));
    expect(valorNumerico(e, 'custos.custo_arroba')).toBe(1.25);
  });

  it('valor fora da faixa observada é aceito', () => {
    const e = aplicar(ESTADO_INICIAL, valor('machos.gmd', '9,9'));
    expect(valorNumerico(e, 'machos.gmd')).toBe(9.9);
  });

  it('extras: válido > 0; 0 e texto viram null', () => {
    const e = aplicar(
      ESTADO_INICIAL,
      valor('extras.capacidade', '8.000'),
      valor('extras.giros', '2,1'),
      valor('extras.raio', '0'),
      valor('extras.tratos', 'quatro'),
    );
    expect(valorNumerico(e, 'extras.giros')).toBe(2.1);
    expect(valorNumerico(e, 'extras.capacidade')).not.toBeNull();
    expect(valorNumerico(e, 'extras.raio')).toBeNull();
    expect(valorNumerico(e, 'extras.tratos')).toBeNull();
  });

  it('valores de fêmeas nunca aparecem em chave de machos', () => {
    const e = aplicar(ESTADO_INICIAL, valor('femeas.gmd', '1,4'));
    expect(valorNumerico(e, 'machos.gmd')).toBeNull();
    expect(Object.keys(e.valores)).toEqual(['femeas.gmd']);
    const f = aplicar(ESTADO_INICIAL, valor('machos.gmd', '1,8'));
    expect(valorNumerico(f, 'femeas.gmd')).toBeNull();
  });

  it('chave desconhecida é ignorada (inclusive de protótipo)', () => {
    for (const chave of ['machos.xyz', '__proto__', 'constructor', 'toString', '']) {
      const e = aplicar(ESTADO_INICIAL, valor(chave, '1'));
      expect(e).toBe(ESTADO_INICIAL);
      expect(valorNumerico(e, chave)).toBeNull();
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('numeroPreenchidos conta só os válidos', () => {
    const e = aplicar(
      ESTADO_INICIAL,
      valor('machos.gmd', '1,8'),
      valor('machos.eb', 'abc'),
      valor('custos.diaria', '14,44'),
      valor('extras.giros', '2'),
    );
    expect(numeroPreenchidos(e)).toBe(3);
  });
});

describe('depreciação e limpar', () => {
  it('define e apaga a depreciação', () => {
    const e = aplicar(ESTADO_INICIAL, { tipo: 'definirDepreciacao', valor: 'nao_sei' });
    expect(e.depreciacao).toBe('nao_sei');
    expect(aplicar(e, { tipo: 'definirDepreciacao', valor: null }).depreciacao).toBeNull();
  });

  it('limpar volta ao inicial sem compartilhar referências', () => {
    const e = aplicar(ESTADO_INICIAL, valor('machos.gmd', '1,8'), { tipo: 'alternarUf', uf: 'GO' });
    const limpo = aplicar(e, { tipo: 'limpar' });
    expect(limpo).toEqual(ESTADO_INICIAL);
    expect(limpo).not.toBe(ESTADO_INICIAL);
    limpo.ufs.push('GO');
    limpo.valores['machos.gmd'] = '2';
    expect(ESTADO_INICIAL).toEqual({ ufs: [], depreciacao: null, valores: {} });
  });
});

describe('o reducer não muta a entrada', () => {
  it('aceita estado congelado em profundidade', () => {
    const base = congelar(
      aplicar(ESTADO_INICIAL, valor('machos.gmd', '1,8'), { tipo: 'alternarUf', uf: 'GO' }),
    );
    expect(() =>
      aplicar(
        base,
        { tipo: 'alternarUf', uf: 'TO' },
        { tipo: 'alternarUf', uf: 'GO' },
        valor('machos.gmd', ''),
        valor('femeas.eb', '170'),
        { tipo: 'definirDepreciacao', valor: 'sim' },
        { tipo: 'limpar' },
      ),
    ).not.toThrow();
    expect(base).toEqual({ ufs: ['GO'], depreciacao: null, valores: { 'machos.gmd': '1,8' } });
  });
});

describe('persistência', () => {
  it('ida e volta preserva o estado', () => {
    const e = aplicar(
      ESTADO_INICIAL,
      { tipo: 'alternarUf', uf: 'TO' },
      { tipo: 'alternarUf', uf: 'GO' },
      { tipo: 'definirDepreciacao', valor: 'sim' },
      valor('machos.gmd', '1,8'),
      valor('extras.mortalidade', '0,43'),
    );
    const s = armazenamento();
    salvarEstado(s, e);
    expect(carregarEstado(s)).toEqual(e);
  });

  it('sem nada guardado abre vazio', () => {
    expect(carregarEstado(armazenamento())).toEqual(ESTADO_INICIAL);
  });

  it('getItem que lança abre vazio', () => {
    const s = {
      getItem: () => {
        throw new Error('bloqueado');
      },
    };
    expect(carregarEstado(s)).toEqual(ESTADO_INICIAL);
  });

  it('conteúdo corrompido ou de formato inesperado abre vazio', () => {
    for (const lixo of ['{', 'null', '[]', '42', '"x"', '{}', '{"ufs":"GO","valores":{}}']) {
      expect(carregarEstado(armazenamento(lixo))).toEqual(ESTADO_INICIAL);
    }
  });

  it('estado do formato antigo abre vazio', () => {
    const antigo = JSON.stringify({
      etapa: 3,
      categorias: { machos: true, femeas: false },
      uf: 'GO',
      depreciacao: 'sim',
      valores: { machos: { gmd: '1,8' }, femeas: {}, custos: {} },
    });
    expect(carregarEstado(armazenamento(antigo))).toEqual(ESTADO_INICIAL);
  });

  it('descarta ufs, chaves e valores inválidos', () => {
    const sujo =
      '{"ufs":["XX","GO"],"valores":{"__proto__":"1","machos.gmd":7,"machos.eb":"140"}}';
    const e = carregarEstado(armazenamento(sujo));
    expect(e.ufs).toEqual(['GO']);
    expect(e.valores).toEqual({ 'machos.eb': '140' });
    expect(e.depreciacao).toBeNull();
    expect(({} as Record<string, unknown>)['1']).toBeUndefined();
  });

  it('estado guardado antes da revisão 2 (com idades) abre sem as idades e mantém o resto', () => {
    const antigo = JSON.stringify({
      ufs: ['TO', 'GO'],
      depreciacao: 'nao',
      valores: { 'machos.gmd': '1,8', 'extras.idade_entrada': '20', 'extras.idade_saida': '25', 'extras.capacidade': '8000' },
    });
    const e = carregarEstado(armazenamento(antigo));
    expect(e.valores).toEqual({ 'machos.gmd': '1,8', 'extras.capacidade': '8000' });
    expect(e.ufs).toEqual(['GO', 'TO']);
    expect(e.depreciacao).toBe('nao');
    expect(valorNumerico(e, 'extras.idade_entrada')).toBeNull();
    // e ao gravar de novo as idades não voltam
    const s = armazenamento();
    salvarEstado(s, e);
    expect(carregarEstado(s)).toEqual(e);
  });

  it('ordena e deduplica ufs; depreciação inválida vira null', () => {
    const e = carregarEstado(
      armazenamento('{"ufs":["TO","GO","GO",3,null],"depreciacao":"talvez","valores":{}}'),
    );
    expect(e.ufs).toEqual(['GO', 'TO']);
    expect(e.depreciacao).toBeNull();
  });

  it('salvarEstado engole erro de setItem', () => {
    const s = {
      setItem: () => {
        throw new Error('cota cheia');
      },
    };
    expect(() => salvarEstado(s, ESTADO_INICIAL)).not.toThrow();
  });
});
